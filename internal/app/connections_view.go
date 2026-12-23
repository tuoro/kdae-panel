package app

import (
	"cmp"
	"context"
	"fmt"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
)

const (
	connectionsMaxEntries = 2000
	connectionsMaxBuckets = 240
	connectionsTopFacets  = 5
)

type connectionsSummary struct {
	WindowEvents  int `json:"windowEvents"`
	WindowClients int `json:"windowClients"`
	WindowTargets int `json:"windowTargets"`
	// ActiveConnections 只有从 API 读取时才有：日志只记建立，不知道连接还在不在。
	ActiveConnections *int `json:"activeConnections,omitempty"`
}

// connectionBucket 是一段等长时间内的新建连接数，At 是起点。
type connectionBucket struct {
	At    time.Time `json:"at"`
	Count int       `json:"count"`
}

type connectionFacet struct {
	ID    string `json:"id"`
	Label string `json:"label"`
	Count int    `json:"count"`
}

type connectionFacets struct {
	Clients []connectionFacet `json:"clients"`
	Targets []connectionFacet `json:"targets"`
}

// connectionsResponse 里只有 Entries 和 Matched 受筛选条件影响，其余都按整个时间窗算。
type connectionsResponse struct {
	ServiceRunning bool `json:"serviceRunning"`
	// Source 是连接记录的来源：dae 的 API，或 dae 的日志。LogsOK 表示该来源当前可读。
	Source           string          `json:"source"`
	NativeAPI        nativeAPIStatus `json:"nativeApi"`
	LogsOK           bool            `json:"logsOk"`
	LogLevel         string          `json:"logLevel,omitempty"`
	RequiredLogLevel string          `json:"requiredLogLevel"`
	// InterfaceBound 为假表示配置里没有绑定局域网/广域网接口；配置读不到时为 nil。
	InterfaceBound *bool              `json:"interfaceBound,omitempty"`
	Dropped        int                `json:"dropped,omitempty"`
	Truncated      bool               `json:"truncated,omitempty"`
	Rate           *daeapi.Bytes      `json:"rate,omitempty"`
	Summary        connectionsSummary `json:"summary"`
	Series         []connectionBucket `json:"series,omitempty"`
	SeriesSince    *time.Time         `json:"seriesSince,omitempty"`
	Facets         connectionFacets   `json:"facets"`
	Groups         []string           `json:"groups"`
	Entries        []daeconn.Event    `json:"entries,omitzero"` // 不带 limit 就没有；带了但一条都没有时是空列表
	Matched        int                `json:"matched"`
	Selected       *daeconn.Event     `json:"selected,omitempty"`
}

// connectionFilter 是列表和批量断开共用的条件，各项之间是「且」，空值不限制。
type connectionFilter struct {
	state, text, group, client, target string
}

func connectionFilterOf(query url.Values) connectionFilter {
	return connectionFilter{
		state:  query.Get("state"),
		text:   strings.ToLower(strings.TrimSpace(query.Get("q"))),
		group:  query.Get("group"),
		client: query.Get("client"),
		target: query.Get("target"),
	}
}

func (filter connectionFilter) matches(event daeconn.Event) bool {
	return (filter.state == "" || (filter.state == daeconn.StateActive) == (event.State == daeconn.StateActive)) &&
		(filter.group == "" || filter.group == event.Outbound) &&
		(filter.client == "" || filter.client == event.Client) &&
		(filter.target == "" || filter.target == event.Host) &&
		(filter.text == "" || slices.ContainsFunc(
			[]string{event.Host, event.Address, event.Client, event.Outbound, event.Dialer, event.Pname},
			func(value string) bool { return strings.Contains(strings.ToLower(value), filter.text) }))
}

// sortConnections 按速度或流量从大到小排，不知道的排最后；其余情况和并列时，最近的在前。
// 已结束的连接没有速度和流量，自然按结束时间排。
func sortConnections(events []daeconn.Event, order string) {
	weigh := func(daeconn.Event) int64 { return 0 }
	switch order {
	case "speed":
		weigh = func(event daeconn.Event) int64 { return totalBytes(event.UploadRate, event.DownloadRate) }
	case "traffic":
		weigh = func(event daeconn.Event) int64 { return totalBytes(event.UploadBytes, event.DownloadBytes) }
	}
	slices.SortFunc(events, func(a, b daeconn.Event) int {
		return cmp.Or(cmp.Compare(weigh(b), weigh(a)), b.LastAt().Compare(a.LastAt()), cmp.Compare(a.ID, b.ID))
	})
}

func totalBytes(upload, download *uint64) int64 {
	if upload == nil || download == nil {
		return -1
	}
	return int64(*upload + *download)
}

// topConnections 按 identify 给出的身份计数，返回最多的几项和一共有多少项。
func topConnections(events []daeconn.Event, identify func(daeconn.Event) (id, label string)) ([]connectionFacet, int) {
	index := make(map[string]int)
	facets := []connectionFacet{}
	for _, event := range events {
		id, label := identify(event)
		if id == "" {
			continue
		}
		at, exists := index[id]
		if !exists {
			// 事件从新到旧，首次出现的就是这个身份最新的地址。
			at = len(facets)
			index[id], facets = at, append(facets, connectionFacet{ID: id, Label: label})
		}
		facets[at].Count++
	}
	slices.SortFunc(facets, func(a, b connectionFacet) int {
		return cmp.Or(cmp.Compare(b.Count, a.Count), cmp.Compare(a.Label, b.Label))
	})
	return facets[:min(len(facets), connectionsTopFacets)], len(facets)
}

// connectionClient 有 MAC 就按 MAC 认设备，同一台设备的 IPv4 和 IPv6 算一个客户端。
func connectionClient(event daeconn.Event) (id, label string) {
	return cmp.Or(event.Mac, event.Client), event.Client
}

func connectionTarget(event daeconn.Event) (id, label string) {
	return event.Host, event.Host
}

func connectionGroups(events []daeconn.Event) []string {
	groups := []string{}
	for _, event := range events {
		if event.Outbound != "" && !slices.Contains(groups, event.Outbound) {
			groups = append(groups, event.Outbound)
		}
	}
	slices.Sort(groups)
	return groups
}

// connectionSeries 把时间窗切成等长的桶。空桶必须保留：零代表"这段时间确实没有新建
// 连接"，省略它会把安静期画成斜坡。
func connectionSeries(count func(from, to time.Time) int, end time.Time, buckets int) []connectionBucket {
	edge := func(index int) time.Time {
		return end.Add(-daeconn.Window + daeconn.Window*time.Duration(index)/time.Duration(buckets))
	}
	series := make([]connectionBucket, buckets)
	for index := range series {
		series[index] = connectionBucket{At: edge(index), Count: count(edge(index), edge(index+1))}
	}
	return series
}

// connectionNumber 读取条数一类的参数，不带就是零。
func connectionNumber(query url.Values, name string, limit int) (int, error) {
	raw := query.Get(name)
	if raw == "" {
		return 0, nil
	}
	value, err := strconv.Atoi(raw)
	if err != nil || value < 1 || value > limit {
		return 0, &apiError{http.StatusBadRequest, "invalid_connection_query", fmt.Sprintf("%s 必须是 1 到 %d 之间的整数", name, limit)}
	}
	return value, nil
}

func (tracker *connectionTracker) handleList(writer http.ResponseWriter, request *http.Request) {
	if tracker.host == nil {
		writeAPIError(writer, http.StatusServiceUnavailable, "host_service_unavailable", "主机服务管理尚未初始化")
		return
	}
	// 采到的状态和缓存是所有页面共用的：这个页面中途关掉，也要把这一轮读完。
	ctx, query := context.WithoutCancel(request.Context()), request.URL.Query()
	limit, limitErr := connectionNumber(query, "limit", connectionsMaxEntries)
	buckets, bucketsErr := connectionNumber(query, "buckets", connectionsMaxBuckets)
	if err := cmp.Or(limitErr, bucketsErr); err != nil {
		writeDaeRouteError(writer, err)
		return
	}

	status, statusErr := tracker.host.Status(ctx)
	current := tracker.refresh(ctx, connectionFreshness)
	if !current.nativeAPI.Enabled {
		current.nativeAPI.Supported = tracker.nativeSupported(ctx, status.MainPID)
	}
	filter := connectionFilterOf(query)
	if current.source == connectionSourceLog {
		filter.state = "" // 日志不知道连接还在不在
	}

	events, _ := tracker.store.Merge(nil)
	now := time.Now().UTC()
	windowStart := now.Add(-daeconn.Window)
	response := connectionsResponse{
		ServiceRunning:   statusErr == nil && status.MainPID > 0,
		Source:           current.source,
		NativeAPI:        current.nativeAPI,
		LogsOK:           current.logsOK,
		RequiredLogLevel: tracker.connectionLogLevel(ctx, status.MainPID),
		Dropped:          tracker.dropped.Count(windowStart, now),
		Truncated:        current.activeTruncated || !tracker.store.EvictedThrough().Before(windowStart),
		Rate:             current.rate,
		Series:           connectionSeries(tracker.accepted.Count, now, buckets),
		Groups:           connectionGroups(events),
	}
	response.Summary.WindowEvents = tracker.accepted.Count(windowStart, now)
	response.Facets.Clients, response.Summary.WindowClients = topConnections(events, connectionClient)
	response.Facets.Targets, response.Summary.WindowTargets = topConnections(events, connectionTarget)
	if current.source == connectionSourceAPI {
		response.Summary.ActiveConnections = &current.activeTotal
	}
	if !current.coverage.IsZero() {
		response.SeriesSince = &current.coverage
	}
	if tracker.configuration != nil {
		if document, err := tracker.configuration.Read(ctx); err == nil {
			response.LogLevel = daeconfig.LogLevel(document.Content)
			if bound, known := daeapi.GlobalInterfaces(document.Path, document.Content); known {
				response.InterfaceBound = &bound
			}
		}
	}

	if id := query.Get("id"); id != "" {
		if index := slices.IndexFunc(events, func(event daeconn.Event) bool { return event.ID == id }); index >= 0 {
			selected := events[index]
			response.Selected = &selected
		}
	}
	entries := slices.DeleteFunc(events, func(event daeconn.Event) bool { return !filter.matches(event) })
	response.Matched = len(entries)
	if limit > 0 {
		sortConnections(entries, query.Get("sort"))
		response.Entries = entries[:min(len(entries), limit)]
	}
	writeJSON(writer, http.StatusOK, response)
}

// handleDisconnect 断开路径里指定的一条，或所有符合条件的进行中连接。遇到第一个错误就停：
// dae 停了还逐条试，一千条就是一千次超时。
func (tracker *connectionTracker) handleDisconnect(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
	ctx, ids := context.WithoutCancel(request.Context()), []string{} // 中途离开页面也要断完
	if id := request.PathValue("id"); id != "" {
		ids = append(ids, id)
	} else {
		tracker.refresh(ctx, connectionFreshness)
		filter := connectionFilterOf(request.URL.Query())
		events, _ := tracker.store.Merge(nil)
		for _, event := range events {
			if event.State == daeconn.StateActive && filter.matches(event) {
				ids = append(ids, event.ID)
			}
		}
	}
	var err error
	for _, id := range ids {
		if err = tracker.native.CloseConnection(ctx, settings, id); err != nil {
			break
		}
	}
	tracker.refresh(ctx, 0) // 让页面马上看到结果，出错时也一样
	if err == nil {
		writer.WriteHeader(http.StatusNoContent)
	}
	return err
}
