package app

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"slices"
	"strconv"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconn"
	"github.com/tuoro/kdae-panel/internal/host"
)

func number(value uint64) *uint64 { return &value }

func eventIDs(events []daeconn.Event) []string {
	ids := make([]string, len(events))
	for index, event := range events {
		ids[index] = event.ID
	}
	return ids
}

func TestConnectionFilter(t *testing.T) {
	active := daeconn.Event{
		State: daeconn.StateActive, Client: "192.0.2.10", Host: "api.example.com", Address: "203.0.113.1:443",
		Outbound: "流媒体", Dialer: "Tokyo 01", Pname: "curl",
	}
	for _, test := range []struct {
		query string
		want  bool
	}{
		{"", true},
		{"state=active", true},
		{"state=closed", false},
		{"q=API.Example", true},
		{"q=203.0.113.1:443", true},
		{"q=192.0.2.10", true},
		{"q=流媒体", true},
		{"q=tokyo", true},
		{"q=CURL", true},
		{"q=nothing", false},
		{"group=流媒体&client=192.0.2.10&target=api.example.com", true},
		{"group=流媒体&client=192.0.2.1", false},
		{"target=example.com", false},
		{"group=流", false},
	} {
		request := httptest.NewRequest(http.MethodGet, "/?"+test.query, nil)
		if got := connectionFilterOf(request.URL.Query()).matches(active); got != test.want {
			t.Errorf("%q 匹配结果 = %v，期望 %v", test.query, got, test.want)
		}
	}
}

func TestSortConnections(t *testing.T) {
	at := func(minutes int) time.Time { return time.Unix(int64(minutes)*60, 0) }
	ended := at(9)
	events := []daeconn.Event{
		{ID: "没有计数", Timestamp: at(5)},
		{ID: "慢但流量大", Timestamp: at(1), UploadRate: number(1), DownloadRate: number(1), UploadBytes: number(900), DownloadBytes: number(900)},
		{ID: "空闲", Timestamp: at(4), UploadRate: number(0), DownloadRate: number(0), UploadBytes: number(1), DownloadBytes: number(1)},
		{ID: "快", Timestamp: at(2), UploadRate: number(500), DownloadRate: number(1), UploadBytes: number(9), DownloadBytes: number(9)},
		{ID: "刚结束", Timestamp: at(0), EndedAt: &ended},
	}
	for order, want := range map[string][]string{
		"":        {"刚结束", "没有计数", "空闲", "快", "慢但流量大"},
		"speed":   {"快", "慢但流量大", "空闲", "刚结束", "没有计数"},
		"traffic": {"慢但流量大", "快", "空闲", "刚结束", "没有计数"},
	} {
		sortConnections(events, order)
		if got := eventIDs(events); !slices.Equal(got, want) {
			t.Errorf("按 %q 排序得到 %v，期望 %v", order, got, want)
		}
	}
}

func TestTopConnectionsMergesAddressesOfOneDevice(t *testing.T) {
	events := []daeconn.Event{
		{Client: "2001:db8::10", Mac: "02:00:00:00:00:10"},
		{Client: "192.0.2.10", Mac: "02:00:00:00:00:10"},
		{Client: "192.0.2.11"},
	}
	for index := range 6 {
		events = append(events, daeconn.Event{Client: "192.0.2.10" + strconv.Itoa(index)})
	}
	top, total := topConnections(events, connectionClient)
	if len(top) != connectionsTopFacets || total != 8 || top[0].Label != "2001:db8::10" || top[0].Count != 2 {
		t.Fatalf("top=%+v total=%d", top, total)
	}
	if top, total = topConnections(events, connectionTarget); len(top) != 0 || total != 0 {
		t.Fatalf("没有目标的连接不应计入目标: top=%+v total=%d", top, total)
	}
}

func TestConnectionSeriesCoversWholeWindow(t *testing.T) {
	end := time.Unix(10_000, 0)
	timeline := daeconn.NewTimeline(daeconn.Window)
	for _, age := range []time.Duration{0, time.Minute, 14 * time.Minute} {
		timeline.Add(end.Add(-time.Second-age), 1)
	}
	series := connectionSeries(timeline.Count, end, 7) // 900 秒除不尽 7
	if total := seriesTotal(series); len(series) != 7 || total != 3 || !series[0].At.Equal(end.Add(-daeconn.Window)) || series[6].Count != 2 {
		t.Fatalf("series=%+v", series)
	}
}

func TestByteRate(t *testing.T) {
	for _, test := range []struct {
		name              string
		previous, current *uint64
		elapsed           time.Duration
		want              *uint64
	}{
		{"第一次见到", nil, number(100), 2 * time.Second, nil},
		{"没有计数", number(100), nil, 2 * time.Second, nil},
		{"计数倒退", number(100), number(50), 2 * time.Second, nil},
		{"时间没有前进", number(100), number(300), 0, nil},
		{"没有流量是已知的零", number(100), number(100), 2 * time.Second, number(0)},
		{"按实际间隔平均", number(100), number(400), 1500 * time.Millisecond, number(200)},
	} {
		got := byteRate(test.previous, test.current, test.elapsed)
		if (got == nil) != (test.want == nil) || got != nil && *got != *test.want {
			t.Errorf("%s: 得到 %v，期望 %v", test.name, got, test.want)
		}
	}
}

func TestConnectionListAppliesFilterOnlyToEntries(t *testing.T) {
	a, b, c := nativeEvent("a", daeconn.StateActive, 5*time.Minute), nativeEvent("b", daeconn.StateActive, 4*time.Minute), nativeEvent("c", daeconn.StateClosed, time.Hour)
	b.Outbound = "流媒体"
	ended := time.Now().UTC().Add(-time.Minute)
	c.EndedAt = &ended // 一小时前建立、刚结束的也要看得到
	client := &fakeNativeClient{active: []daeconn.Event{a, b}, closed: []daeconn.Event{c}}
	tracker, _ := newNativeTracker(t, client, nativeEnabledConfig)

	for _, test := range []struct {
		query    string
		entries  []string
		matched  int
		selected string
	}{
		{"", nil, 3, ""},
		{"limit=9&state=active", []string{"b", "a"}, 2, ""},
		{"limit=1&state=active", []string{"b"}, 2, ""},
		{"limit=9&state=closed", []string{"c"}, 1, ""},
		{"limit=9&state=active&group=流媒体&id=c", []string{"b"}, 1, "c"},
		{"limit=9&q=gone", []string{}, 0, ""},
		{"limit=9&id=gone", []string{"c", "b", "a"}, 3, ""},
	} {
		response := requestConnections(t, tracker, "?"+test.query)
		selected := ""
		if response.Selected != nil {
			selected = response.Selected.ID
		}
		if !slices.Equal(eventIDs(response.Entries), test.entries) || response.Matched != test.matched || selected != test.selected {
			t.Errorf("%q: entries=%v matched=%d selected=%q", test.query, eventIDs(response.Entries), response.Matched, selected)
		}
		if (response.Entries == nil) != (test.query == "") {
			t.Errorf("%q: 只有不带 limit 才不返回 entries: %v", test.query, response.Entries)
		}
		if response.Summary.WindowClients != 1 || response.Summary.WindowTargets != 3 || len(response.Groups) != 2 || len(response.Series) != 0 {
			t.Errorf("%q: 筛选条件影响了统计: %+v groups=%v", test.query, response.Summary, response.Groups)
		}
	}
}

func TestConnectionListIgnoresStateForLogs(t *testing.T) {
	tracker, _ := newNativeTracker(t, &fakeNativeClient{}, "global { log_level: info }", host.LogEntry{
		Timestamp: time.Now().UTC().Add(-time.Minute),
		Message:   `level=info msg="192.0.2.10:1000 <-> a.example:443" ip=203.0.113.1:443 network=tcp4 outbound=proxy`,
	})
	for _, state := range []string{daeconn.StateActive, daeconn.StateClosed} {
		if response := requestConnections(t, tracker, "?limit=9&state="+state); len(response.Entries) != 1 {
			t.Errorf("state=%s 时日志记录应照常列出: %+v", state, response.Entries)
		}
	}
}

func TestConnectionListRejectsInvalidNumbers(t *testing.T) {
	tracker, _ := newNativeTracker(t, &fakeNativeClient{}, nativeEnabledConfig)
	for _, query := range []string{"limit=0", "limit=2001", "limit=x", "buckets=0", "buckets=241"} {
		recorder := httptest.NewRecorder()
		tracker.handleList(recorder, httptest.NewRequest(http.MethodGet, "/?"+query, nil))
		if recorder.Code != http.StatusBadRequest {
			t.Errorf("%s 状态码 = %d", query, recorder.Code)
		}
	}
}

func TestDisconnect(t *testing.T) {
	for _, test := range []struct {
		name, id, query string
		closeErr        error
		wantCode        int
		wantCalls       []string
	}{
		{"指定一条", "b", "", nil, http.StatusNoContent, []string{"b"}},
		{"只断符合条件的进行中连接", "", "group=代理", nil, http.StatusNoContent, []string{"a"}},
		{"没有条件就是全部", "", "", nil, http.StatusNoContent, []string{"a", "b"}},
		{"已结束的没有可断的", "", "state=closed", nil, http.StatusNoContent, nil},
		{"遇到第一个错误就停", "", "", errors.New("dae stopped"), http.StatusBadGateway, []string{"a"}},
	} {
		t.Run(test.name, func(t *testing.T) {
			a, b, c := nativeEvent("a", daeconn.StateActive, time.Minute), nativeEvent("b", daeconn.StateActive, 2*time.Minute), nativeEvent("c", daeconn.StateClosed, time.Minute)
			a.Outbound, b.Outbound, c.Outbound = "代理", "流媒体", "代理"
			client := &fakeNativeClient{active: []daeconn.Event{a, b}, closed: []daeconn.Event{c}, closeErr: test.closeErr}
			tracker, configuration := newNativeTracker(t, client, nativeEnabledConfig)
			requestConnections(t, tracker, "")

			request := httptest.NewRequest(http.MethodDelete, "/?"+test.query, nil)
			request.SetPathValue("id", test.id)
			recorder := httptest.NewRecorder()
			daeRouteHandler(configuration, tracker.handleDisconnect)(recorder, request)
			if recorder.Code != test.wantCode || !slices.Equal(client.closeCalls, test.wantCalls) {
				t.Fatalf("状态码 = %d，断开了 %v，响应 = %s", recorder.Code, client.closeCalls, recorder.Body.String())
			}
			// 刚采集过也要马上看到结果，不能等 connectionFreshness。
			if left := requestConnections(t, tracker, "?state=active").Matched; left != len(client.active) {
				t.Fatalf("还剩 %d 条进行中", left)
			}
		})
	}
}
