package app

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"net/netip"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/daeinstall"
	"github.com/tuoro/kdae-panel/internal/host"
	"github.com/tuoro/kdae-panel/internal/upstream"
)

const (
	connectionsMaxEntries    = 2000
	connectionsDefaultWindow = 15 * time.Minute
	connectionsMaxWindow     = 24 * time.Hour
	// 曲线分桶：默认 60 个桶，15 分钟窗口即每桶 15 秒。上限挡住把窗口切碎到
	// 每桶不足一秒的请求——那种精度日志时间戳本身也给不出。
	connectionsDefaultBuckets = 60
	connectionsMaxBuckets     = 240
	connectionFacetLimit      = 200
	kdaeDebugLogRevision      = 1148
	connectionLogLevelRetry   = 30 * time.Second
	minimumCommitIDLength     = 6
	// 快照端点按秒轮询，但 MainPID 只在 dae 重启时才变。每次都跑一遍
	// systemctl show 等于每秒 fork 一个进程，对小机器不划算；缓存过期的
	// PID 会让 /proc 读取失败并如实报 snapshotOk=false，下一轮自动纠正。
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
	kdaeDebugLogCommit      = "502d976ee63539f198be18c40221691701b1cbcb"
)

type connectionsSummary struct {
	OutboundTCP    int `json:"outboundTcp"`
	UDPSockets     int `json:"udpSockets"`
	SampledTCPPeak int `json:"sampledTcpPeak"`
	SampledUDPPeak int `json:"sampledUdpPeak"`
	WindowEvents   int `json:"windowEvents"`
	WindowClients  int `json:"windowClients"`
	WindowTargets  int `json:"windowTargets"`
	// ActiveConnections 只有从 API 读取时才有：日志只记建立，不知道连接还在不在。
	ActiveConnections *int `json:"activeConnections,omitempty"`
}

type connectionEndpoint struct {
	Address string `json:"address"`
	Count   int    `json:"count"`
}

// connectionBucket 是一段等长时间区间内的新建连接数。At 是区间的起点，
// 区间长度由窗口除以桶数得到，最后一个桶的终点就是本次响应的 now。
type connectionBucket struct {
	At    time.Time `json:"at"`
	Count int       `json:"count"`
}

type connectionFacet struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Count int    `json:"count"`
	Note  string `json:"note,omitempty"`
}

type connectionFacets struct {
	Targets []connectionFacet `json:"targets"`
	Clients []connectionFacet `json:"clients"`
	Nodes   []connectionFacet `json:"nodes"`
	Groups  []connectionFacet `json:"groups"`
}

type connectionSocketSummary struct {
	OutboundTCP    int `json:"outboundTcp"`
	UDPSockets     int `json:"udpSockets"`
	SampledTCPPeak int `json:"sampledTcpPeak"`
	SampledUDPPeak int `json:"sampledUdpPeak"`
}

// connectionSnapshotResponse 只带 socket 相关字段：日志流水、分面与曲线
// 都不随秒级采样变化，重复传输没有意义。
type connectionSnapshotResponse struct {
	SnapshotAt          time.Time               `json:"snapshotAt"`
	SnapshotOK          bool                    `json:"snapshotOk"`
	ServiceRunning      bool                    `json:"serviceRunning"`
	SocketWindowSeconds int                     `json:"socketWindowSeconds"`
	Truncated           bool                    `json:"truncated,omitempty"`
	Summary             connectionSocketSummary `json:"summary"`
	Endpoints           []connectionEndpoint    `json:"endpoints"`
}

type connectionsResponse struct {
	SnapshotAt          time.Time `json:"snapshotAt"`
	SnapshotOK          bool      `json:"snapshotOk"`
	ServiceRunning      bool      `json:"serviceRunning"`
	SocketWindowSeconds int       `json:"socketWindowSeconds"`
	// Source 是连接记录的来源：dae 的 API，或 dae 的日志。LogsOK 表示该来源当前可读。
	Source           string               `json:"source"`
	NativeAPI        nativeAPIStatus      `json:"nativeApi"`
	LogsOK           bool                 `json:"logsOk"`
	LogLevel         string               `json:"logLevel,omitempty"`
	RequiredLogLevel string               `json:"requiredLogLevel"`
	Dropped          int                  `json:"dropped,omitempty"`
	Truncated        bool                 `json:"truncated,omitempty"`
	FacetLimited     bool                 `json:"facetLimited,omitempty"`
	Summary          connectionsSummary   `json:"summary"`
	Series           []connectionBucket   `json:"series"`
	SeriesSince      *time.Time           `json:"seriesSince,omitempty"`
	Facets           connectionFacets     `json:"facets"`
	Endpoints        []connectionEndpoint `json:"endpoints"`
	Entries          []daeconn.Event      `json:"entries"`
}

// ConnectionInstallStateService 只暴露连接兼容判断需要的安装来源，不把版本
// 管理器的下载、替换和卸载能力带进只读连接端点。
type ConnectionInstallStateService interface {
	InstalledState() (*daeinstall.State, error)
}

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
	installation  ConnectionInstallStateService
	snapshotter   daeconn.Snapshotter
	store         *daeconn.Store
	levelMu       sync.Mutex
	levelCache    connectionLogLevelCache
	pidMu         sync.Mutex
	pidCache      connectionPIDCache
	native        connectionNativeClient
	outline       connectionOutlineReader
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
	installation ConnectionInstallStateService,
	snapshotter daeconn.Snapshotter,
	native connectionNativeClient,
	outline connectionOutlineReader,
) *connectionTracker {
	if snapshotter == nil {
		snapshotter = daeconn.NewProcSnapshotter()
	}
	tracker := &connectionTracker{
		dae: daeService, host: hostService, configuration: configuration, installation: installation,
		snapshotter: snapshotter, store: daeconn.NewStore(),
		native: native, outline: outline, source: connectionSourceLog,
		accepted: daeconn.NewTimeline(connectionsMaxWindow),
		dropped:  daeconn.NewTimeline(connectionsMaxWindow),

		collectInterval: connectionCollectInterval,
		batchSize:       host.MaxLogBatch,
	}
	router.HandleFunc("GET /api/v1/connections", tracker.handle)
	router.HandleFunc("GET /api/v1/connections/snapshot", tracker.handleSnapshot)
	return tracker
}

// handleSnapshot 只采集 socket 快照，供页面按秒轮询。完整端点每次都要跑
// systemctl、拉 journald、解析日志并读配置，按秒跑一遍不可接受。
//
// 拆出来是为了让采样窗口有意义：峰值与端点都取自 RecentSampleWindow 内的
// 离散采样，五秒一次只能凑出六个样本，而 dae 的 socket 本就难在单次采样里
// 抓到——直连走 eBPF 不产生 userspace socket，代理短连接在两次采样之间生灭。
func (tracker *connectionTracker) handleSnapshot(writer http.ResponseWriter, request *http.Request) {
	if tracker.host == nil {
		writeAPIError(writer, http.StatusServiceUnavailable, "host_service_unavailable", "主机服务管理尚未初始化")
		return
	}
	status, statusOK := tracker.serviceStatus(request.Context())

	var snapshot daeconn.Snapshot
	snapshotOK := false
	if statusOK {
		if taken, err := tracker.snapshotter.Snapshot(request.Context(), status.MainPID); err == nil {
			snapshot, snapshotOK = taken, true
		}
	}
	snapshotAt := snapshot.TakenAt
	if snapshotAt.IsZero() {
		snapshotAt = time.Now().UTC()
	}
	writeJSON(writer, http.StatusOK, connectionSnapshotResponse{
		SnapshotAt:          snapshotAt,
		SnapshotOK:          snapshotOK,
		ServiceRunning:      statusOK && status.MainPID > 0,
		SocketWindowSeconds: int(daeconn.RecentSampleWindow / time.Second),
		Truncated:           snapshot.Truncated,
		Summary: connectionSocketSummary{
			OutboundTCP:    snapshot.OutboundTCP,
			UDPSockets:     snapshot.UDPSockets,
			SampledTCPPeak: snapshot.SampledTCPPeak,
			SampledUDPPeak: snapshot.SampledUDPPeak,
		},
		Endpoints: sortedConnectionEndpoints(snapshot.Endpoints),
	})
}

// serviceStatus 给快照端点用的短时缓存；完整端点仍然每次读最新状态。
func (tracker *connectionTracker) serviceStatus(ctx context.Context) (host.Status, bool) {
	tracker.pidMu.Lock()
	defer tracker.pidMu.Unlock()
	now := time.Now()
	if !tracker.pidCache.fetchedAt.IsZero() && now.Sub(tracker.pidCache.fetchedAt) < connectionPIDCacheTTL {
		return tracker.pidCache.status, tracker.pidCache.ok
	}
	status, err := tracker.host.Status(ctx)
	tracker.pidCache = connectionPIDCache{status: status, ok: err == nil, fetchedAt: now}
	return status, err == nil
}

// handle 分别采集历史流水和实时出站端点。任一来源临时不可用时保留另一边，
// 由 LogsOK / SnapshotOK 明确告诉前端，避免一处故障让整页失效。
func (tracker *connectionTracker) handle(writer http.ResponseWriter, request *http.Request) {
	if tracker.host == nil {
		writeAPIError(writer, http.StatusServiceUnavailable, "host_service_unavailable", "主机服务管理尚未初始化")
		return
	}
	limit, err := connectionLimit(request)
	if err != nil {
		writeAPIError(writer, http.StatusBadRequest, "invalid_connection_limit", err.Error())
		return
	}
	window, err := connectionWindow(request)
	if err != nil {
		writeAPIError(writer, http.StatusBadRequest, "invalid_connection_window", err.Error())
		return
	}
	buckets, err := connectionBucketCount(request)
	if err != nil {
		writeAPIError(writer, http.StatusBadRequest, "invalid_connection_buckets", err.Error())
		return
	}

	var status host.Status
	statusOK := false
	if latest, statusErr := tracker.host.Status(request.Context()); statusErr == nil {
		status, statusOK = latest, true
	}
	requiredLogLevel := tracker.connectionLogLevel(request.Context(), status.MainPID)

	// 日志由后台持续采集；这里只在数据稍旧时补一次，打开页面看到的总是最新的。
	current := tracker.refresh(request.Context())
	coverage := current.coverage
	if !current.nativeAPI.Enabled {
		current.nativeAPI.Supported = tracker.nativeSupported(request.Context(), status.MainPID)
	}
	merged, _ := tracker.store.Merge(nil)
	now := time.Now().UTC()
	windowStart := now.Add(-window)
	windowed := connectionEventsSince(merged, windowStart)
	facets, clientCount, targetCount, facetLimited := buildConnectionFacets(windowed)
	// 曲线与总数都从按秒计数里取，不受明细 2000 条上限影响，两者天然一致。
	series := buildConnectionSeries(tracker.accepted.Count, now, window, buckets)
	windowEvents := tracker.accepted.Count(windowStart, now)
	dropped := tracker.dropped.Count(windowStart, now)
	// 明细被容量上限挤掉过、且挤掉的事件落在窗口内，列表与分布就只覆盖了窗口的一部分。
	evicted := tracker.store.EvictedThrough()
	storeTruncated := !evicted.IsZero() && !evicted.Before(windowStart)
	var seriesSince *time.Time
	if !coverage.IsZero() {
		since := coverage
		seriesSince = &since
	}

	var snapshot daeconn.Snapshot
	snapshotOK := false
	serviceRunning := statusOK && status.MainPID > 0
	if statusOK {
		if taken, snapshotErr := tracker.snapshotter.Snapshot(request.Context(), status.MainPID); snapshotErr == nil {
			snapshot, snapshotOK = taken, true
		}
	}

	listed, responseTruncated := windowed, false
	if len(listed) > limit {
		listed, responseTruncated = listed[:limit], true
	}
	snapshotAt := snapshot.TakenAt
	if snapshotAt.IsZero() {
		snapshotAt = now
	}
	logLevel := ""
	if tracker.configuration != nil {
		if document, configErr := tracker.configuration.Read(request.Context()); configErr == nil {
			logLevel = daeconfig.LogLevel(document.Content)
		}
	}
	writeJSON(writer, http.StatusOK, connectionsResponse{
		SnapshotAt:          snapshotAt,
		SnapshotOK:          snapshotOK,
		ServiceRunning:      serviceRunning,
		SocketWindowSeconds: int(daeconn.RecentSampleWindow / time.Second),
		Source:              current.source,
		NativeAPI:           current.nativeAPI,
		LogsOK:              current.logsOK,
		LogLevel:            logLevel,
		RequiredLogLevel:    requiredLogLevel,
		Dropped:             dropped,
		Truncated:           storeTruncated || snapshot.Truncated || responseTruncated || current.activeTruncated,
		FacetLimited:        facetLimited,
		Summary: connectionsSummary{
			OutboundTCP:    snapshot.OutboundTCP,
			UDPSockets:     snapshot.UDPSockets,
			SampledTCPPeak: snapshot.SampledTCPPeak,
			SampledUDPPeak: snapshot.SampledUDPPeak,
			WindowEvents:   windowEvents,
			WindowClients:  clientCount,
			WindowTargets:  targetCount,

			ActiveConnections: activeConnections(current.source, current.activeTotal),
		},
		Series:      series,
		SeriesSince: seriesSince,
		Facets:      facets,
		Endpoints:   sortedConnectionEndpoints(snapshot.Endpoints),
		Entries:     listed,
	})
}

// connectionLogLevel 每个 dae PID 只探测一次运行版本。版本切换会重启 dae，
// 新 PID 使缓存自然失效；探测临时失败则短暂退回 info 后重试。
func (tracker *connectionTracker) connectionLogLevel(ctx context.Context, pid int) string {
	if pid <= 0 || tracker.dae == nil {
		return connectionInfoLogLevel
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
		tracker.levelCache = connectionLogLevelCache{pid: pid, level: connectionInfoLogLevel, checkedAt: now}
		return connectionInfoLogLevel
	}
	var state *daeinstall.State
	if tracker.installation != nil {
		state, err = tracker.installation.InstalledState()
		if err != nil {
			tracker.levelCache = connectionLogLevelCache{pid: pid, level: connectionInfoLogLevel, checkedAt: now}
			return connectionInfoLogLevel
		}
	}
	level := connectionLogLevelFor(version, state)
	tracker.levelCache = connectionLogLevelCache{
		pid: pid, level: level, known: true, checkedAt: now,
	}
	return level
}

func connectionLogLevelFor(version string, state *daeinstall.State) string {
	revision, commit, ok := unstableDaeRevision(version)
	if !ok {
		return connectionInfoLogLevel
	}
	// 精确命中首个变更提交时，即使旧安装没有面板账本也能恢复连接流水。
	if sameCommit(commit, kdaeDebugLogCommit) {
		return connectionDebugLogLevel
	}
	if state == nil || state.Source != upstream.SourceKdae || revision < kdaeDebugLogRevision {
		return connectionInfoLogLevel
	}
	// 后续提交必须由面板账本证明来自受信任的 kdae 构建，并与运行版本一致；
	// 不能仅凭递增 revision 把未来官方 dae 误判为这个分支。
	if strings.TrimSpace(state.Version) != strings.TrimSpace(version) && !sameCommit(commit, state.Label) {
		return connectionInfoLogLevel
	}
	return connectionDebugLogLevel
}

func unstableDaeRevision(version string) (revision int, commit string, ok bool) {
	for _, field := range strings.Fields(version) {
		if !strings.HasPrefix(field, "unstable-") {
			continue
		}
		parts := strings.Split(field, ".")
		if len(parts) != 3 || !strings.HasPrefix(parts[1], "r") || !validCommitID(parts[2]) {
			return 0, "", false
		}
		parsed, err := strconv.Atoi(strings.TrimPrefix(parts[1], "r"))
		if err != nil || parsed < 1 {
			return 0, "", false
		}
		return parsed, strings.ToLower(parts[2]), true
	}
	return 0, "", false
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

func sameCommit(left, right string) bool {
	left, right = strings.ToLower(strings.TrimSpace(left)), strings.ToLower(strings.TrimSpace(right))
	if !validCommitID(left) || !validCommitID(right) {
		return false
	}
	return strings.HasPrefix(left, right) || strings.HasPrefix(right, left)
}

func connectionWindow(request *http.Request) (time.Duration, error) {
	raw := request.URL.Query().Get("window")
	if raw == "" {
		return connectionsDefaultWindow, nil
	}
	minutes, err := strconv.Atoi(raw)
	if err != nil || minutes < 1 || minutes > int(connectionsMaxWindow/time.Minute) {
		return 0, errors.New("连接时间窗必须是 1 到 1440 之间的分钟数")
	}
	return time.Duration(minutes) * time.Minute, nil
}

func activeConnections(source string, total int) *int {
	if source != connectionSourceAPI {
		return nil
	}
	return &total
}

func connectionEventsSince(events []daeconn.Event, cutoff time.Time) []daeconn.Event {
	filtered := make([]daeconn.Event, 0, len(events))
	for _, event := range events {
		// 进行中的连接不论何时建立都算在内：它是此刻的状态。日志来源没有这个状态。
		if !event.Timestamp.Before(cutoff) || event.State == daeconn.StateActive {
			filtered = append(filtered, event)
		}
	}
	return filtered
}

func buildConnectionFacets(events []daeconn.Event) (connectionFacets, int, int, bool) {
	targets := countConnectionFacets(events, targetFacet)
	clients := countConnectionFacets(events, clientFacet)
	nodes := countConnectionFacets(events, func(event daeconn.Event) (string, string, string) {
		return event.Dialer, event.Dialer, ""
	})
	groups := countConnectionFacets(events, func(event daeconn.Event) (string, string, string) {
		return event.Outbound, event.Outbound, ""
	})
	limited := len(targets) > connectionFacetLimit || len(clients) > connectionFacetLimit ||
		len(nodes) > connectionFacetLimit || len(groups) > connectionFacetLimit
	return connectionFacets{
		Targets: limitConnectionFacets(targets),
		Clients: limitConnectionFacets(clients),
		Nodes:   limitConnectionFacets(nodes),
		Groups:  limitConnectionFacets(groups),
	}, len(clients), len(targets), limited
}

func countConnectionFacets(events []daeconn.Event, identify func(daeconn.Event) (string, string, string)) []connectionFacet {
	counts := make(map[string]*connectionFacet)
	for _, event := range events {
		id, label, note := identify(event)
		if id == "" || label == "" {
			continue
		}
		facet, exists := counts[id]
		if !exists {
			// Store 按时间倒序返回事件，因此首次出现的标签就是这个身份的最新地址。
			facet = &connectionFacet{ID: id, Label: label, Note: note}
			counts[id] = facet
		}
		facet.Count++
	}
	facets := make([]connectionFacet, 0, len(counts))
	for _, facet := range counts {
		facets = append(facets, *facet)
	}
	sort.Slice(facets, func(left, right int) bool {
		if facets[left].Count != facets[right].Count {
			return facets[left].Count > facets[right].Count
		}
		return facets[left].Label < facets[right].Label
	})
	return facets
}

func targetFacet(event daeconn.Event) (string, string, string) {
	target := event.Sniffed
	if target == "" {
		target = event.Target
	}
	target = strings.ToLower(strings.TrimSuffix(connectionHost(target), "."))
	return target, target, ""
}

func clientFacet(event daeconn.Event) (string, string, string) {
	host := connectionHost(event.Src)
	if host == "" {
		return "", "", ""
	}
	if mac := connectionMAC(event.Mac); mac != "" {
		return "mac:" + mac, host, mac
	}
	return "ip:" + strings.ToLower(host), host, ""
}

func connectionHost(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return ""
	}
	if host, _, err := net.SplitHostPort(value); err == nil {
		return strings.Trim(host, "[]")
	}
	trimmed := strings.Trim(value, "[]")
	if address, err := netip.ParseAddr(trimmed); err == nil {
		return address.Unmap().String()
	}
	return value
}

func connectionMAC(value string) string {
	hardware, err := net.ParseMAC(strings.TrimSpace(value))
	if err != nil || len(hardware) == 0 || hardware[0]&1 != 0 {
		return ""
	}
	for _, octet := range hardware {
		if octet != 0 {
			return hardware.String()
		}
	}
	return ""
}

func limitConnectionFacets(facets []connectionFacet) []connectionFacet {
	if len(facets) > connectionFacetLimit {
		return facets[:connectionFacetLimit]
	}
	return facets
}

func connectionLimit(request *http.Request) (int, error) {
	raw := request.URL.Query().Get("limit")
	if raw == "" {
		return host.MaxLogLines, nil
	}
	limit, err := strconv.Atoi(raw)
	if err != nil || limit < 1 || limit > connectionsMaxEntries {
		return 0, errors.New("连接条数必须是 1 到 2000 之间的整数")
	}
	return limit, nil
}

func connectionBucketCount(request *http.Request) (int, error) {
	raw := request.URL.Query().Get("buckets")
	if raw == "" {
		return connectionsDefaultBuckets, nil
	}
	buckets, err := strconv.Atoi(raw)
	if err != nil || buckets < 1 || buckets > connectionsMaxBuckets {
		return 0, errors.New("曲线桶数必须是 1 到 240 之间的整数")
	}
	return buckets, nil
}

// buildConnectionSeries 把窗口切成等长的桶，每个桶的数量由 count 给出。空桶必须
// 保留：曲线上的零代表"这段时间确实没有新建连接"，靠省略点让折线自己连过去会把
// 安静期画成斜坡。窗口不能被桶数整除时，除不尽的尾巴并入最后一个桶。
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
}

// refresh 在数据比 connectionFreshness 旧时补采一次，返回采集状态。
func (tracker *connectionTracker) refresh(ctx context.Context) connectionState {
	tracker.syncMu.Lock()
	defer tracker.syncMu.Unlock()
	if tracker.syncedAt.IsZero() || time.Since(tracker.syncedAt) > connectionFreshness {
		tracker.syncLocked(ctx)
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
	}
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
		AcceptDebug: level == connectionDebugLogLevel,
		CurrentPID:  strconv.Itoa(pid),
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
// 收 debug 级连接日志时只认当前 dae 进程（见 connectionLogLevelFor），本次启动之前的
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

func sortedConnectionEndpoints(counts map[string]int) []connectionEndpoint {
	endpoints := make([]connectionEndpoint, 0, len(counts))
	for address, count := range counts {
		endpoints = append(endpoints, connectionEndpoint{Address: address, Count: count})
	}
	sort.Slice(endpoints, func(left, right int) bool {
		if endpoints[left].Count != endpoints[right].Count {
			return endpoints[left].Count > endpoints[right].Count
		}
		return endpoints[left].Address < endpoints[right].Address
	})
	return endpoints
}
