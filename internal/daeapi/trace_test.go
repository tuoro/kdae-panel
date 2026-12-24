package daeapi

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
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
				"missing_inputs": [],
				"rules": [
					{"rule_id":"traffic:0","expression":"mac(00:00:00:00:00:00) -> direct","result":"indeterminate"},
					{"rule_id":"traffic:fallback","expression":"fallback: direct","result":"matched"}
				]
			}
		],
		"dns": [
			{"qtype":"A","status":"NOERROR","upstream":"udp://192.0.2.53:53","addresses":["192.0.2.1"]},
			{"qtype":"AAAA","status":"NXDOMAIN","upstream":null,"addresses":[]}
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
	if traceTimeout <= 12*time.Second || dnsQueryTimeout <= 5*time.Second || requestTimeout != 5*time.Second {
		t.Fatal("超时设置不对")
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

func TestTraceLiveRefusedFallsBackToFirstAAndAAAA(t *testing.T) {
	for _, refusal := range []struct {
		status int
		code   string
	}{
		{http.StatusRequestEntityTooLarge, "too_many_addresses"},
		{http.StatusUnprocessableEntity, "unsupported_value"}, // 官方 dae v2.1.3
	} {
		t.Run(refusal.code, func(t *testing.T) {
			var mu sync.Mutex
			var traceBodies, queryBodies []map[string]any
			handler := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
				body := map[string]any{}
				_ = json.NewDecoder(request.Body).Decode(&body)
				switch request.URL.Path {
				case "/api/v1/routing/trace":
					mu.Lock()
					traceBodies = append(traceBodies, body)
					mu.Unlock()
					if body["resolve"] == "live" {
						writer.WriteHeader(refusal.status)
						_, _ = fmt.Fprintf(writer, `{"error":{"code":%q}}`, refusal.code)
						return
					}
					input, _ := body["input"].(map[string]any)
					dst, _ := input["dst_ip"].(string)
					writer.Header().Set("Content-Type", "application/json")
					_, _ = fmt.Fprintf(writer, `{"evaluations":[{"dst_ip":%q,"outbound":"media","missing_inputs":[],
				"rules":[{"rule_id":"traffic:0","expression":"domain(example.com) -> media","result":"matched"},
				{"rule_id":"traffic:fallback","expression":"fallback: direct","result":"skipped"}]}],"dns":[]}`, dst)
				case "/api/v1/dns/query":
					mu.Lock()
					queryBodies = append(queryBodies, body)
					mu.Unlock()
					writer.Header().Set("Content-Type", "application/json")
					_, _ = writer.Write([]byte(`{"results":[
				{"type":"A","status":"NOERROR","upstream":"udp://192.0.2.53:53","elapsed_ms":1,"answers":[
					{"name":"example.com.","type":"CNAME","ttl":60,"data":"alias.example.com"},
					{"name":"alias.example.com.","type":"A","ttl":60,"data":"192.0.2.1"},
					{"name":"alias.example.com.","type":"A","ttl":60,"data":"192.0.2.2"}
				]},
				{"type":"AAAA","status":"NOERROR","upstream":"udp://192.0.2.53:53","elapsed_ms":2,"answers":[
					{"name":"example.com.","type":"AAAA","ttl":60,"data":"2001:db8::1"},
					{"name":"example.com.","type":"AAAA","ttl":60,"data":"2001:db8::2"}
				]}
			]}`))
				default:
					http.NotFound(writer, request)
				}
			})
			settings := start(t, handler)
			response, err := New().Trace(context.Background(), settings, TraceRequest{
				Network: "tcp", Domain: "example.com", Port: 443, Client: "192.0.2.10", ClientPort: 1234,
			})
			if err != nil {
				t.Fatal(err)
			}
			if len(response.Results) != 2 || response.Results[0].Address != "192.0.2.1" || response.Results[1].Address != "2001:db8::1" {
				t.Fatalf("只应测第一个 A 和第一个 AAAA: %+v", response.Results)
			}
			if len(response.Lookups) != 2 ||
				!reflect.DeepEqual(response.Lookups[0], TraceLookup{Type: "A", Status: "NOERROR", Upstream: "udp://192.0.2.53:53", Addresses: []string{"192.0.2.1", "192.0.2.2"}}) ||
				!reflect.DeepEqual(response.Lookups[1], TraceLookup{Type: "AAAA", Status: "NOERROR", Upstream: "udp://192.0.2.53:53", Addresses: []string{"2001:db8::1", "2001:db8::2"}}) {
				t.Fatalf("lookups 应保留全部地址: %+v", response.Lookups)
			}

			mu.Lock()
			defer mu.Unlock()
			if len(queryBodies) != 1 {
				t.Fatalf("应调用一次 DNSQuery: %d", len(queryBodies))
			}
			if queryBodies[0]["domain"] != "example.com" || queryBodies[0]["cache_mode"] != "bypass" ||
				!reflect.DeepEqual(queryBodies[0]["type"], []any{"A", "AAAA"}) {
				t.Fatalf("DNSQuery 请求不对: %v", queryBodies[0])
			}
			if _, exists := queryBodies[0]["upstream"]; exists {
				t.Fatalf("DNSQuery 不应指定上游: %v", queryBodies[0])
			}
			if len(traceBodies) != 3 {
				t.Fatalf("应有一次 live 和两次 none: %d", len(traceBodies))
			}
			if traceBodies[0]["resolve"] != "live" {
				t.Fatalf("第一次应 live: %v", traceBodies[0])
			}
			for index, want := range []string{"192.0.2.1", "2001:db8::1"} {
				body := traceBodies[index+1]
				input, _ := body["input"].(map[string]any)
				if body["resolve"] != "none" || input["dst_ip"] != want || input["domain"] != "example.com" ||
					input["network"] != "tcp" || input["dst_port"] != float64(443) || input["src_ip"] != "192.0.2.10" ||
					input["src_port"] != float64(1234) {
					t.Fatalf("第 %d 次 none 请求不对: %v", index+2, body)
				}
				if value, exists := input["pname"]; !exists || value != "" {
					t.Fatalf("pname 应保留空字符串: %v", input)
				}
			}
		})
	}
}

func TestTraceNone413DoesNotRetry(t *testing.T) {
	server := &traceServer{status: http.StatusRequestEntityTooLarge}
	settings := start(t, server)
	_, err := New().Trace(context.Background(), settings, TraceRequest{Network: "tcp", Address: "192.0.2.1", Port: 443})
	if status, _ := StatusOf(err); status != http.StatusRequestEntityTooLarge {
		t.Fatalf("none 收到 413 不应重试: %v", err)
	}
}

func TestResolveTimeoutAndCancel(t *testing.T) {
	slow := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		time.Sleep(200 * time.Millisecond)
		_, _ = writer.Write([]byte(`{}`))
	})
	settings := start(t, slow)
	var target struct{}
	if err := New().resolve(context.Background(), settings, 20*time.Millisecond, "/api/v1/routing/trace", struct{}{}, &target); !errors.Is(err, ErrResolveTimeout) {
		t.Fatalf("等满应返回 ErrResolveTimeout: %v", err)
	}

	unavailable := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		writer.WriteHeader(http.StatusServiceUnavailable)
		_, _ = writer.Write([]byte(`{"error":{"code":"dns_timeout"}}`))
	})
	settings = start(t, unavailable)
	if err := New().resolve(context.Background(), settings, time.Second, "/api/v1/dns/query", struct{}{}, &target); !errors.Is(err, ErrResolveTimeout) {
		t.Fatalf("503 应返回 ErrResolveTimeout: %v", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if err := New().resolve(ctx, settings, time.Second, "/api/v1/dns/query", struct{}{}, &target); !errors.Is(err, context.Canceled) || errors.Is(err, ErrResolveTimeout) {
		t.Fatalf("用户取消应保持 context.Canceled: %v", err)
	}
}

func TestResolveEndpoints503ReturnResolveTimeout(t *testing.T) {
	server := &traceServer{status: http.StatusServiceUnavailable}
	settings := start(t, server)
	client := New()
	if _, err := client.Trace(context.Background(), settings, TraceRequest{Network: "tcp", Domain: "example.com", Port: 443}); !errors.Is(err, ErrResolveTimeout) {
		t.Fatalf("trace 503 应返回 ErrResolveTimeout: %v", err)
	}
	if _, err := client.DNSQuery(context.Background(), settings, "example.com", ""); !errors.Is(err, ErrResolveTimeout) {
		t.Fatalf("dns/query 503 应返回 ErrResolveTimeout: %v", err)
	}
}
