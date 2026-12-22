package app

import (
	"context"
	"time"

	"github.com/tuoro/kdae-panel/internal/dae"
	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/host"
)

const (
	connectionSourceLog = "log"
	connectionSourceAPI = "api"
	// 见过的连接编号至少记这么久。dae 最多保留 15 分钟历史，超过它就不会再出现。
	nativeSeenTTL = 20 * time.Minute
)

// connectionNativeClient 是采集器用到的 dae API 能力。
type connectionNativeClient interface {
	Ping(context.Context, daeconfig.APISettings) error
	Collect(context.Context, daeconfig.APISettings, func(id string) bool) (daeapi.Batch, error)
	Runtime(context.Context, daeconfig.APISettings) (daeapi.Runtime, error)
	CloseConnection(context.Context, daeconfig.APISettings, string) error
}

type connectionOutlineReader interface {
	Outline(context.Context) (dae.Outline, error)
}

// nativeAPIStatus 告诉前端能不能用 API、用上了没有。
type nativeAPIStatus struct {
	// Supported 只在没开启时才探测：已经开启就不必再问支不支持。
	Supported bool `json:"supported"`
	Enabled   bool `json:"enabled"`
	Reachable bool `json:"reachable"`
}

type nativeSeen struct {
	closed        bool
	at            time.Time
	uploadBytes   *uint64
	downloadBytes *uint64
}

// nativeState 是从 API 采集时的状态，由 tracker.syncMu 保护。
type nativeState struct {
	seen map[string]nativeSeen
	// countFrom 之前建立的连接已经从日志里计过数，不再重复计。
	countFrom time.Time
	reachable bool
	enabled   bool
	// activeTotal 与 activeTruncated 直接采用 kdae 报告的进行中连接状态。
	activeTotal     int
	activeTruncated bool
	rate            *daeapi.Bytes
}

type nativeSupportCache struct {
	pid       int
	supported bool
	known     bool
	checkedAt time.Time
}

// nativeSettings 读取当前配置里的 api 段。读不到配置时按没开启处理。
func (tracker *connectionTracker) nativeSettings(ctx context.Context) (daeconfig.APISettings, string) {
	if tracker.native == nil || tracker.configuration == nil {
		return daeconfig.APISettings{}, ""
	}
	document, location, err := readDaeAPIConfig(ctx, tracker.configuration)
	if err != nil {
		return daeconfig.APISettings{}, ""
	}
	return location.Settings, document.Content
}

// syncNativeLocked 从 API 采集一轮。返回真表示这一轮已经处理完，不要再读日志。
// 调用方必须持有 syncMu。
func (tracker *connectionTracker) syncNativeLocked(ctx context.Context, status host.Status) bool {
	settings, content := tracker.nativeSettings(ctx)
	tracker.nativeState.enabled = settings.Enabled
	tracker.nativeState.reachable = false
	if !settings.Enabled {
		tracker.leaveNativeLocked()
		return false
	}
	if status.MainPID <= 0 {
		if tracker.source != connectionSourceAPI {
			return false
		}
		// dae 停了：没有进行中的连接，已有记录照常保留。
		tracker.store.CloseMissing(nil)
		tracker.nativeState.activeTotal, tracker.nativeState.activeTruncated = 0, false
		tracker.nativeState.rate = nil
		tracker.logsOK, tracker.syncedAt = true, time.Now()
		return true
	}

	batch, err := tracker.native.Collect(ctx, settings, func(id string) bool {
		return tracker.nativeState.seen[id].closed
	})
	if err != nil {
		tracker.nativeState.rate = nil
		// 已经在用 API 就不退回日志：两边的记录没有共同编号，来回切会重复计数。
		// 从没连上过则多半是配置写好了、dae 还没重启，这时日志仍是唯一的来源。
		if tracker.source == connectionSourceAPI {
			tracker.logsOK = false
			return true
		}
		return false
	}
	if tracker.source != connectionSourceAPI {
		tracker.enterNativeLocked(ctx, status, content)
	}
	tracker.nativeState.reachable = true
	tracker.ingestNativeLocked(ctx, batch, status)
	tracker.logsOK = true
	tracker.syncedAt = time.Now()
	if runtime, runtimeErr := tracker.native.Runtime(ctx, settings); runtimeErr == nil && runtime.Traffic != nil {
		tracker.traffic.observe(time.Now(), *runtime.Traffic)
		rate := runtime.Traffic.Rate
		tracker.nativeState.rate = &rate
	} else {
		tracker.nativeState.rate = nil
	}
	return true
}

func (tracker *connectionTracker) enterNativeLocked(ctx context.Context, status host.Status, content string) {
	tracker.source = connectionSourceAPI
	tracker.nativeState.seen = make(map[string]nativeSeen)
	tracker.nativeState.countFrom = tracker.watermark
	// 之前的日志级别不够时，日志里的"零连接"是没记录而不是没有，不能当成已覆盖。
	if connectionLogSuppressed(daeconfig.LogLevel(content), tracker.connectionLogLevel(ctx, status.MainPID)) {
		tracker.coverage, tracker.syncedAt = time.Time{}, time.Time{}
	}
}

// leaveNativeLocked 在用户关掉 API 后切回日志。
func (tracker *connectionTracker) leaveNativeLocked() {
	if tracker.source != connectionSourceAPI {
		return
	}
	tracker.source = connectionSourceLog
	tracker.store.CloseMissing(nil)
	// 从头回填，但跳过已经从 API 计过的时段。
	tracker.cursor, tracker.watermark = "", time.Now().UTC()
	tracker.nativeState.seen = nil
	tracker.nativeState.activeTotal, tracker.nativeState.activeTruncated = 0, false
	tracker.nativeState.rate = nil
}

func (tracker *connectionTracker) ingestNativeLocked(ctx context.Context, batch daeapi.Batch, status host.Status) {
	now := time.Now().UTC()
	tracker.nativeState.activeTotal = batch.ActiveTotal
	tracker.nativeState.activeTruncated = batch.ActiveTruncated
	tracker.updateNativeCoverage(ctx, batch, status)

	active := make(map[string]bool, len(batch.Active))
	for _, event := range batch.Active {
		active[event.ID] = true
	}
	fresh := make([]daeconn.Event, 0, len(batch.Active)+len(batch.Closed))
	for _, group := range [][]daeconn.Event{batch.Active, batch.Closed} {
		for _, event := range group {
			previous, seen := tracker.nativeState.seen[event.ID]
			closed := event.State == daeconn.StateClosed
			if closed {
				event.UploadRate, event.DownloadRate = nil, nil
			} else {
				elapsed := now.Sub(previous.at).Seconds()
				if !previous.closed {
					event.UploadRate = byteRate(previous.uploadBytes, event.UploadBytes, elapsed)
					event.DownloadRate = byteRate(previous.downloadBytes, event.DownloadBytes, elapsed)
				}
			}
			next := nativeSeen{closed: closed, at: now}
			if !closed {
				next.uploadBytes = copyUint64(event.UploadBytes)
				next.downloadBytes = copyUint64(event.DownloadBytes)
			}
			tracker.nativeState.seen[event.ID] = next
			if !seen && !event.Timestamp.After(tracker.nativeState.countFrom) {
				// 切换来源之前建立的连接：日志已经记过一行，再写就成了两行。
				continue
			}
			if !seen {
				tracker.accepted.Add(event.Timestamp, 1)
			}
			fresh = append(fresh, event)
		}
	}
	tracker.store.Update(fresh)
	if !batch.ActiveTruncated {
		tracker.store.CloseMissing(active)
	}
	for id, seen := range tracker.nativeState.seen {
		if now.Sub(seen.at) > nativeSeenTTL {
			delete(tracker.nativeState.seen, id)
		}
	}
}

func copyUint64(value *uint64) *uint64 {
	if value == nil {
		return nil
	}
	copied := *value
	return &copied
}

func byteRate(previous, current *uint64, elapsed float64) *uint64 {
	if previous == nil || current == nil || elapsed <= 0 || *current < *previous {
		return nil
	}
	rate := uint64(float64(*current-*previous) / elapsed)
	return &rate
}

// updateNativeCoverage 维护曲线可信区间的起点，口径与日志一致：宁可少声称知道。
func (tracker *connectionTracker) updateNativeCoverage(ctx context.Context, batch daeapi.Batch, status host.Status) {
	since := batch.CoveredSince
	if since.IsZero() {
		return
	}
	if !tracker.syncedAt.IsZero() && !tracker.syncedAt.Before(since) {
		return // 上次采集晚于这批的起点，首尾相接，没有缺口。
	}
	if tracker.coverage.IsZero() {
		// 历史只在本次运行内有效，更早的时段无从知道。dae 可能刚重启过（开启 API 就要
		// 重启），缓存里的启动时间是上一次的，这里必须取最新的。
		if latest, err := tracker.host.Status(ctx); err == nil {
			status = latest
		}
		if started, err := time.Parse(time.RFC3339, status.ActiveSince); err == nil && started.After(since) {
			since = started.UTC()
		}
	}
	if since.After(tracker.coverage) {
		tracker.coverage = since
	}
}

// nativeSupported 判断当前 dae 认不认识 api 段。每个 PID 只问一次，失败则稍后重试。
func (tracker *connectionTracker) nativeSupported(ctx context.Context, pid int) bool {
	if tracker.native == nil || tracker.outline == nil || pid <= 0 {
		return false
	}
	tracker.supportMu.Lock()
	defer tracker.supportMu.Unlock()
	now := time.Now()
	cache := tracker.supportCache
	if cache.pid == pid && (cache.known || now.Sub(cache.checkedAt) < connectionLogLevelRetry) {
		return cache.supported
	}
	outline, err := tracker.outline.Outline(ctx)
	supported := err == nil && outlineHasAPI(outline)
	tracker.supportCache = nativeSupportCache{pid: pid, supported: supported, known: err == nil, checkedAt: now}
	return supported
}

func outlineHasAPI(outline dae.Outline) bool {
	for _, section := range outline.Structure {
		if section.Mapping == "api" {
			return true
		}
	}
	return false
}

var connectionLogLevelRank = map[string]int{"error": 0, "warn": 1, "info": 2, "debug": 3, "trace": 4}

// connectionLogSuppressed 判断当前日志级别是否压住了连接流水。级别认不出时不下结论。
func connectionLogSuppressed(current, required string) bool {
	currentRank, known := connectionLogLevelRank[current]
	return known && currentRank < connectionLogLevelRank[required]
}
