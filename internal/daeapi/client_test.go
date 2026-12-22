package daeapi

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
)

const secret = "0123456789abcdef"

// fakeDae 按 kdae r1635 的真实响应格式应答。
type fakeDae struct {
	connections string
	flows       []string // 最新在前
	nodes       string
	settings    string
	runtime     string
	// gone 大于零时，带游标的请求先返回这么多次 410。
	gone       int
	flowLimits []string
	requests   []string
}

func (f *fakeDae) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	f.requests = append(f.requests, request.URL.Path)
	if request.Header.Get("Authorization") != "Bearer "+secret {
		writer.WriteHeader(http.StatusUnauthorized)
		_, _ = writer.Write([]byte(`{"error":{"code":"authentication_required","message":"x"}}`))
		return
	}
	switch request.URL.Path {
	case "/api/v1/version":
		_, _ = writer.Write([]byte(`{"api":{"name":"daeuniverse/native","major":1,"status":"draft"},"engine":{"name":"kdae","version":"unstable-20261218.r1635.dd083f"}}`))
	case "/api/v1/runtime":
		if f.runtime == "" {
			http.NotFound(writer, request)
			return
		}
		_, _ = writer.Write([]byte(f.runtime))
	case "/api/v1/connections":
		_, _ = writer.Write([]byte(f.connections))
	case "/api/v1/nodes":
		_, _ = writer.Write([]byte(f.nodes))
	case "/api/v1/runtime/settings":
		if f.settings == "" {
			http.NotFound(writer, request)
			return
		}
		_, _ = writer.Write([]byte(f.settings))
	case "/api/v1/flows":
		f.flowLimits = append(f.flowLimits, request.URL.Query().Get("limit"))
		limit, _ := strconv.Atoi(request.URL.Query().Get("limit"))
		start, _ := strconv.Atoi(request.URL.Query().Get("cursor"))
		if start > 0 && f.gone > 0 {
			f.gone--
			writer.WriteHeader(http.StatusGone)
			_, _ = writer.Write([]byte(`{"error":{"code":"snapshot_expired"}}`))
			return
		}
		end := min(start+limit, len(f.flows))
		next := "null"
		if end < len(f.flows) {
			next = strconv.Quote(strconv.Itoa(end))
		}
		_, _ = fmt.Fprintf(writer, `{"flows":[%s],"next_cursor":%s}`, strings.Join(f.flows[start:end], ","), next)
	default:
		http.NotFound(writer, request)
	}
}

func flow(id, network, dst, domain string, ended time.Time) string {
	quotedDomain := "null"
	if domain != "" {
		quotedDomain = strconv.Quote(domain)
	}
	return fmt.Sprintf(`{"id":%q,"instance_id":"instance-1","revision":4,"network":%q,"state":"closed","pname":"curl",
		"connection_id":"c_%s","outbound":"proxy","chain":["g_1","n_1"],"chain_source":"evaluation","rule_id":null,
		"started_at":%q,"ended_at":%q,"trace_status":"disabled",
		"input":{"src":"192.0.2.10:60616","dst":%q,"domain":%s,"pid":3194,"src_mac":null,"domain_rule_ids":[]}}`,
		id, network, id, ended.Add(-time.Second).Format(time.RFC3339), ended.Format(time.RFC3339), dst, quotedDomain)
}

func start(t *testing.T, handler http.Handler) daeconfig.APISettings {
	t.Helper()
	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)
	return daeconfig.APISettings{Enabled: true, Listen: strings.TrimPrefix(server.URL, "http://"), Secret: secret}
}

const emptyConnections = `{"truncated":false,"tcp":[],"udp":[]}`

func none(string) bool { return false }

func TestRuntime(t *testing.T) {
	settings := start(t, &fakeDae{runtime: `{"lifecycle":{"state":"suspended"},"traffic":{"counter_since":"a",
		"bytes":{"upload":"18446744073709551615","download":"456"},
		"rates":{"upload_bytes_per_second":"7","download_bytes_per_second":"8"}}}`})
	runtime, err := New().Runtime(context.Background(), settings)
	if err != nil || runtime.State != "suspended" || runtime.Traffic == nil ||
		*runtime.Traffic != (Traffic{Since: "a", Total: Bytes{math.MaxUint64, 456}, Rate: Bytes{7, 8}}) {
		t.Fatalf("runtime = %+v %+v，err=%v", runtime, runtime.Traffic, err)
	}
	// 没有流量计数时留空，不能当成零流量。
	for _, body := range []string{`{"lifecycle":{"state":"running"}}`, `{"lifecycle":{"state":"running"},"traffic":{"counter_since":null,"bytes":{"upload":null,"download":null},"rates":null}}`} {
		runtime, err := New().Runtime(context.Background(), start(t, &fakeDae{runtime: body}))
		if err != nil || runtime.State != "running" || runtime.Traffic != nil {
			t.Fatalf("%s: runtime = %+v，err=%v", body, runtime, err)
		}
	}
	// 端点不可用时返回错误，由调用方退回面板记录，不能当成已暂停。
	if _, err := New().Runtime(context.Background(), start(t, &fakeDae{})); err == nil {
		t.Fatal("缺少运行状态端点时应报错")
	}
}

// 总数取 kdae 报告的 total_tcp + total_udp；截断标记沿用 kdae 的 truncated 定义。
func TestCollectReportsActiveTotals(t *testing.T) {
	now := time.Now().UTC().Truncate(time.Second)
	dae := &fakeDae{
		connections: fmt.Sprintf(`{"truncated":true,"total_tcp":1001,"total_udp":25,
			"tcp":[{"id":"c_f_a","flow_id":"f_a","state":"active","src":"192.0.2.10:58878","dst":"203.0.113.1:443",
				"outbound":"proxy","chain":["g_1","n_1"],"started_at":%q}],
			"udp":[]}`, now.Format(time.RFC3339)),
		nodes: `{"nodes":[]}`,
	}
	batch, err := New().Collect(context.Background(), start(t, dae), none)
	if err != nil {
		t.Fatal(err)
	}
	if batch.ActiveTotal != 1026 || !batch.ActiveTruncated || len(batch.Active) != 1 {
		t.Fatalf("进行中连接总数或截断标记不对: %+v", batch)
	}
}

func TestCollectMapsActiveAndClosedConnections(t *testing.T) {
	now := time.Now().UTC().Truncate(time.Second)
	dae := &fakeDae{
		connections: fmt.Sprintf(`{"truncated":false,"total_tcp":1,"total_udp":1,
			"tcp":[{"id":"c_f_a","flow_id":"f_a","pname":"curl","state":"active","src":"192.0.2.10:58878","dst":"203.0.113.1:443",
				"domain":"github.com","outbound":"proxy","chain":["g_1","n_1"],"started_at":%q,"upload_bytes":"111","download_bytes":"0"}],
			"udp":[{"id":"c_f_b","flow_id":"f_b","pname":null,"state":"active","src":"[2001:db8::2]:5000","dst":"[2001:db8::1]:443",
				"domain":null,"outbound":"direct","chain":["g_9","n_unknown"],"started_at":%q,"upload_bytes":null,"download_bytes":null},
				{"id":"c_f_d","flow_id":"f_d","state":"active","src":"192.0.2.10:5001","dst":"invalid AddrPort","outbound":"direct","chain":[],"started_at":%q}]}`,
			now.Format(time.RFC3339), now.Format(time.RFC3339), now.Format(time.RFC3339)),
		flows: []string{flow("f_c", "tcp", "203.0.113.2:443", "www.example.com.", now)},
		nodes: `{"nodes":[{"id":"n_1","name":"测试节点 A","group_ids":["g_1"]}],"next_cursor":null}`,
	}
	settings := start(t, dae)
	client := New()
	if err := client.Ping(context.Background(), settings); err != nil {
		t.Fatal(err)
	}
	batch, err := client.Collect(context.Background(), settings, none)
	if err != nil {
		t.Fatal(err)
	}
	if batch.ActiveTruncated || len(batch.Active) != 3 || len(batch.Closed) != 1 {
		t.Fatalf("批次异常: %+v", batch)
	}
	byID := map[string]daeconn.Event{}
	for _, event := range append(batch.Active, batch.Closed...) {
		byID[event.ID] = event
	}
	tcp := byID["c_f_a"]
	if tcp.Network != "tcp" || tcp.Target != "203.0.113.1:443" || tcp.DstAddr != "203.0.113.1:443" || tcp.Sniffed != "github.com" ||
		tcp.Dialer != "测试节点 A" || tcp.Outbound != "proxy" || tcp.Pname != "curl" || tcp.State != daeconn.StateActive ||
		tcp.UploadBytes == nil || *tcp.UploadBytes != 111 || tcp.DownloadBytes == nil || *tcp.DownloadBytes != 0 || !tcp.Timestamp.Equal(now) {
		t.Errorf("进行中的 TCP 连接映射不对: %+v", tcp)
	}
	// 没有域名时目标就是地址；没有计数的 UDP 流量要留空，不能变成 0。
	udp := byID["c_f_b"]
	if udp.Network != "udp" || udp.Target != "[2001:db8::1]:443" || udp.Dialer != "" || udp.UploadBytes != nil {
		t.Errorf("UDP 连接映射不对: %+v", udp)
	}
	closed := byID["c_f_c"]
	if closed.State != daeconn.StateClosed || closed.EndedAt == nil || !closed.EndedAt.Equal(now) ||
		closed.Target != "203.0.113.2:443" || closed.Sniffed != "www.example.com" || closed.Src != "192.0.2.10:60616" {
		t.Errorf("已结束的连接映射不对: %+v", closed)
	}
	// kdae 的多目标 UDP 会话 dst 是 invalid AddrPort，也必须保留下来。
	invalid := byID["c_f_d"]
	if invalid.State != daeconn.StateActive || invalid.Target != "" || invalid.DstAddr != "" || invalid.Src != "192.0.2.10:5001" {
		t.Errorf("无单一目标的 UDP 连接映射不对: %+v", invalid)
	}
}

func TestCloseConnectionMapsMissingAndErrors(t *testing.T) {
	for _, test := range []struct {
		name   string
		status int
		want   bool
	}{
		{name: "204", status: http.StatusNoContent},
		{name: "404 是已经断开", status: http.StatusNotFound},
		{name: "500 仍报错", status: http.StatusInternalServerError, want: true},
	} {
		t.Run(test.name, func(t *testing.T) {
			dae := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
				if request.Method != http.MethodDelete || request.URL.Path != "/api/v1/connections/c_f_a" {
					t.Errorf("请求 = %s %s", request.Method, request.URL.Path)
				}
				writer.WriteHeader(test.status)
			}))
			defer dae.Close()
			settings := daeconfig.APISettings{Listen: strings.TrimPrefix(dae.URL, "http://"), Secret: secret}
			err := New().CloseConnection(context.Background(), settings, "c_f_a")
			if (err != nil) != test.want {
				t.Fatalf("CloseConnection 错误 = %v, wantError=%v", err, test.want)
			}
		})
	}
}

func TestCollectStopsAtKnownFlows(t *testing.T) {
	now := time.Now().UTC()
	dae := &fakeDae{connections: emptyConnections, nodes: `{"nodes":[]}`}
	for index := 0; index < 450; index++ {
		dae.flows = append(dae.flows, flow("f_"+strconv.Itoa(index), "tcp", "203.0.113.2:443", "", now.Add(-time.Duration(index)*time.Second)))
	}
	settings := start(t, dae)
	client := New()
	batch, err := client.Collect(context.Background(), settings, func(id string) bool { return id == "c_f_230" })
	if err != nil || len(batch.Closed) != 230 || !batch.CoveredSince.IsZero() {
		t.Fatalf("应恰好读到上次为止: %d 条，起点 %v，err=%v", len(batch.Closed), batch.CoveredSince, err)
	}
}

// busyFlowRing 模拟历史环已满的 kdae：每次请求前又结束一条连接，最旧一条被挤掉，
// 带游标的翻页因此总是 410 snapshot_expired。
type busyFlowRing struct {
	flows  []string
	base   time.Time
	served int
}

func (ring *busyFlowRing) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	switch request.URL.Path {
	case "/api/v1/connections":
		_, _ = writer.Write([]byte(emptyConnections))
	case "/api/v1/nodes":
		_, _ = writer.Write([]byte(`{"nodes":[],"next_cursor":null}`))
	case "/api/v1/flows":
		if request.URL.Query().Get("cursor") != "" {
			writer.WriteHeader(http.StatusGone)
			_, _ = writer.Write([]byte(`{"error":{"code":"snapshot_expired"}}`))
			return
		}
		id := fmt.Sprintf("new_%d", ring.served)
		ended := ring.base.Add(time.Duration(ring.served) * time.Second)
		ring.served++
		ring.flows = append([]string{flow(id, "tcp", "203.0.113.2:443", "", ended)}, ring.flows...)
		if len(ring.flows) > 2048 {
			ring.flows = ring.flows[:2048]
		}
		limit, _ := strconv.Atoi(request.URL.Query().Get("limit"))
		end := min(limit, len(ring.flows))
		next := "null"
		if end < len(ring.flows) {
			next = `"next"`
		}
		_, _ = fmt.Fprintf(writer, `{"flows":[%s],"next_cursor":%s}`, strings.Join(ring.flows[:end], ","), next)
	default:
		http.NotFound(writer, request)
	}
}

func TestCollectMakesProgressWhenHistoryKeepsChanging(t *testing.T) {
	base := time.Now().UTC().Truncate(time.Second).Add(-10 * time.Second)
	ring := &busyFlowRing{base: base}
	for index := 0; index < 2048; index++ {
		ended := base.Add(-time.Duration(index/40) * time.Second)
		ring.flows = append(ring.flows, flow(fmt.Sprintf("old_%d", index), "tcp", "203.0.113.2:443", "", ended))
	}
	settings := start(t, ring)
	client := New()
	seen := map[string]bool{}
	for round := 0; round < 5; round++ {
		batch, err := client.Collect(context.Background(), settings, func(id string) bool { return seen[id] })
		if err != nil {
			t.Fatalf("第 %d 轮采集失败: %v", round+1, err)
		}
		if len(batch.Closed) == 0 {
			t.Fatalf("第 %d 轮没有拿到任何新结束的连接", round+1)
		}
		for _, event := range batch.Closed {
			if seen[event.ID] {
				t.Fatalf("第 %d 轮重复返回 %s", round+1, event.ID)
			}
			seen[event.ID] = true
		}
		if round == 0 {
			if batch.CoveredSince.IsZero() {
				t.Fatal("游标失效丢了部分历史，必须报告 CoveredSince")
			}
			oldest := batch.Closed[len(batch.Closed)-1]
			if oldest.EndedAt == nil || !batch.CoveredSince.Equal(*oldest.EndedAt) {
				t.Fatalf("CoveredSince = %v，期望最旧一条的结束时间 %v", batch.CoveredSince, oldest.EndedAt)
			}
		} else if !batch.CoveredSince.IsZero() {
			t.Fatalf("第 %d 轮已接上已知记录，不应报告缺口: %v", round+1, batch.CoveredSince)
		}
	}
}

func TestCollectNormalTrafficUsesOneShortPage(t *testing.T) {
	now := time.Now().UTC().Truncate(time.Second)
	dae := &fakeDae{connections: emptyConnections, nodes: `{"nodes":[]}`}
	for index := 0; index < 450; index++ {
		dae.flows = append(dae.flows, flow("f_"+strconv.Itoa(index), "tcp", "203.0.113.2:443", "", now.Add(-time.Duration(index)*time.Second)))
	}
	settings := start(t, dae)
	batch, err := New().Collect(context.Background(), settings, func(id string) bool { return id == "c_f_50" })
	if err != nil || len(batch.Closed) != 50 || !batch.CoveredSince.IsZero() {
		t.Fatalf("应恰好读到上次为止: %d 条，起点 %v，err=%v", len(batch.Closed), batch.CoveredSince, err)
	}
	requests := 0
	for _, path := range dae.requests {
		if path == "/api/v1/flows" {
			requests++
		}
	}
	if requests != 1 || len(dae.flowLimits) != 1 || dae.flowLimits[0] != "200" {
		t.Fatalf("正常流量下拉取已结束连接应只请求一次 200 条，实际请求 %d 次，limit=%v", requests, dae.flowLimits)
	}
}

func TestCollectKeepsPartialHistoryWhenCursorExpires(t *testing.T) {
	now := time.Now().UTC().Truncate(time.Second)
	dae := &fakeDae{connections: emptyConnections, nodes: `{"nodes":[]}`, gone: 1}
	for index := 0; index < 1500; index++ {
		dae.flows = append(dae.flows, flow("f_"+strconv.Itoa(index), "tcp", "203.0.113.2:443", "",
			now.Add(-time.Duration(index/2)*time.Second)))
	}
	settings := start(t, dae)
	batch, err := New().Collect(context.Background(), settings, none)
	if err != nil || len(batch.Closed) != 1000 || batch.CoveredSince.IsZero() {
		t.Fatalf("游标失效时应保留已取到的部分并报告缺口: %d 条，起点 %v，err=%v", len(batch.Closed), batch.CoveredSince, err)
	}
	oldest := batch.Closed[len(batch.Closed)-1]
	if oldest.EndedAt == nil || !batch.CoveredSince.Equal(*oldest.EndedAt) {
		t.Fatalf("CoveredSince = %v，期望最旧一条的结束时间 %v", batch.CoveredSince, oldest.EndedAt)
	}
	dae.gone = 100
	batch, err = New().Collect(context.Background(), settings, none)
	if err != nil || len(batch.Closed) == 0 || batch.CoveredSince.IsZero() {
		t.Fatalf("游标持续失效也不该让整轮失败: %d 条，起点 %v，err=%v", len(batch.Closed), batch.CoveredSince, err)
	}
}

func TestCoveredSinceFollowsRetentionAndCapacity(t *testing.T) {
	now := time.Now().UTC().Truncate(time.Second)
	cases := []struct {
		name, settings string
		ages           []time.Duration
		want           time.Duration
	}{
		{"读不到设置时按默认 15 分钟", "", []time.Duration{time.Minute}, 15 * time.Minute},
		{"用户调小了保留时间", `{"flows":{"max_flows":2048,"retention_seconds":60}}`, nil, time.Minute},
		{"历史已满，只能保证到最旧一条", `{"flows":{"max_flows":2,"retention_seconds":900}}`, []time.Duration{time.Second, 30 * time.Second}, 30 * time.Second},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			dae := &fakeDae{connections: emptyConnections, nodes: `{"nodes":[]}`, settings: test.settings}
			for index, age := range test.ages {
				dae.flows = append(dae.flows, flow("f_"+strconv.Itoa(index), "tcp", "203.0.113.2:443", "", now.Add(-age)))
			}
			client := New()
			client.now = func() time.Time { return now }
			batch, err := client.Collect(context.Background(), start(t, dae), none)
			if err != nil || !batch.CoveredSince.Equal(now.Add(-test.want)) {
				t.Fatalf("起点 = %v，期望 %v，err=%v", batch.CoveredSince, now.Add(-test.want), err)
			}
		})
	}
}

func TestNodeTableIsNotRefetchedEveryTime(t *testing.T) {
	now := time.Now().UTC()
	dae := &fakeDae{connections: emptyConnections, nodes: `{"nodes":[{"id":"n_other","name":"x"}]}`,
		flows: []string{flow("f_1", "tcp", "203.0.113.2:443", "", now)}}
	settings := start(t, dae)
	client := New()
	for round := 0; round < 3; round++ {
		if _, err := client.Collect(context.Background(), settings, none); err != nil {
			t.Fatal(err)
		}
	}
	fetched := 0
	for _, path := range dae.requests {
		if path == "/api/v1/nodes" {
			fetched++
		}
	}
	if fetched != 1 {
		t.Errorf("认不出的节点不该每轮都重取节点表，取了 %d 次", fetched)
	}
}

func TestWrongSecretAndRedirectsAreRejected(t *testing.T) {
	settings := start(t, &fakeDae{})
	settings.Secret = "wrong"
	if err := New().Ping(context.Background(), settings); !SecretRejected(err) {
		t.Errorf("应识别为密钥不对: %v", err)
	}
	// 跳转会把密钥带到别处，必须当成失败。
	leaked := false
	target := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) { leaked = true }))
	defer target.Close()
	redirecting := start(t, http.RedirectHandler(target.URL, http.StatusTemporaryRedirect))
	if err := New().Ping(context.Background(), redirecting); err == nil || leaked {
		t.Errorf("不应跟随跳转: err=%v leaked=%v", err, leaked)
	}
	if err := New().Ping(context.Background(), daeconfig.APISettings{Listen: "example.com:80"}); err == nil {
		t.Error("监听地址只接受 IP")
	}
}

func TestBaseURL(t *testing.T) {
	for listen, want := range map[string]string{
		"127.0.0.1:9527": "http://127.0.0.1:9527",
		"0.0.0.0:9527":   "http://127.0.0.1:9527",
		"[::]:9527":      "http://[::1]:9527",
		"192.0.2.1:80":   "http://192.0.2.1:80",
	} {
		if got, err := baseURL(listen); err != nil || got != want {
			t.Errorf("baseURL(%q) = %q, %v", listen, got, err)
		}
	}
}

func TestLocateFollowsIncludes(t *testing.T) {
	root := t.TempDir()
	entry := filepath.Join(root, "config.dae")
	write := func(name, content string) string {
		path := filepath.Join(root, name)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
		return path
	}
	write("config.d/global.dae", "global { log_level: info }\ninclude { config.dae }")
	apiPath := write("api.dae", "api { enabled: true secret: 's' }")
	content := "include {\n config.d/*.dae\n api.dae\n missing.dae\n}"
	if location := Locate(entry, content); location.Path != apiPath || !location.Settings.Enabled {
		t.Errorf("应找到 api.dae: %+v", location)
	}
	if location := Locate(entry, "api { enabled: false }\n"+content); location.Path != entry || location.Settings.Enabled {
		t.Errorf("入口声明优先: %+v", location)
	}
	if location := Locate(entry, "global { }"); location.Path != "" {
		t.Errorf("没有声明时应为空: %+v", location)
	}
}

func TestGlobalInterfacesFollowsIncludes(t *testing.T) {
	root := t.TempDir()
	entry := filepath.Join(root, "config.dae")
	write := func(name, content string) {
		path := filepath.Join(root, name)
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	entryContent := "include {\n config.d/*.dae\n}\nglobal { log_level: info }"
	write("config.d/global.dae", "global { lan_interface: br-lan }")
	if bound, known := GlobalInterfaces(entry, entryContent); !known || !bound {
		t.Fatalf("include 里的 lan_interface 应视为已绑定: bound=%v known=%v", bound, known)
	}
	write("config.d/global.dae", "global { lan_interface: '' }")
	if bound, known := GlobalInterfaces(entry, "include { config.d/*.dae }\nglobal { wan_interface: eth0 }"); !known || !bound {
		t.Fatalf("dae 对接口字段是追加语义，入口里的 wan_interface 不能被后声明的空值清掉: bound=%v known=%v", bound, known)
	}
	write("config.d/global.dae", "global { wan_interface: '' }\ninclude { sub.dae }")
	write("sub.dae", "global { lan_interface: '' }")
	if bound, known := GlobalInterfaces(entry, entryContent); !known || bound {
		t.Fatalf("所有文件都只声明空接口时应视为未绑定: bound=%v known=%v", bound, known)
	}
	write("config.d/global.dae", "include { sub.dae }\nglobal { lan_interface: br-lan }")
	write("sub.dae", "global { wan_interface: eth0 }")
	if bound, known := GlobalInterfaces(entry, entryContent); !known || !bound {
		t.Fatalf("嵌套 include 应生效: bound=%v known=%v", bound, known)
	}
	if _, known := GlobalInterfaces(entry, "include { [bad }\nglobal {}"); known {
		t.Fatal("include 无法解析时应返回未知，不能断定没绑网卡")
	}
}

func TestGlobalInterfacesReportsIncompleteIncludeLimit(t *testing.T) {
	root := t.TempDir()
	entry := filepath.Join(root, "config.dae")
	if err := os.MkdirAll(filepath.Join(root, "config.d"), 0o755); err != nil {
		t.Fatal(err)
	}
	for index := 0; index < includeFileLimit+1; index++ {
		path := filepath.Join(root, "config.d", fmt.Sprintf("f%02d.dae", index))
		if err := os.WriteFile(path, []byte("global {}"), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	if bound, known := GlobalInterfaces(entry, "include { config.d/*.dae }\nglobal {}"); bound || known {
		t.Fatalf("超过 include 数量上限应视为未读全: bound=%v known=%v", bound, known)
	}
}

func TestFakeFlowIsValidJSON(t *testing.T) {
	if !json.Valid([]byte(flow("f", "tcp", "203.0.113.1:1", "a.example", time.Now()))) {
		t.Fatal("测试数据本身不是合法 JSON")
	}
}
