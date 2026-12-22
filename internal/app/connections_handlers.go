package app

import (
	"context"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/host"
)

const (
	connectionsMaxEntries   = 2000
	connectionsWindow       = 15 * time.Minute
	connectionsMaxBuckets   = 240
	kdaeDebugLogRevision    = 1148
	connectionLogLevelRetry = 30 * time.Second
	minimumCommitIDLength   = 6
	// 连接采集会用这个短缓存取 MainPID；同步轮询与后台采集共用，避免频繁 fork systemctl。
	connectionPIDCacheTTL = 5 * time.Second
	// 后台采集间隔。面板启动后就持续读 journald，不再等页面打开才读——
	// 否则没人看的时候什么都不记，曲线只能从打开页面那一刻开始。
	connectionCollectInterval = 10 * time.Second
	// 页面请求时距上次采集超过它就先补一次，打开页面看到的总是最新数据。
	connectionFreshness = 2 * time.Second
	// 单次采集最多连续读几批；积压更多时留给下一轮，避免一次占用过久。
	connectionMaxSyncRounds = 5
	// 后台单次采集的总时限，覆盖状态查询与多批 journald 读取。
	connectionSyncTimeout = 2 * time.Minute
)

const (
	connectionInfoLogLevel  = "info"
	connectionDebugLogLevel = "debug"
)

type connectionDaeVersionReader interface {
	Version(context.Context) (string, error)
}

type configReader interface {
	Read(context.Context) (configstore.Document, error)
}

type connectionHostReader interface {
	Status(context.Context) (host.Status, error)
	ReadLogs(context.Context, host.LogQuery) ([]host.LogEntry, error)
}

type connectionLogLevelCache struct {
	pid       int
	level     string
	known     bool
	checkedAt time.Time
}

type connectionTracker struct {
	dae           connectionDaeVersionReader
	host          connectionHostReader
	configuration configReader
	store         *daeconn.Store
	levelMu       sync.Mutex
	levelCache    connectionLogLevelCache
	pidMu         sync.Mutex
	pidCache      connectionPIDCache
	native        connectionNativeClient
	outline       connectionOutlineReader
	traffic       trafficRecorder
	supportMu     sync.Mutex
	supportCache  nativeSupportCache

	// 以下是后台采集的状态，由 syncMu 保护。曲线计数（accepted、dropped）与
	// 明细（store）分开存：明细有 2000 条上限，计数没有，曲线不会被截短。
	syncMu      sync.Mutex
	source      string // 当前来源，见 connectionSourceLog / connectionSourceAPI
	nativeState nativeState
	cursor      string    // journald 游标，下一次从它之后接着读
	syncedAt    time.Time // 上次完成采集的时间
	logsOK      bool
	// coverage 是曲线可信区间的起点：早于它的桶是"不知道"，不是"没有连接"。
	coverage time.Time
	// watermark 是已采集到的最新日志时间。游标失效后重新回填时，靠它跳过已经
	// 计过数的记录；正常的增量读取不用它，因为系统时钟回拨时它会误伤新日志。
	watermark time.Time
	accepted  *daeconn.Timeline
	dropped   *daeconn.Timeline
	// 采集节奏，默认取 connectionCollectInterval 与 host.MaxLogBatch；测试会调小。
	collectInterval time.Duration
	batchSize       int

	stopOnce sync.Once
	stop     context.CancelFunc
	done     chan struct{}
}

type connectionPIDCache struct {
	status    host.Status
	ok        bool
	fetchedAt time.Time
}

func registerConnectionRoutes(
	router *http.ServeMux,
	daeService connectionDaeVersionReader,
	hostService connectionHostReader,
	configuration configReader,
	native connectionNativeClient,
	outline connectionOutlineReader,
) *connectionTracker {
	tracker := &connectionTracker{
		dae: daeService, host: hostService, configuration: configuration,
		store:  daeconn.NewStore(),
		native: native, outline: outline, source: connectionSourceLog,
		accepted:        daeconn.NewTimeline(connectionsWindow),
		dropped:         daeconn.NewTimeline(connectionsWindow),
		collectInterval: connectionCollectInterval,
		batchSize:       host.MaxLogBatch,
	}
	router.HandleFunc("GET /api/v1/connections", tracker.handleList)
	router.HandleFunc("DELETE /api/v1/connections", tracker.handleDisconnectMatching)
	router.HandleFunc("DELETE /api/v1/connections/{id}", tracker.handleDisconnectOne)
	return tracker
}

// serviceStatus 给采集轮询用的短时缓存；HTTP 服务状态仍每次读最新值。
func (tracker *connectionTracker) serviceStatus(ctx context.Context) (host.Status, bool) {
	tracker.pidMu.Lock()
	defer tracker.pidMu.Unlock()
	now := time.Now()
	if tracker.pidCache.fetchedAt.IsZero() || now.Sub(tracker.pidCache.fetchedAt) >= connectionPIDCacheTTL {
		status, err := tracker.host.Status(ctx)
		tracker.pidCache = connectionPIDCache{status: status, ok: err == nil, fetchedAt: now}
		return status, err == nil
	}
	return tracker.pidCache.status, tracker.pidCache.ok
}

// connectionLogLevel 每个 dae PID 只探测一次运行版本，只决定提示里的
// requiredLogLevel；接收端不看版本，当前进程的 info 与 debug 连接行都收。
// 探测临时失败按未知版本取 debug 后短暂重试。
func (tracker *connectionTracker) connectionLogLevel(ctx context.Context, pid int) string {
	if pid <= 0 || tracker.dae == nil {
		return connectionDebugLogLevel
	}

	tracker.levelMu.Lock()
	defer tracker.levelMu.Unlock()
	now := time.Now().UTC()
	cache := tracker.levelCache
	if cache.pid == pid && (cache.known || now.Sub(cache.checkedAt) < connectionLogLevelRetry) {
		return cache.level
	}

	version, err := tracker.dae.Version(ctx)
	if err != nil || strings.TrimSpace(version) == "" {
		tracker.levelCache = connectionLogLevelCache{pid: pid, level: connectionDebugLogLevel, checkedAt: now}
		return connectionDebugLogLevel
	}
	level := connectionLogLevelFor(version)
	tracker.levelCache = connectionLogLevelCache{
		pid: pid, level: level, known: true, checkedAt: now,
	}
	return level
}

// connectionLogLevelFor 决定提示里的 requiredLogLevel：kdae 自 r1148 起、官方 dae
// 自 v2.1.0 起把连接建立流水降到 debug；确认是更早版本才返回 info，认不出版本按
// 新版取 debug（接收端两种级别都收，旧版不会因此丢数据）。
func connectionLogLevelFor(version string) string {
	for _, field := range strings.Fields(version) {
		if revision, ok := unstableDaeRevision(field); ok {
			if revision < kdaeDebugLogRevision {
				return connectionInfoLogLevel
			}
			return connectionDebugLogLevel
		}
		if len(field) > 1 && field[0] == 'v' && field[1] >= '0' && field[1] <= '9' {
			if parsed, ok := parseSemver(field); ok {
				if parsed.parts[0] < 2 || (parsed.parts[0] == 2 && parsed.parts[1] < 1) {
					return connectionInfoLogLevel
				}
				return connectionDebugLogLevel
			}
		}
	}
	return connectionDebugLogLevel
}

func unstableDaeRevision(value string) (int, bool) {
	if !strings.HasPrefix(value, "unstable-") {
		return 0, false
	}
	parts := strings.Split(value, ".")
	if len(parts) != 3 || !strings.HasPrefix(parts[1], "r") || !validCommitID(parts[2]) {
		return 0, false
	}
	parsed, err := strconv.Atoi(strings.TrimPrefix(parts[1], "r"))
	if err != nil || parsed < 1 {
		return 0, false
	}
	return parsed, true
}

func validCommitID(value string) bool {
	// kdae 的版本串来自构建时 Git 缩写；历史构建中实际出现过 6 位缩写。
	if len(value) < minimumCommitIDLength || len(value) > 40 {
		return false
	}
	for _, char := range value {
		if (char < '0' || char > '9') && (char < 'a' || char > 'f') && (char < 'A' || char > 'F') {
			return false
		}
	}
	return true
}

func buildConnectionSeries(count func(from, to time.Time) int, end time.Time, window time.Duration, buckets int) []connectionBucket {
	if buckets < 1 || window <= 0 {
		return nil
	}
	start := end.Add(-window)
	width := window / time.Duration(buckets)
	if width <= 0 {
		return nil
	}
	series := make([]connectionBucket, buckets)
	for index := range series {
		from := start.Add(time.Duration(index) * width)
		to := from.Add(width)
		if index == buckets-1 {
			to = end
		}
		series[index] = connectionBucket{At: from, Count: count(from, to)}
	}
	return series
}

// connectionState 是某一刻采集状态的只读副本。
type connectionState struct {
	source          string
	nativeAPI       nativeAPIStatus
	logsOK          bool
	coverage        time.Time
	activeTotal     int
	activeTruncated bool
	rate            *daeapi.Bytes
}

func (tracker *connectionTracker) stateLocked() connectionState {
	var rate *daeapi.Bytes
	if tracker.nativeState.rate != nil {
		copied := *tracker.nativeState.rate
		rate = &copied
	}
	return connectionState{
		source: tracker.source,
		nativeAPI: nativeAPIStatus{
			Enabled:   tracker.nativeState.enabled,
			Reachable: tracker.nativeState.reachable,
		},
		logsOK:          tracker.logsOK,
		coverage:        tracker.coverage,
		activeTotal:     tracker.nativeState.activeTotal,
		activeTruncated: tracker.nativeState.activeTruncated,
		rate:            rate,
	}
}

// refresh 在数据比 connectionFreshness 旧时补采一次，返回采集状态。
func (tracker *connectionTracker) refresh(ctx context.Context) connectionState {
	tracker.syncMu.Lock()
	defer tracker.syncMu.Unlock()
	if tracker.syncedAt.IsZero() || time.Since(tracker.syncedAt) > connectionFreshness {
		tracker.syncLocked(ctx)
	}
	return tracker.stateLocked()
}

// refreshNow 强制重采一次，断开连接之后必须用。
func (tracker *connectionTracker) refreshNow(ctx context.Context) connectionState {
	tracker.syncMu.Lock()
	defer tracker.syncMu.Unlock()
	tracker.syncLocked(ctx)
	return tracker.stateLocked()
}

// syncLocked 采集一轮。开启了 dae 的 API 就从 API 读；否则从游标之后读取新日志并计入
// 曲线与明细，没有游标时先回填最近一批。
// 调用方必须持有 syncMu。
func (tracker *connectionTracker) syncLocked(ctx context.Context) {
	status, statusOK := tracker.serviceStatus(ctx)
	pid := 0
	if statusOK {
		pid = status.MainPID
	}
	if tracker.syncNativeLocked(ctx, status) {
		return
	}
	level := tracker.connectionLogLevel(ctx, pid)
	options := daeconn.ParseOptions{
		CurrentPID: strconv.Itoa(pid),
	}

	for round := 0; round < connectionMaxSyncRounds; round++ {
		backfill := tracker.cursor == ""
		entries, err := tracker.host.ReadLogs(ctx, host.LogQuery{After: tracker.cursor, Limit: tracker.batchSize})
		if err != nil {
			if !backfill {
				// 游标对应的记录可能已被 journald 轮转清理掉，下一轮改为重新回填。
				tracker.cursor = ""
				continue
			}
			tracker.logsOK = false
			return
		}
		tracker.logsOK = true
		if backfill {
			tracker.updateCoverage(entries, status, level, len(entries) >= tracker.batchSize)
		}
		tracker.ingest(entries, options, backfill)
		if len(entries) > 0 && entries[len(entries)-1].Cursor != "" {
			tracker.cursor = entries[len(entries)-1].Cursor
		}
		// 回填读的是最近一批，后面没有更新的了；增量读不满一批说明已经追上。
		if backfill || len(entries) < tracker.batchSize {
			break
		}
	}
	tracker.syncedAt = time.Now()
}

// updateCoverage 在回填时确定曲线可信区间的起点。
//
// 起点取这批日志里最早的时间：journald 可能只保留了这么久，或者这批读满了、更早的
// 没读到——两种情况下更早的区间都是"不知道"。宁可少声称知道，也不把无知报成零。
//
// debug 级连接日志只认当前 dae 进程（见 daeconn.ParseOptions），本次启动之前的
// 记录会被丢弃，那段时间同样不可信，所以起点不早于进程启动时间。
func (tracker *connectionTracker) updateCoverage(entries []host.LogEntry, status host.Status, level string, full bool) {
	earliest := time.Time{}
	for _, entry := range entries {
		if !entry.Timestamp.IsZero() && (earliest.IsZero() || entry.Timestamp.Before(earliest)) {
			earliest = entry.Timestamp
		}
	}
	if earliest.IsZero() {
		// 一条日志都没读到（dae 从未运行，或 journald 什么都没留）：起点保持未定，
		// 页面提示"尚未采集到任何连接记录"，而不是从此刻开始画一条零线。
		return
	}
	if level == connectionDebugLogLevel {
		if started, err := time.Parse(time.RFC3339, status.ActiveSince); err == nil && started.After(earliest) {
			earliest = started
		}
	}
	switch {
	case tracker.coverage.IsZero():
		tracker.coverage = earliest
	case !tracker.watermark.IsZero() && (full || earliest.After(tracker.watermark)) && earliest.After(tracker.coverage):
		// 游标失效后重新回填，而新的一批与已有数据之间可能有缺口：起点只能后移到这批的开头。
		tracker.coverage = earliest
	}
}

// ingest 解析一批日志，计入按秒计数与明细存储。dedupe 只在回填时开启：按时间跳过
// 已经计过数的记录。增量读取靠游标保证不重复，不能按时间过滤——系统时钟回拨时
// （没有 RTC 的路由器开机校时）新日志的时间可能早于旧日志。
func (tracker *connectionTracker) ingest(entries []host.LogEntry, options daeconn.ParseOptions, dedupe bool) {
	now := time.Now().UTC()
	lines := make([]daeconn.LogLine, 0, len(entries))
	newest := tracker.watermark
	for _, entry := range entries {
		if dedupe && !tracker.watermark.IsZero() && !entry.Timestamp.After(tracker.watermark) {
			continue
		}
		if entry.Timestamp.After(newest) {
			newest = entry.Timestamp
		}
		lines = append(lines, daeconn.LogLine{Timestamp: entry.Timestamp, Message: entry.Message, PID: entry.PID})
	}
	tracker.watermark = newest

	events, droppedAt := daeconn.ParseDetailed(lines, options)
	for _, event := range events {
		tracker.accepted.Add(orNow(event.Timestamp, now), 1)
	}
	for _, at := range droppedAt {
		tracker.dropped.Add(orNow(at, now), 1)
	}
	if len(events) > 0 {
		tracker.store.Merge(events)
	}
}

func orNow(value, now time.Time) time.Time {
	if value.IsZero() {
		return now
	}
	return value
}

// start 启动后台采集：立即回填一次，之后每隔 connectionCollectInterval 接着读。
// 只在正式运行时启动（见 New），测试里的请求会自己触发采集。
func (tracker *connectionTracker) start(logger *slog.Logger) {
	ctx, cancel := context.WithCancel(context.Background())
	tracker.stop = cancel
	tracker.done = make(chan struct{})
	go func() {
		defer close(tracker.done)
		ticker := time.NewTicker(tracker.collectInterval)
		defer ticker.Stop()
		for {
			syncCtx, syncCancel := context.WithTimeout(ctx, connectionSyncTimeout)
			tracker.syncMu.Lock()
			tracker.syncLocked(syncCtx)
			ok := tracker.logsOK
			tracker.syncMu.Unlock()
			syncCancel()
			if !ok && ctx.Err() == nil {
				logger.Debug("后台采集连接日志失败，下一轮重试")
			}
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
			}
		}
	}()
}

// Close 停止后台采集并等它退出。未启动时直接返回。
func (tracker *connectionTracker) Close() error {
	tracker.stopOnce.Do(func() {
		if tracker.stop != nil {
			tracker.stop()
			<-tracker.done
		}
	})
	return nil
}
