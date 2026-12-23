package daeapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

type traceServer struct {
	mu      sync.Mutex
	body    map[string]any
	path    string
	method  string
	query   string
	respond string
	status  int
}

func (s *traceServer) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	body := map[string]any{}
	_ = json.NewDecoder(request.Body).Decode(&body)
	s.mu.Lock()
	s.method, s.path, s.query, s.body = request.Method, request.URL.Path, request.URL.RawQuery, body
	respond, status := s.respond, s.status
	s.mu.Unlock()
	if status != 0 {
		writer.WriteHeader(status)
		_, _ = writer.Write([]byte(`{"error":{"code":"resource_not_found"}}`))
		return
	}
	writer.Header().Set("Content-Type", "application/json")
	_, _ = writer.Write([]byte(respond))
}

func TestTraceDefaultsAndPayload(t *testing.T) {
	server := &traceServer{respond: `{"evaluations":[],"dns":[]}`}
	settings := start(t, server)

	_, err := New().Trace(context.Background(), settings, TraceRequest{
		Network: "tcp", Address: "192.0.2.1", Port: 443,
	})
	if err != nil {
		t.Fatal(err)
	}
	server.mu.Lock()
	if server.method != http.MethodPost || server.path != "/api/v1/routing/trace" || server.query != "" {
		t.Fatalf("请求 = %s %s?%s", server.method, server.path, server.query)
	}
	body := server.body
	server.mu.Unlock()

	if body["resolve"] != "none" {
		t.Fatalf("有地址时应 resolve=none: %v", body["resolve"])
	}
	input, ok := body["input"].(map[string]any)
	if !ok {
		t.Fatalf("缺少 input: %v", body)
	}
	if input["network"] != "tcp" || input["domain"] != "192.0.2.1" || input["dst_ip"] != "192.0.2.1" ||
		input["dst_port"] != float64(443) || input["src_port"] != float64(50000) || input["dscp"] != float64(0) {
		t.Fatalf("input 不对: %v", input)
	}
	if value, exists := input["pname"]; !exists || value != "" {
		t.Fatalf("pname 必须显式传空字符串: exists=%v value=%v", exists, value)
	}
	if _, exists := input["src_ip"]; exists {
		t.Fatalf("没有客户端时不应传 src_ip: %v", input)
	}

	_, err = New().Trace(context.Background(), settings, TraceRequest{
		Network: "udp", Domain: "example.com", Port: 53,
		Client: "192.0.2.10", ClientPort: 5353, Process: "curl",
	})
	if err != nil {
		t.Fatal(err)
	}
	server.mu.Lock()
	body = server.body
	server.mu.Unlock()
	if body["resolve"] != "live" {
		t.Fatalf("没有地址时应 resolve=live: %v", body["resolve"])
	}
	input, _ = body["input"].(map[string]any)
	if input["network"] != "udp" || input["domain"] != "example.com" || input["dst_port"] != float64(53) ||
		input["src_ip"] != "192.0.2.10" || input["src_port"] != float64(5353) || input["pname"] != "curl" || input["dscp"] != float64(0) {
		t.Fatalf("input 不对: %v", input)
	}
	if _, exists := input["dst_ip"]; exists {
		t.Fatalf("live 时不应传 dst_ip: %v", input)
	}
}

func TestTraceClipsRulesAndMapsResponse(t *testing.T) {
	response := `{
		"evaluations": [
			{
				"dst_ip": "192.0.2.1",
				"decision": "determinate",
				"outbound": "media",
				"missing_inputs": ["src_ip"],
				"rules": [
					{"rule_id":"traffic:0","expression":"domain(example.com) -> direct","result":"not_matched"},
					{"rule_id":"traffic:1","expression":"domain(\n  geosite:netflix\n) -> must_rules","result":"matched"},
					{"rule_id":"traffic:2","expression":"domain(example.com) -> media","result":"indeterminate"},
					{"rule_id":"traffic:3","expression":"dport(443) -> proxy","result":"skipped"},
					{"rule_id":"traffic:4","expression":"domain(geosite:netflix) -> media","result":"matched"},
					{"rule_id":"traffic:fallback","expression":"fallback: direct","result":"skipped"}
				]
			},
			{
				"dst_ip": "2001:db8::1",
				"decision": "indeterminate",
				"outbound": null,
				"missing_inputs": null,
				"rules": [
					{"rule_id":"traffic:0","expression":"mac(00:00:00:00:00:00) -> direct","result":"indeterminate"},
					{"rule_id":"traffic:fallback","expression":"fallback: direct","result":"matched"}
				]
			}
		],
		"dns": [
			{"qtype":"A","status":"NOERROR","upstream":"udp://192.0.2.53:53","addresses":["192.0.2.1"]},
			{"qtype":"AAAA","status":"NXDOMAIN","upstream":null,"addresses":null}
		]
	}`
	server := &traceServer{respond: response}
	settings := start(t, server)
	result, err := New().Trace(context.Background(), settings, TraceRequest{
		Network: "tcp", Domain: "example.com", Port: 443, Process: "",
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(result.Results) != 2 {
		t.Fatalf("results 数量 = %d", len(result.Results))
	}
	first := result.Results[0]
	if first.Address != "192.0.2.1" || first.Outbound != "media" || !reflect.DeepEqual(first.Missing, []string{"src_ip"}) {
		t.Fatalf("第一个结果不对: %+v", first)
	}
	wantRules := []TraceRule{
		{Index: 1, Text: "domain(\n  geosite:netflix\n) -> must_rules", Matched: true},
		{Index: 2, Text: "domain(example.com) -> media", Matched: false},
		{Index: 4, Text: "domain(geosite:netflix) -> media", Matched: true},
		{Index: -1, Text: "fallback: direct", Matched: false},
	}
	if !reflect.DeepEqual(first.Rules, wantRules) {
		t.Fatalf("rules 裁剪不对:\n got %+v\nwant %+v", first.Rules, wantRules)
	}
	second := result.Results[1]
	if second.Outbound != "" || len(second.Missing) != 0 || second.Missing == nil {
		t.Fatalf("第二个结果不对: %+v", second)
	}
	if len(second.Rules) != 2 || second.Rules[0].Index != 0 || second.Rules[0].Matched || second.Rules[1].Index != -1 || !second.Rules[1].Matched {
		t.Fatalf("第二个结果的 rules 不对: %+v", second.Rules)
	}
	if len(result.Lookups) != 2 {
		t.Fatalf("lookups 数量 = %d", len(result.Lookups))
	}
	if !reflect.DeepEqual(result.Lookups[0], TraceLookup{Type: "A", Status: "NOERROR", Upstream: "udp://192.0.2.53:53", Addresses: []string{"192.0.2.1"}}) {
		t.Fatalf("lookup 0 不对: %+v", result.Lookups[0])
	}
	if result.Lookups[1].Upstream != "" || result.Lookups[1].Addresses == nil || len(result.Lookups[1].Addresses) != 0 {
		t.Fatalf("lookup 1 不对: %+v", result.Lookups[1])
	}
}

func TestTraceTimeoutLongerThanFiveSeconds(t *testing.T) {
	if timeoutFor("/api/v1/routing/trace") <= 12*time.Second || timeoutFor("/api/v1/dns/query") <= 5*time.Second {
		t.Fatal("trace 和 dns/query 的超时不够长")
	}
	if timeoutFor("/api/v1/connections") != 5*time.Second {
		t.Fatalf("其他接口应保持 5 秒: %v", timeoutFor("/api/v1/connections"))
	}

	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		time.Sleep(5200 * time.Millisecond)
		switch request.URL.Path {
		case "/api/v1/routing/trace":
			_, _ = writer.Write([]byte(`{"evaluations":[],"dns":[]}`))
		case "/api/v1/dns/query":
			_, _ = writer.Write([]byte(`{"results":[]}`))
		default:
			http.NotFound(writer, request)
		}
	}))
	defer server.Close()
	settings := daeconfig.APISettings{Listen: strings.TrimPrefix(server.URL, "http://"), Secret: secret}

	var wg sync.WaitGroup
	errors := make(chan error, 2)
	wg.Add(2)
	go func() {
		defer wg.Done()
		_, err := New().Trace(context.Background(), settings, TraceRequest{Network: "tcp", Domain: "example.com", Port: 443})
		errors <- err
	}()
	go func() {
		defer wg.Done()
		_, err := New().DNSQuery(context.Background(), settings, "example.com", "")
		errors <- err
	}()
	wg.Wait()
	close(errors)
	for err := range errors {
		if err != nil {
			t.Fatalf("超过 5 秒的请求不应被截断: %v", err)
		}
	}
}
