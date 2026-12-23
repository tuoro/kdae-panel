package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
)

type fakeFeatureDae struct {
	mu            sync.Mutex
	traceBodies   []map[string]any
	logRecords    []string
	logLimits     []string
	queryBodies   []map[string]any
	flushBodies   []string
	cacheQueries  []string
	traceStatus   int
	queryStatus   int
	cacheStatus   int
	traceResponse string
	queryResponse string
}

func (fake *fakeFeatureDae) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	path := request.URL.Path
	switch {
	case request.Method == http.MethodPost && path == "/api/v1/routing/trace":
		body := map[string]any{}
		_ = json.NewDecoder(request.Body).Decode(&body)
		fake.mu.Lock()
		fake.traceBodies = append(fake.traceBodies, body)
		status, response := fake.traceStatus, fake.traceResponse
		fake.mu.Unlock()
		if status != 0 {
			writeFakeDaeError(writer, status, "resource_not_found")
			return
		}
		if response == "" {
			response = `{"evaluations":[],"dns":[]}`
		}
		writer.Header().Set("Content-Type", "application/json")
		_, _ = writer.Write([]byte(response))
	case request.Method == http.MethodGet && path == "/api/v1/dns/log":
		fake.mu.Lock()
		fake.logLimits = append(fake.logLimits, request.URL.Query().Get("limit"))
		records := fake.logRecords
		fake.mu.Unlock()
		limit, _ := strconv.Atoi(request.URL.Query().Get("limit"))
		end := min(limit, len(records))
		writer.Header().Set("Content-Type", "application/json")
		_, _ = fmt.Fprintf(writer, `{"total":%d,"records":[%s]}`, len(records), strings.Join(records[:end], ","))
	case request.Method == http.MethodPost && path == "/api/v1/dns/query":
		body := map[string]any{}
		_ = json.NewDecoder(request.Body).Decode(&body)
		fake.mu.Lock()
		fake.queryBodies = append(fake.queryBodies, body)
		status, response := fake.queryStatus, fake.queryResponse
		fake.mu.Unlock()
		if status != 0 {
			writeFakeDaeError(writer, status, "resource_not_found")
			return
		}
		if response == "" {
			response = `{"results":[]}`
		}
		writer.Header().Set("Content-Type", "application/json")
		_, _ = writer.Write([]byte(response))
	case request.Method == http.MethodGet && path == "/api/v1/dns/cache":
		fake.mu.Lock()
		fake.cacheQueries = append(fake.cacheQueries, request.URL.RawQuery)
		status := fake.cacheStatus
		fake.mu.Unlock()
		if status != 0 {
			writeFakeDaeError(writer, status, "resource_not_found")
			return
		}
		writer.Header().Set("Content-Type", "application/json")
		_, _ = writer.Write([]byte(`{"usage":{"entries":"342"}}`))
	case request.Method == http.MethodPost && path == "/api/v1/dns/cache/flush":
		body, _ := io.ReadAll(request.Body)
		fake.mu.Lock()
		fake.flushBodies = append(fake.flushBodies, string(body))
		fake.mu.Unlock()
		writer.Header().Set("Content-Type", "application/json")
		_, _ = writer.Write([]byte(`{"matched":4,"deleted":3}`))
	default:
		writeFakeDaeError(writer, http.StatusNotFound, "resource_not_found")
	}
}

func newFeatureRouter(t *testing.T, fake *fakeFeatureDae, enabled bool) http.Handler {
	t.Helper()
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)
	router := http.NewServeMux()
	registerDaeFeatureRoutes(router, daeapi.New(), &mutableConfiguration{content: nodeGroupsConfig(server.URL, enabled)})
	return router
}

func requestFeature(handler http.Handler, method, path, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	return recorder
}

func appDNSRecord(id, observed, name string) string {
	return fmt.Sprintf(`{"id":%q,"observed_at":%q,"src":"192.0.2.10:5353",
		"question":{"name":%q,"type":"A"},"status":"NOERROR","cached":false,"upstream":null,
		"elapsed_ms":10,"answers":[{"name":%q,"type":"A","ttl":30,"data":"192.0.2.1"}]}`, id, observed, name, name)
}

func TestDaeTraceRouteDefaultsAndClip(t *testing.T) {
	fake := &fakeFeatureDae{traceResponse: `{
		"evaluations":[{
			"dst_ip":"192.0.2.1","decision":"determinate","outbound":"media","missing_inputs":[],
			"rules":[
				{"rule_id":"traffic:0","expression":"domain(example.com) -> direct","result":"not_matched"},
				{"rule_id":"traffic:1","expression":"domain(geosite:netflix) -> media","result":"matched"},
				{"rule_id":"traffic:fallback","expression":"fallback: direct","result":"skipped"}
			]
		}],
		"dns":[{"qtype":"A","status":"NOERROR","upstream":null,"addresses":["192.0.2.1"]}]
	}`}
	handler := newFeatureRouter(t, fake, true)
	recorder := requestFeature(handler, http.MethodPost, "/api/v1/dae/trace",
		`{"network":"tcp","domain":"","address":"192.0.2.1","port":443,"client":"","clientPort":0,"process":""}`)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response daeapi.TraceResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if len(response.Results) != 1 || response.Results[0].Outbound != "media" || len(response.Results[0].Rules) != 2 ||
		response.Results[0].Rules[0].Index != 1 || response.Results[0].Rules[1].Index != -1 ||
		len(response.Lookups) != 1 || response.Lookups[0].Upstream != "" {
		t.Fatalf("响应不对: %+v", response)
	}
	fake.mu.Lock()
	defer fake.mu.Unlock()
	if len(fake.traceBodies) != 1 {
		t.Fatalf("trace 请求次数 = %d", len(fake.traceBodies))
	}
	body := fake.traceBodies[0]
	input, _ := body["input"].(map[string]any)
	if body["resolve"] != "none" || input["domain"] != "192.0.2.1" || input["dst_ip"] != "192.0.2.1" ||
		input["src_port"] != float64(50000) || input["dscp"] != float64(0) {
		t.Fatalf("传给 dae 的参数不对: %v", body)
	}
	if value, exists := input["pname"]; !exists || value != "" {
		t.Fatalf("pname 应显式传空字符串: %v", input)
	}
}

func TestDaeTraceInvalidRequests(t *testing.T) {
	for _, body := range []string{
		`{}`,
		`{"network":"icmp","domain":"example.com","port":443}`,
		`{"network":"tcp","domain":"","address":"","port":443}`,
		`{"network":"tcp","address":"not-an-ip","port":443}`,
		`{"network":"tcp","domain":"example.com","port":0}`,
		`{"network":"tcp","domain":"example.com","port":65536}`,
		`{"network":"tcp","domain":"example.com","port":443,"client":"not-an-ip"}`,
		`{"network":"tcp","domain":"example.com","port":443,"clientPort":65536}`,
		`{"network":"tcp","domain":"exa mple.com","port":443}`,
		`{"network":"tcp","domain":"example.com","port":443,"unknown":1}`,
		`not json`,
	} {
		fake := &fakeFeatureDae{}
		handler := newFeatureRouter(t, fake, true)
		recorder := requestFeature(handler, http.MethodPost, "/api/v1/dae/trace", body)
		if recorder.Code != http.StatusBadRequest || errorCode(t, recorder) != "invalid_request" {
			t.Fatalf("body=%s status=%d response=%s", body, recorder.Code, recorder.Body.String())
		}
		fake.mu.Lock()
		calls := len(fake.traceBodies)
		fake.mu.Unlock()
		if calls != 0 {
			t.Fatalf("参数不对不应请求 dae: %s", body)
		}
	}
}

func TestDaeDNSLogRoute(t *testing.T) {
	fake := &fakeFeatureDae{logRecords: []string{
		appDNSRecord("dl_3", "2026-12-23T23:15:56Z", "new.example.com."),
		appDNSRecord("dl_2", "2026-12-23T23:15:55Z", "middle.example.com."),
		appDNSRecord("dl_1", "2026-12-23T23:15:54Z", "old.example.com."),
	}}
	handler := newFeatureRouter(t, fake, true)
	recorder := requestFeature(handler, http.MethodGet, "/api/v1/dae/dns/log", "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response daeapi.DNSLogResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if !response.Reset || len(response.Records) != 3 || response.Records[0].Name != "new.example.com" || response.Records[0].Client != "192.0.2.10" {
		t.Fatalf("首次读取响应不对: %+v", response)
	}

	after := "2026-12-23T23:15:55Z:dl_2"
	recorder = requestFeature(handler, http.MethodGet, "/api/v1/dae/dns/log?after="+url.QueryEscape(after), "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	response = daeapi.DNSLogResponse{}
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if response.Reset || len(response.Records) != 1 || response.Records[0].ID != "2026-12-23T23:15:56Z:dl_3" {
		t.Fatalf("接上游标响应不对: %+v", response)
	}
	fake.mu.Lock()
	defer fake.mu.Unlock()
	if len(fake.logLimits) != 2 || fake.logLimits[0] != "1000" || fake.logLimits[1] != "200" {
		t.Fatalf("limit = %v", fake.logLimits)
	}
}

func TestDaeDNSQueryRoute(t *testing.T) {
	fake := &fakeFeatureDae{queryResponse: `{"results":[
		{"type":"A","status":"NOERROR","upstream":"udp://192.0.2.53:53","elapsed_ms":12.5,
		 "answers":[{"name":"example.com.","type":"A","ttl":60,"data":"192.0.2.1"}]}
	]}`}
	handler := newFeatureRouter(t, fake, true)
	recorder := requestFeature(handler, http.MethodPost, "/api/v1/dae/dns/query", `{"domain":"example.com","upstream":"googledns"}`)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response daeapi.DNSQueryResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if len(response.Results) != 1 || response.Results[0].ElapsedMS != 12.5 || len(response.Results[0].Answers) != 1 ||
		response.Results[0].Answers[0].Data != "192.0.2.1" {
		t.Fatalf("响应不对: %+v", response)
	}
	fake.mu.Lock()
	body := fake.queryBodies[0]
	fake.mu.Unlock()
	if body["domain"] != "example.com" {
		t.Fatalf("domain 不对: %v", body)
	}
	if body["cache_mode"] != "bypass" || body["upstream"] != "googledns" {
		t.Fatalf("请求体不对: %v", body)
	}
	if types, ok := body["type"].([]any); !ok || len(types) != 2 || types[0] != "A" || types[1] != "AAAA" {
		t.Fatalf("type 应为 A、AAAA: %v", body["type"])
	}

	for _, payload := range []string{`{"domain":""}`, `{"domain":"exa mple.com"}`, `{"upstream":"googledns"}`} {
		recorder = requestFeature(handler, http.MethodPost, "/api/v1/dae/dns/query", payload)
		if recorder.Code != http.StatusBadRequest || errorCode(t, recorder) != "invalid_request" {
			t.Fatalf("payload=%s status=%d body=%s", payload, recorder.Code, recorder.Body.String())
		}
	}
}

func TestDaeDNSCacheRoutes(t *testing.T) {
	fake := &fakeFeatureDae{}
	handler := newFeatureRouter(t, fake, true)
	recorder := requestFeature(handler, http.MethodGet, "/api/v1/dae/dns/cache", "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var cache daeapi.DNSCacheResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &cache); err != nil {
		t.Fatal(err)
	}
	if cache.Entries != 342 {
		t.Fatalf("entries = %d", cache.Entries)
	}
	recorder = requestFeature(handler, http.MethodDelete, "/api/v1/dae/dns/cache", "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var flushed daeapi.DNSCacheFlushResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &flushed); err != nil {
		t.Fatal(err)
	}
	if flushed.Deleted != 3 {
		t.Fatalf("deleted = %d", flushed.Deleted)
	}
	fake.mu.Lock()
	defer fake.mu.Unlock()
	if len(fake.cacheQueries) != 1 || fake.cacheQueries[0] != "limit=1" {
		t.Fatalf("缓存查询参数不对: %v", fake.cacheQueries)
	}
	if len(fake.flushBodies) != 1 || strings.TrimSpace(fake.flushBodies[0]) != "{}" {
		t.Fatalf("清空缓存请求体不对: %v", fake.flushBodies)
	}
}

func TestDaeFeatureErrors(t *testing.T) {
	for _, test := range []struct {
		name    string
		status  int
		path    string
		method  string
		body    string
		want    int
		code    string
		message string
	}{
		{"接口不存在", http.StatusNotFound, "/api/v1/dae/trace", http.MethodPost, `{"network":"tcp","domain":"example.com","port":443}`, http.StatusBadGateway, "dae_api_unsupported", "当前 dae 不支持这个功能，请升级"},
		{"太频繁", http.StatusTooManyRequests, "/api/v1/dae/dns/query", http.MethodPost, `{"domain":"example.com"}`, http.StatusTooManyRequests, "rate_limited", "测试太频繁，请稍后再试"},
		{"上游超时", http.StatusServiceUnavailable, "/api/v1/dae/trace", http.MethodPost, `{"network":"tcp","domain":"example.com","port":443}`, http.StatusGatewayTimeout, "dae_api_timeout", "dae 没有在规定时间内完成，可能是 DNS 上游没有回应"},
		{"上游没重载", http.StatusUnprocessableEntity, "/api/v1/dae/dns/query", http.MethodPost, `{"domain":"example.com","upstream":"googledns"}`, http.StatusUnprocessableEntity, "upstream_not_loaded", "dae 还没有用上这个上游，重载后再试"},
		{"其他错误", http.StatusInternalServerError, "/api/v1/dae/trace", http.MethodPost, `{"network":"tcp","domain":"example.com","port":443}`, http.StatusBadGateway, "dae_api_error", "dae API 返回错误，请稍后重试"},
	} {
		t.Run(test.name, func(t *testing.T) {
			fake := &fakeFeatureDae{}
			if strings.Contains(test.path, "/trace") {
				fake.traceStatus = test.status
			} else {
				fake.queryStatus = test.status
			}
			handler := newFeatureRouter(t, fake, true)
			recorder := requestFeature(handler, test.method, test.path, test.body)
			if recorder.Code != test.want || errorCode(t, recorder) != test.code || errorMessage(t, recorder) != test.message {
				t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
			}
		})
	}
}

func TestDaeFeatureErrorsDeadlineAndDisabled(t *testing.T) {
	mapped := mapDaeError(fmt.Errorf("%w: %w", daeapi.ErrUnreachable, context.DeadlineExceeded))
	failure, ok := mapped.(*apiError)
	if !ok || failure.status != http.StatusServiceUnavailable || failure.code != "dae_api_unreachable" ||
		failure.message != "连不上 dae API；请确认 dae 正在运行，且 api.listen 可从面板访问" {
		t.Fatalf("普通接口 5 秒超时应保持 dae_api_unreachable: %#v", mapped)
	}
	resolveFailure, ok := mapDaeError(daeapi.ErrResolveTimeout).(*apiError)
	if !ok || resolveFailure.status != http.StatusGatewayTimeout || resolveFailure.code != "dae_api_timeout" ||
		resolveFailure.message != "dae 没有在规定时间内完成，可能是 DNS 上游没有回应" {
		t.Fatalf("resolve 超时映射不对: %#v", resolveFailure)
	}
	if !errors.Is(mapDaeError(fmt.Errorf("%w: %w", daeapi.ErrUnreachable, context.Canceled)), context.Canceled) {
		t.Fatalf("取消应保持 context.Canceled")
	}

	fake := &fakeFeatureDae{}
	handler := newFeatureRouter(t, fake, false)
	for _, route := range []struct{ method, path, body string }{
		{http.MethodPost, "/api/v1/dae/trace", `{"network":"tcp","domain":"example.com","port":443}`},
		{http.MethodGet, "/api/v1/dae/dns/log", ""},
		{http.MethodPost, "/api/v1/dae/dns/query", `{"domain":"example.com"}`},
		{http.MethodGet, "/api/v1/dae/dns/cache", ""},
		{http.MethodDelete, "/api/v1/dae/dns/cache", ""},
	} {
		recorder := requestFeature(handler, route.method, route.path, route.body)
		if recorder.Code != http.StatusConflict || errorCode(t, recorder) != "dae_api_disabled" {
			t.Fatalf("%s %s status=%d body=%s", route.method, route.path, recorder.Code, recorder.Body.String())
		}
	}
}

func TestNodeGroupsKeepOld503Error(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	fake.groupsStatus = http.StatusServiceUnavailable
	handler, _ := newNodeGroupsRouter(t, fake, true)
	recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_error" || errorMessage(t, recorder) != "dae API 返回错误，请稍后重试" {
		t.Fatalf("分组 503 应保持 dae_api_error: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}

func TestNodeGroupsKeepOldTimeoutError(t *testing.T) {
	slow := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		time.Sleep(5200 * time.Millisecond)
		writeFakeDaeError(writer, http.StatusOK, "resource_not_found")
	}))
	defer slow.Close()
	router := http.NewServeMux()
	registerNodeGroupRoutes(router, daeapi.New(), &mutableConfiguration{content: nodeGroupsConfig(slow.URL, true)})
	recorder := requestNodeGroups(router, http.MethodGet, "/api/v1/dae/groups", "")
	if recorder.Code != http.StatusServiceUnavailable || errorCode(t, recorder) != "dae_api_unreachable" || errorMessage(t, recorder) != "连不上 dae API；请确认 dae 正在运行，且 api.listen 可从面板访问" {
		t.Fatalf("分组 5 秒超时应保持 dae_api_unreachable: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}
