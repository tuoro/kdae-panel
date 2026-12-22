package app

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconn"
)

func connectionEvent(overrides daeconn.Event) daeconn.Event {
	at := time.Now().UTC().Add(-time.Minute)
	event := daeconn.Event{
		ID: "c_a", State: daeconn.StateActive, Timestamp: at,
		Network: "tcp", Src: "[2001:db8::2]:5000",
		Target: "[2001:db8::1]:443", DstAddr: "[2001:db8::1]:443",
		Sniffed: "Example.COM.", Outbound: "代理", Dialer: "香港 01", Pname: "curl",
	}
	if overrides.ID != "" {
		event.ID = overrides.ID
	}
	if overrides.State != "" {
		event.State = overrides.State
	}
	if !overrides.Timestamp.IsZero() {
		event.Timestamp = overrides.Timestamp
	}
	if overrides.Network != "" {
		event.Network = overrides.Network
	}
	if overrides.Src != "" {
		event.Src = overrides.Src
	}
	if overrides.Target != "" {
		event.Target = overrides.Target
	}
	if overrides.DstAddr != "" {
		event.DstAddr = overrides.DstAddr
	}
	if overrides.Sniffed != "" {
		event.Sniffed = overrides.Sniffed
	}
	if overrides.Outbound != "" {
		event.Outbound = overrides.Outbound
	}
	if overrides.Dialer != "" {
		event.Dialer = overrides.Dialer
	}
	if overrides.Pname != "" {
		event.Pname = overrides.Pname
	}
	event.UploadBytes = overrides.UploadBytes
	event.DownloadBytes = overrides.DownloadBytes
	event.EndedAt = overrides.EndedAt
	event.UploadRate = overrides.UploadRate
	event.DownloadRate = overrides.DownloadRate
	return event
}

func TestConnectionEntryAddresses(t *testing.T) {
	for _, test := range []struct {
		name  string
		event daeconn.Event
		check func(t *testing.T, entry connectionEntry)
	}{
		{
			name: "IPv4 映射地址还原，IPv6 目标保持规范化",
			event: daeconn.Event{
				ID: "c_v6", State: daeconn.StateActive, Network: "tcp6", Timestamp: time.Now().UTC(),
				Src: "[::ffff:192.0.2.10]:1234", Target: "[2001:db8::1]:443", DstAddr: "[2001:db8::1]:443", Sniffed: "Example.COM.",
			},
			check: func(t *testing.T, entry connectionEntry) {
				if entry.Client != "192.0.2.10" || entry.Network != "tcp" || entry.Host != "example.com" ||
					entry.Port != 443 || entry.Address != "[2001:db8::1]:443" {
					t.Fatalf("entry = %+v", entry)
				}
			},
		},
		{
			name: "没有单一目标的 UDP 只保留 ID/客户端，不写 invalid AddrPort",
			event: daeconn.Event{
				ID: "c_udp", State: daeconn.StateActive, Network: "udp", Timestamp: time.Now().UTC(),
				Src: "192.0.2.10:5000", Target: "invalid AddrPort", DstAddr: "invalid AddrPort", Outbound: "direct",
			},
			check: func(t *testing.T, entry connectionEntry) {
				if entry.ID != "c_udp" || entry.Network != "udp" || entry.Client != "192.0.2.10" ||
					entry.Host != "" || entry.Port != 0 || entry.Address != "" {
					t.Fatalf("entry = %+v", entry)
				}
			},
		},
		{
			name: "日志的 sniffed 带端口时 Host 仍只有域名",
			event: daeconn.Event{
				ID: "logkey", Network: "tcp", Timestamp: time.Now().UTC(),
				Src: "192.0.2.10:5000", Target: "example.com:443", Sniffed: "example.com:443",
			},
			check: func(t *testing.T, entry connectionEntry) {
				if entry.Host != "example.com" || entry.Port != 443 || entry.Address != "" {
					t.Fatalf("entry = %+v", entry)
				}
			},
		},
		{
			name: "只有 IP 时 Host 就是 IP，目标过滤按规范化地址匹配",
			event: daeconn.Event{
				ID: "c_ip", State: daeconn.StateActive, Network: "tcp", Timestamp: time.Now().UTC(),
				Src: "192.0.2.10:5000", Target: "203.0.113.1:80", DstAddr: "203.0.113.1:80",
			},
			check: func(t *testing.T, entry connectionEntry) {
				if entry.Host != "203.0.113.1" || entry.Port != 80 || entry.Address != "203.0.113.1:80" {
					t.Fatalf("entry = %+v", entry)
				}
			},
		},
	} {
		t.Run(test.name, func(t *testing.T) {
			test.check(t, connectionEntryOf(test.event))
		})
	}
}

func TestConnectionFilter(t *testing.T) {
	ipv6Event := connectionEvent(daeconn.Event{ID: "c_v6"})
	ipv6Event.Src = "[::ffff:192.0.2.10]:5000"
	ipv6Event.Target, ipv6Event.DstAddr, ipv6Event.Sniffed = "[2001:db8::1]:443", "[2001:db8::1]:443", ""
	ipv6 := ipv6Event
	ipv4 := connectionEvent(daeconn.Event{
		ID: "c_v4", Src: "192.0.2.10:1000", Target: "203.0.113.1:80", DstAddr: "203.0.113.1:80",
		Sniffed: "API.GitHub.com.", Outbound: "流媒体", Dialer: "日本 01", Pname: "firefox",
	})
	noTarget := connectionEvent(daeconn.Event{
		ID: "c_udp", Network: "udp", Src: "192.0.2.10:5000", Target: "invalid AddrPort", DstAddr: "invalid AddrPort",
	})
	logEvent := connectionEvent(daeconn.Event{ID: ""})
	logEvent.State = ""
	for _, test := range []struct {
		name   string
		filter connectionFilter
		event  daeconn.Event
		want   bool
	}{
		{"IPv6 client 映射地址精确匹配", connectionFilter{client: "::ffff:192.0.2.10"}, ipv6, true},
		{"IPv6 target 大小写和方括号归一", connectionFilter{target: "[2001:DB8::1]"}, ipv6, true},
		{"映射客户端不匹配其他 IP", connectionFilter{client: "192.0.2.11"}, ipv6, false},
		{"q 不分大小写找域名", connectionFilter{text: "api.github.com"}, ipv4, true},
		{"q 找进程和节点", connectionFilter{text: "FIREFOX"}, ipv4, true},
		{"q 找地址", connectionFilter{text: "203.0.113.1:80"}, ipv4, true},
		{"q 找分组", connectionFilter{text: "流媒体"}, ipv4, true},
		{"没有目标的 UDP 仍可按 ID 存在，但没有 Host", connectionFilter{text: "invalid"}, noTarget, false},
		{"各条件是且", connectionFilter{group: "代理", text: "example.com"}, ipv4, false},
		{"日志忽略 state=active", connectionFilter{state: daeconn.StateActive}, logEvent, true},
		{"日志忽略 state=closed", connectionFilter{state: daeconn.StateClosed}, logEvent, true},
		{"API closed 不算 active", connectionFilter{state: daeconn.StateActive}, connectionEvent(daeconn.Event{State: daeconn.StateClosed}), false},
	} {
		t.Run(test.name, func(t *testing.T) {
			if got := test.filter.matches(test.event); got != test.want {
				t.Fatalf("matches = %v, want %v", got, test.want)
			}
		})
	}
}

func TestSortConnectionEvents(t *testing.T) {
	at := func(minutesAgo int) time.Time { return time.Now().UTC().Add(-time.Duration(minutesAgo) * time.Minute) }
	old := connectionEvent(daeconn.Event{ID: "old", Timestamp: at(10)})
	newer := connectionEvent(daeconn.Event{ID: "newer", Timestamp: at(2)})
	fast := connectionEvent(daeconn.Event{ID: "fast", Timestamp: at(5), UploadRate: uint64Ptr(10), DownloadRate: uint64Ptr(5)})
	slow := connectionEvent(daeconn.Event{ID: "slow", Timestamp: at(1), UploadRate: uint64Ptr(2), DownloadRate: uint64Ptr(1)})
	unknown := connectionEvent(daeconn.Event{ID: "unknown", Timestamp: at(3)})
	heavy := connectionEvent(daeconn.Event{ID: "heavy", Timestamp: at(4), UploadBytes: uint64Ptr(100), DownloadBytes: uint64Ptr(200)})
	light := connectionEvent(daeconn.Event{ID: "light", Timestamp: at(6), UploadBytes: uint64Ptr(1), DownloadBytes: uint64Ptr(2)})
	closedOld := connectionEvent(daeconn.Event{ID: "closed-old", State: daeconn.StateClosed, Timestamp: at(30), EndedAt: timePtr(at(1))})
	closedNew := connectionEvent(daeconn.Event{ID: "closed-new", State: daeconn.StateClosed, Timestamp: at(40), EndedAt: timePtr(at(2))})
	closedFallback := connectionEvent(daeconn.Event{ID: "closed-fallback", State: daeconn.StateClosed, Timestamp: at(3)})
	for _, test := range []struct {
		name  string
		sort  string
		state string
		input []daeconn.Event
		want  []string
	}{
		{"默认按最新建立", "recent", "", []daeconn.Event{old, newer, fast}, []string{"newer", "fast", "old"}},
		{"速度未知排最后，速度相同按建立时间", "speed", "active", []daeconn.Event{unknown, slow, fast, old}, []string{"fast", "slow", "unknown", "old"}},
		{"流量未知排最后，流量相同按建立时间", "traffic", "active", []daeconn.Event{unknown, light, heavy, old}, []string{"heavy", "light", "unknown", "old"}},
		{"已结束按结束时间，没有结束时间用建立时间", "traffic", "closed", []daeconn.Event{closedFallback, closedNew, closedOld}, []string{"closed-old", "closed-new", "closed-fallback"}},
	} {
		t.Run(test.name, func(t *testing.T) {
			sortConnectionEvents(test.input, test.sort, connectionSourceAPI, test.state)
			got := make([]string, len(test.input))
			for index, event := range test.input {
				got[index] = event.ID
			}
			if !equalStrings(got, test.want) {
				t.Fatalf("order = %v, want %v", got, test.want)
			}
		})
	}
}

func TestConnectionByteRate(t *testing.T) {
	for _, test := range []struct {
		name     string
		previous *uint64
		current  *uint64
		elapsed  float64
		want     *uint64
	}{
		{"首次没有上次字节", nil, uint64Ptr(100), 2, nil},
		{"没有计数", uint64Ptr(100), nil, 2, nil},
		{"字节倒退", uint64Ptr(100), uint64Ptr(50), 2, nil},
		{"正常差值", uint64Ptr(100), uint64Ptr(300), 2, uint64Ptr(100)},
		{"零差值也是已知的 0", uint64Ptr(100), uint64Ptr(100), 2, uint64Ptr(0)},
		{"时间没有前进", uint64Ptr(100), uint64Ptr(300), 0, nil},
	} {
		t.Run(test.name, func(t *testing.T) {
			got := byteRate(test.previous, test.current, test.elapsed)
			if (got == nil) != (test.want == nil) || got != nil && *got != *test.want {
				t.Fatalf("byteRate = %v, want %v", got, test.want)
			}
		})
	}
}

func TestConnectionsResponseShapesFilteringAndSelected(t *testing.T) {
	a := nativeEvent("a", daeconn.StateActive, 5*time.Minute)
	a.Outbound = "代理"
	b := nativeEvent("b", daeconn.StateActive, 4*time.Minute)
	b.Outbound = "流媒体"
	c := nativeEvent("c", daeconn.StateActive, 3*time.Minute)
	c.Outbound = "代理"
	closed := nativeEvent("done", daeconn.StateClosed, time.Minute)
	closed.Outbound = "代理"
	ended := time.Now().UTC().Add(-30 * time.Second)
	closed.EndedAt = &ended
	client := &fakeNativeClient{active: []daeconn.Event{a, b, c}, closed: []daeconn.Event{closed}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)

	all := requestConnections(t, tracker, "?limit=1&buckets=24&state=active&group=代理&id=b")
	if all.Matched != 2 || len(all.Entries) != 1 || all.Selected == nil || all.Selected.ID != "b" {
		t.Fatalf("matched=%d entries=%d selected=%+v", all.Matched, len(all.Entries), all.Selected)
	}
	if len(all.Series) != 24 || len(all.Groups) != 2 {
		t.Fatalf("series=%d groups=%v", len(all.Series), all.Groups)
	}
	group := requestConnections(t, tracker, "?limit=100&state=active&group=代理&q=EXAMPLE")
	if group.Matched != 2 || len(group.Entries) != 2 {
		t.Fatalf("筛选 matched=%d entries=%d", group.Matched, len(group.Entries))
	}
	noEntries := requestConnections(t, tracker, "?state=active")
	if noEntries.Entries != nil || noEntries.Series != nil {
		t.Fatalf("未带 limit/buckets 不应返回 entries/series: entries=%d series=%d", len(noEntries.Entries), len(noEntries.Series))
	}
	closedOnly := requestConnections(t, tracker, "?limit=100&state=closed")
	if closedOnly.Matched != 1 || len(closedOnly.Entries) != 1 || closedOnly.Entries[0].State != daeconn.StateClosed {
		t.Fatalf("closed = %+v", closedOnly.Entries)
	}
}

func TestDisconnectMatchingStopsAndOnlyMatchesActive(t *testing.T) {
	a := nativeEvent("a", daeconn.StateActive, time.Minute)
	a.Outbound = "代理"
	b := nativeEvent("b", daeconn.StateActive, time.Minute)
	b.Outbound = "流媒体"
	closed := nativeEvent("c", daeconn.StateClosed, time.Minute)
	closed.Outbound = "代理"
	for _, test := range []struct {
		name      string
		query     string
		closeErr  error
		wantCode  int
		wantCalls []string
	}{
		{"只断开匹配的进行中", "?state=active&group=代理", nil, http.StatusNoContent, []string{"a"}},
		{"流媒体只断开自己的进行中", "?state=active&group=流媒体", nil, http.StatusNoContent, []string{"b"}},
		{"遇到第一个错误就停下来", "?state=active", errors.New("dae stopped"), http.StatusBadGateway, nil},
		{"state=closed 没有可断开的", "?state=closed", nil, http.StatusNoContent, []string{}},
	} {
		t.Run(test.name, func(t *testing.T) {
			client := &fakeNativeClient{active: []daeconn.Event{a, b}, closed: []daeconn.Event{closed}, closeErr: test.closeErr}
			tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
			recorder := httptest.NewRecorder()
			request := httptest.NewRequest(http.MethodDelete, "/api/v1/connections"+test.query, nil)
			tracker.handleDisconnectMatching(recorder, request)
			if recorder.Code != test.wantCode {
				t.Fatalf("code = %d, body = %s", recorder.Code, recorder.Body.String())
			}
			if test.wantCalls != nil && !equalStrings(client.closeCalls, test.wantCalls) {
				t.Fatalf("close calls = %v, want %v", client.closeCalls, test.wantCalls)
			}
			if test.closeErr != nil && len(client.closeCalls) != 1 {
				t.Fatalf("遇错应立即停止，calls=%v", client.closeCalls)
			}
			if test.name == "只断开匹配的进行中" || test.name == "流媒体只断开自己的进行中" {
				merged, _ := tracker.store.Merge(nil)
				states := map[string]string{}
				for _, event := range merged {
					states[event.ID] = event.State
				}
				if test.wantCalls[0] == "a" {
					if states["a"] != daeconn.StateClosed || states["b"] != daeconn.StateActive {
						t.Fatalf("只应关闭 a: %v", states)
					}
				} else if states["b"] != daeconn.StateClosed || states["a"] != daeconn.StateActive {
					t.Fatalf("只应关闭 b: %v", states)
				}
			}
		})
	}
}

func TestDisconnectOneRefreshesAfterDelete(t *testing.T) {
	client := &fakeNativeClient{active: []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute)}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)
	requestConnections(t, tracker, "?limit=10")
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodDelete, "/api/v1/connections/a", nil)
	request.SetPathValue("id", "a")
	tracker.handleDisconnectOne(recorder, request)
	if recorder.Code != http.StatusNoContent || len(client.closeCalls) != 1 || client.closeCalls[0] != "a" {
		t.Fatalf("code=%d calls=%v body=%s", recorder.Code, client.closeCalls, recorder.Body.String())
	}
	merged, _ := tracker.store.Merge(nil)
	if len(merged) != 1 || merged[0].State != daeconn.StateClosed || merged[0].EndedAt == nil {
		t.Fatalf("断开后没有立即重采关闭状态: %+v", merged)
	}
}

func TestConnectionsHostNilAndInvalidQuery(t *testing.T) {
	tracker := &connectionTracker{}
	recorder := httptest.NewRecorder()
	tracker.handleList(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/connections", nil))
	if recorder.Code != http.StatusServiceUnavailable {
		t.Fatalf("host nil code = %d", recorder.Code)
	}
	client := &fakeNativeClient{active: []daeconn.Event{nativeEvent("a", daeconn.StateActive, time.Minute)}}
	withHost, _ := newNativeTracker(t, client, nativeEnabledConfig)
	for query, code := range map[string]int{"?limit=0": 400, "?limit=2001": 400, "?buckets=0": 400, "?sort=nope": 400, "?limit=x": 400} {
		recorder := httptest.NewRecorder()
		withHost.handleList(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/connections"+query, nil))
		if recorder.Code != code {
			t.Fatalf("%s code = %d, want %d", query, recorder.Code, code)
		}
	}
}

func uint64Ptr(value uint64) *uint64     { return &value }
func timePtr(value time.Time) *time.Time { return &value }
func equalStrings(left, right []string) bool {
	if len(left) != len(right) {
		return false
	}
	for index := range left {
		if left[index] != right[index] {
			return false
		}
	}
	return true
}
