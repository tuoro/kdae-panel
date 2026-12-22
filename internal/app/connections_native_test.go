package app

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/dae"
	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/host"
)

// fakeNativeClient 模拟 dae 的 API：active 是此刻的连接，closed 是保留的历史。
type fakeNativeClient struct {
	err     error
	pingErr error
	pings   int
	active  []daeconn.Event
	closed  []daeconn.Event
	// history 是 dae 保留历史的时长。
	history         time.Duration
	activeTotal     int
	activeTruncated bool
	runtime         daeapi.Runtime
	runtimeErr      error
	closeCalls      []string
	closeErr        error
}

func (c *fakeNativeClient) Ping(context.Context, daeconfig.APISettings) error {
	c.pings++
	return c.pingErr
}

func (c *fakeNativeClient) Runtime(context.Context, daeconfig.APISettings) (daeapi.Runtime, error) {
	return c.runtime, c.runtimeErr
}

func (c *fakeNativeClient) CloseConnection(_ context.Context, _ daeconfig.APISettings, id string) error {
	c.closeCalls = append(c.closeCalls, id)
	if c.closeErr != nil {
		return c.closeErr
	}
	active := c.active[:0]
	for _, event := range c.active {
		if event.ID != id {
			active = append(active, event)
		}
	}
	c.active = active
	return nil
}

func (c *fakeNativeClient) Collect(_ context.Context, _ daeconfig.APISettings, known func(string) bool) (daeapi.Batch, error) {
	if c.err != nil {
		return daeapi.Batch{}, c.err
	}
	total := c.activeTotal
	if total == 0 {
		total = len(c.active)
	}
	batch := daeapi.Batch{Active: c.active, ActiveTotal: total, ActiveTruncated: c.activeTruncated, CoveredSince: time.Now().UTC().Add(-c.history)}
	for _, event := range c.closed {
		if known(event.ID) {
			batch.CoveredSince = time.Time{}
			break
		}
		batch.Closed = append(batch.Closed, event)
	}
	return batch, nil
}

func nativeEvent(id, state string, age time.Duration) daeconn.Event {
	return daeconn.Event{
		ID: id, State: state, Timestamp: time.Now().UTC().Add(-age), Network: "tcp",
		Src: "192.0.2.10:1000", Target: id + ".example:443", Sniffed: id + ".example", Outbound: "proxy", Dialer: "tokyo",
	}
}

type mutableConfiguration struct{ content string }

func (c *mutableConfiguration) Read(context.Context) (configstore.Document, error) {
	return configstore.Document{Path: "/etc/dae/config.dae", Content: c.content}, nil
}

const nativeEnabledConfig = "global { log_level: info }\napi { enabled: true secret: 'x' }"

func newNativeTracker(t *testing.T, client *fakeNativeClient, content string, logs ...host.LogEntry) (*connectionTracker, *mutableConfiguration) {
	t.Helper()
	configuration := &mutableConfiguration{content: content}
	if client.history == 0 {
		client.history = 15 * time.Minute
	}
	hostService := &stubHostService{
		status: host.Status{MainPID: 42, ActiveState: "active", ActiveSince: time.Now().Add(-time.Hour).UTC().Format(time.RFC3339)},
		logs:   logs,
	}
	outline := stubDaeService{outline: dae.Outline{Structure: []dae.OutlineElement{{Mapping: "global"}, {Mapping: "api"}}}}
	return registerConnectionRoutes(http.NewServeMux(), stubDaeService{}, hostService, configuration,
		client, outline), configuration
}

// resync 跳过新鲜度判断，立刻再采一轮。
func resync(tracker *connectionTracker) {
	tracker.syncMu.Lock()
	defer tracker.syncMu.Unlock()
	tracker.syncLocked(context.Background())
}

func TestNativeConnectionsDoNotNeedDebugLogs(t *testing.T) {
	client := &fakeNativeClient{
		active: []daeconn.Event{nativeEvent("old", daeconn.StateActive, 40*time.Minute), nativeEvent("live", daeconn.StateActive, time.Minute)},
		closed: []daeconn.Event{nativeEvent("done", daeconn.StateClosed, 2*time.Minute)},
	}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	response := requestConnections(t, tracker, "limit=200&buckets=60")
	if response.Source != connectionSourceAPI || !response.LogsOK || !response.NativeAPI.Enabled || !response.NativeAPI.Reachable {
		t.Fatalf("应从 API 读取: %+v", response.NativeAPI)
	}
	// 40 分钟前建立、仍在进行的连接要列出来，但它不是这 15 分钟里新建的。
	if len(response.Entries) != 3 || response.Summary.WindowEvents != 2 ||
		response.Summary.ActiveConnections == nil || *response.Summary.ActiveConnections != 2 {
		t.Fatalf("记录 %d 条、新建 %d 条", len(response.Entries), response.Summary.WindowEvents)
	}
	if response.SeriesSince == nil || time.Since(*response.SeriesSince) > 16*time.Minute || time.Since(*response.SeriesSince) < 14*time.Minute {
		t.Errorf("首次读取只能保证历史保留的那段: %v", response.SeriesSince)
	}
}

func TestNativeConnectionsAreCountedOnceAcrossTheirLife(t *testing.T) {
	client := &fakeNativeClient{active: []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute)}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	for range 3 {
		resync(tracker)
	}
	ended := nativeEvent("a", daeconn.StateClosed, time.Minute)
	endedAt := time.Now().UTC()
	ended.EndedAt = &endedAt
	client.active, client.closed = nil, []daeconn.Event{ended, nativeEvent("b", daeconn.StateClosed, time.Minute)}
	for range 3 {
		resync(tracker)
	}
	response := requestConnections(t, tracker, "limit=200&buckets=60")
	if response.Summary.WindowEvents != 2 || len(response.Entries) != 2 {
		t.Fatalf("同一条连接被重复计数: 新建 %d，记录 %d", response.Summary.WindowEvents, len(response.Entries))
	}
	for _, entry := range response.Entries {
		if entry.State != daeconn.StateClosed || entry.ID == "a" && entry.EndedAt == nil {
			t.Errorf("结束后应更新原来那一行: %+v", entry)
		}
	}
}

func TestNativeConnectionsThatVanishAreNotLeftActive(t *testing.T) {
	client := &fakeNativeClient{active: []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute)}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	resync(tracker)
	client.active = nil // dae 重启，历史也清空了
	resync(tracker)
	if entries := requestConnections(t, tracker, "limit=200&buckets=60").Entries; len(entries) != 1 || entries[0].State != daeconn.StateClosed {
		t.Fatalf("消失的连接应标为已结束: %+v", entries)
	}
}

// 后台采集不依赖页面请求：连续采到超过存储上限的新连接后，旧记录也要被挤掉。
func TestNativeBackgroundCollectionEnforcesStoreCapacity(t *testing.T) {
	client := &fakeNativeClient{}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	const rounds, perRound = 90, 25 // 2250 条，超过存储上限
	for round := 0; round < rounds; round++ {
		client.closed = make([]daeconn.Event, 0, perRound)
		for index := 0; index < perRound; index++ {
			id := fmt.Sprintf("r%d-c%d", round, index)
			client.closed = append(client.closed, nativeEvent(id, daeconn.StateClosed, time.Minute))
		}
		resync(tracker)
	}
	if evicted := tracker.store.EvictedThrough(); evicted.IsZero() {
		t.Fatal("没人打开页面时，后台采集从未淘汰超出容量的记录")
	}
	response := requestConnections(t, tracker, "?window=1440&limit=2000")
	if len(response.Entries) != connectionsMaxEntries {
		t.Fatalf("记录数 = %d，期望受上限约束为 %d", len(response.Entries), connectionsMaxEntries)
	}
}

func TestNativeActiveConnectionsUseReportedTotals(t *testing.T) {
	client := &fakeNativeClient{
		active:          []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute), nativeEvent("b", daeconn.StateActive, time.Minute)},
		activeTotal:     1500,
		activeTruncated: true,
	}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	resync(tracker)
	response := requestConnections(t, tracker, "?window=1440")
	if response.Summary.ActiveConnections == nil || *response.Summary.ActiveConnections != 1500 {
		t.Fatalf("进行中连接数 = %v，期望采用 dae 报告的总数 1500", response.Summary.ActiveConnections)
	}
	if !response.Truncated {
		t.Fatal("进行中连接未读全时响应应标记截断")
	}

	// dae 停止后不再有进行中的连接，即使存储里还留着刚才的记录。
	hostService := tracker.host.(*stubHostService)
	hostService.status.MainPID, hostService.status.ActiveState = 0, "inactive"
	tracker.pidCache = connectionPIDCache{}
	resync(tracker)
	response = requestConnections(t, tracker, "?window=1440")
	if response.Summary.ActiveConnections == nil || *response.Summary.ActiveConnections != 0 {
		t.Fatalf("dae 停止后进行中连接数 = %v，期望 0", response.Summary.ActiveConnections)
	}
	if response.Truncated {
		t.Fatal("dae 停止后不应继续标记进行中连接被截断")
	}
}

func TestNativeFailureKeepsRecordsInsteadOfMixingLogs(t *testing.T) {
	client := &fakeNativeClient{active: []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute)}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig, host.LogEntry{
		Timestamp: time.Now().UTC().Add(-time.Minute),
		Message:   `level=info msg="192.0.2.10:1000 <-> a.example:443" ip=203.0.113.1:443 network=tcp4 outbound=proxy dialer=tokyo`,
	})
	resync(tracker)
	client.err = errors.New("connection refused")
	resync(tracker)
	response := requestConnections(t, tracker, "limit=200&buckets=60")
	if response.Source != connectionSourceAPI || response.LogsOK || response.NativeAPI.Reachable ||
		len(response.Entries) != 1 || response.Summary.WindowEvents != 1 {
		t.Fatalf("API 暂时不可用时应保留已有记录、不混入日志: %+v", response)
	}
}

func TestEnabledButNotRestartedStillReadsLogs(t *testing.T) {
	client := &fakeNativeClient{err: errors.New("connection refused")}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig, host.LogEntry{
		Timestamp: time.Now().UTC().Add(-time.Minute),
		Message:   `level=info msg="192.0.2.10:1000 <-> a.example:443" ip=203.0.113.1:443 network=tcp4 outbound=proxy dialer=tokyo`,
	})
	response := requestConnections(t, tracker, "limit=200&buckets=60")
	if response.Source != connectionSourceLog || !response.LogsOK || len(response.Entries) != 1 ||
		!response.NativeAPI.Enabled || response.NativeAPI.Reachable {
		t.Fatalf("从没连上过 API 时日志仍是唯一来源: %+v", response)
	}
}

func TestSwitchingFromLogsToNativeDoesNotDoubleCount(t *testing.T) {
	logged := time.Now().UTC().Add(-2 * time.Minute)
	client := &fakeNativeClient{closed: []daeconn.Event{
		nativeEvent("new", daeconn.StateClosed, time.Minute),
		nativeEvent("logged", daeconn.StateClosed, 2*time.Minute+time.Second),
	}}
	tracker, configuration := newNativeTracker(t, client, "global { log_level: info }", host.LogEntry{
		Timestamp: logged,
		Message:   `level=info msg="192.0.2.10:1000 <-> logged.example:443" ip=203.0.113.1:443 network=tcp4 outbound=proxy dialer=tokyo`,
	})
	before := requestConnections(t, tracker, "limit=200&buckets=60")
	if before.Source != connectionSourceLog || before.Summary.WindowEvents != 1 || !before.NativeAPI.Supported || before.NativeAPI.Enabled {
		t.Fatalf("开启前应读日志并提示可用: %+v", before)
	}
	configuration.content = nativeEnabledConfig
	resync(tracker)
	after := requestConnections(t, tracker, "limit=200&buckets=60")
	if after.Source != connectionSourceAPI || after.Summary.WindowEvents != 2 || len(after.Entries) != 2 {
		t.Fatalf("日志里已有的连接被重复计数: 新建 %d，记录 %d", after.Summary.WindowEvents, len(after.Entries))
	}

	// 关掉 API 后回到日志，同一条日志不能再计一遍。
	configuration.content = "global { log_level: info }"
	resync(tracker)
	back := requestConnections(t, tracker, "limit=200&buckets=60")
	if back.Source != connectionSourceLog || back.Summary.WindowEvents != 2 || len(back.Entries) != 2 {
		t.Fatalf("切回日志时重复计数: 新建 %d，记录 %d", back.Summary.WindowEvents, len(back.Entries))
	}
}

func TestSuppressedLogsDoNotCountAsCoverage(t *testing.T) {
	// 日志级别是 warn，日志里没有连接行是因为没记录。改用 API 后，API 历史之前的时段仍是未知。
	client := &fakeNativeClient{}
	tracker, configuration := newNativeTracker(t, client, "global { log_level: warn }", host.LogEntry{
		Timestamp: time.Now().UTC().Add(-3 * time.Hour), Message: "level=warning msg=x",
	})
	requestConnections(t, tracker, "limit=200&buckets=60")
	configuration.content = "global { log_level: warn }\napi { enabled: true secret: 'x' }"
	resync(tracker)
	since := requestConnections(t, tracker, "limit=200&buckets=60").SeriesSince
	if since == nil || time.Since(*since) > 16*time.Minute {
		t.Fatalf("覆盖起点应从 API 历史算起: %v", since)
	}
}

func TestNativeGapMovesCoverageForward(t *testing.T) {
	client := &fakeNativeClient{closed: []daeconn.Event{nativeEvent("a", daeconn.StateClosed, time.Minute)}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	resync(tracker)
	first := tracker.coverage
	// 上次采集在 10 分钟前，而 dae 只留得住最近 1 分钟：中间有一段谁也不知道。
	tracker.syncedAt = time.Now().Add(-10 * time.Minute)
	client.history = time.Minute
	client.closed = []daeconn.Event{nativeEvent("z", daeconn.StateClosed, time.Second)}
	resync(tracker)
	if !tracker.coverage.After(first) || time.Since(tracker.coverage) > 2*time.Minute {
		t.Fatalf("有缺口时起点应后移: %v → %v", first, tracker.coverage)
	}
}

func TestCoverageUsesTheStartTimeAfterRestart(t *testing.T) {
	// 开启 API 必然重启 dae。状态缓存还留着上一次的启动时间，曲线起点不能照它算。
	client := &fakeNativeClient{}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	restarted := time.Now().Add(-10 * time.Second).UTC().Truncate(time.Second)
	tracker.pidCache = connectionPIDCache{
		status:    host.Status{MainPID: 41, ActiveState: "active", ActiveSince: restarted.Add(-time.Minute).Format(time.RFC3339)},
		ok:        true,
		fetchedAt: time.Now(),
	}
	tracker.host.(*stubHostService).status.ActiveSince = restarted.Format(time.RFC3339)
	resync(tracker)
	if !tracker.coverage.Equal(restarted) {
		t.Fatalf("起点 = %v，期望 dae 最近一次启动的时间 %v", tracker.coverage, restarted)
	}
}

func TestNativeConnectionRates(t *testing.T) {
	first := nativeEvent("a", daeconn.StateActive, time.Minute)
	first.UploadBytes = uint64Ptr(100)
	first.DownloadBytes = uint64Ptr(200)
	client := &fakeNativeClient{active: []daeconn.Event{first}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	resync(tracker)
	entry := requestConnections(t, tracker, "?limit=10&state=active").Entries
	if len(entry) != 1 || entry[0].UploadRate != nil || entry[0].DownloadRate != nil {
		t.Fatalf("首次看到连接不应有速度: %+v", entry)
	}
	time.Sleep(5 * time.Millisecond)
	second := first
	second.UploadBytes = uint64Ptr(400)
	second.DownloadBytes = uint64Ptr(800)
	client.active = []daeconn.Event{second}
	resync(tracker)
	entry = requestConnections(t, tracker, "?limit=10&state=active").Entries
	if len(entry) != 1 || entry[0].UploadRate == nil || entry[0].DownloadRate == nil {
		t.Fatalf("第二次看到连接应算出速度: %+v", entry)
	}
	back := second
	back.UploadBytes = uint64Ptr(50)
	back.DownloadBytes = uint64Ptr(50)
	client.active = []daeconn.Event{back}
	resync(tracker)
	entry = requestConnections(t, tracker, "?limit=10&state=active").Entries
	if len(entry) != 1 || entry[0].UploadRate != nil || entry[0].DownloadRate != nil {
		t.Fatalf("字节倒退时速度应未知: %+v", entry)
	}
	noBytes := nativeEvent("a", daeconn.StateActive, time.Minute)
	client.active = []daeconn.Event{noBytes}
	time.Sleep(5 * time.Millisecond)
	resync(tracker)
	entry = requestConnections(t, tracker, "?limit=10&state=active").Entries
	if len(entry) != 1 || entry[0].UploadRate != nil || entry[0].DownloadRate != nil {
		t.Fatalf("没有字节计数时速度应未知: %+v", entry)
	}
}

func TestConnectionCollectionFeedsTraffic(t *testing.T) {
	client := &fakeNativeClient{runtime: daeapi.Runtime{Traffic: &daeapi.Traffic{Since: "a", Rate: daeapi.Bytes{Upload: 10, Download: 20}}}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	response := requestConnections(t, tracker, "limit=200&buckets=60")
	if tracker.traffic.last.Since != "a" || response.Rate == nil || response.Rate.Upload != 10 || response.Rate.Download != 20 {
		t.Fatal("采集连接时没有记录流量或页头速度")
	}

	// 流量读不到不影响连接。
	client = &fakeNativeClient{runtimeErr: errors.New("runtime endpoint down")}
	tracker, _ = newNativeTracker(t, client, nativeEnabledConfig)
	response = requestConnections(t, tracker, "limit=200&buckets=60")
	if response.Source != connectionSourceAPI || !response.LogsOK || tracker.traffic.lastAt != 0 || response.Rate != nil {
		t.Fatalf("流量读取失败影响了连接采集: %+v", response)
	}
}
