package app

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
)

type fakeTrafficDae struct {
	mu              sync.Mutex
	secret          string
	runtimeStatus   int
	runtimeBody     string
	outboundsStatus int
	outboundsBody   string
	runtimeHits     int
	outboundsHits   int
}

func newFakeTrafficDae() *fakeTrafficDae {
	return &fakeTrafficDae{secret: nodeGroupsSecret, runtimeStatus: http.StatusOK, outboundsStatus: http.StatusOK}
}

func (fake *fakeTrafficDae) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	if request.Header.Get("Authorization") != "Bearer "+fake.secret {
		writeTrafficDaeError(writer, http.StatusUnauthorized, "authentication_required")
		return
	}
	fake.mu.Lock()
	defer fake.mu.Unlock()
	switch request.URL.Path {
	case "/api/v1/runtime":
		fake.runtimeHits++
		if fake.runtimeStatus != http.StatusOK {
			writeTrafficDaeError(writer, fake.runtimeStatus, "internal")
			return
		}
		_, _ = writer.Write([]byte(fake.runtimeBody))
	case "/api/v1/runtime/outbounds":
		fake.outboundsHits++
		if fake.outboundsStatus != http.StatusOK {
			writeTrafficDaeError(writer, fake.outboundsStatus, "internal")
			return
		}
		_, _ = writer.Write([]byte(fake.outboundsBody))
	default:
		writeTrafficDaeError(writer, http.StatusNotFound, "resource_not_found")
	}
}

func writeTrafficDaeError(writer http.ResponseWriter, status int, code string) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(status)
	_ = json.NewEncoder(writer).Encode(map[string]any{"error": map[string]string{"code": code, "message": "secret " + nodeGroupsSecret}})
}

func trafficTestRouter(t *testing.T, fake *fakeTrafficDae, enabled bool, recorder *trafficRecorder) http.Handler {
	t.Helper()
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)
	router := http.NewServeMux()
	registerTrafficRoutes(router, daeapi.New(), recorder, nil, &mutableConfiguration{content: nodeGroupsConfig(server.URL, enabled)})
	return router
}

func requestTraffic(handler http.Handler) *httptest.ResponseRecorder {
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/dae/traffic", nil))
	return recorder
}

func decodeTrafficError(t *testing.T, recorder *httptest.ResponseRecorder) (string, string) {
	t.Helper()
	var body struct {
		Error struct {
			Code    string `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
		t.Fatalf("解析错误响应: %v body=%s", err, recorder.Body.String())
	}
	return body.Error.Code, body.Error.Message
}

func TestTrafficHandlerFieldsAndOutboundOrder(t *testing.T) {
	fake := newFakeTrafficDae()
	fake.runtimeBody = `{
		"lifecycle":{"state":"running"},
		"traffic":{
			"counter_since":"2026-12-22T00:00:00Z",
			"bytes":{"upload":"1000","download":"2000"},
			"rates":{"upload_bytes_per_second":"11","download_bytes_per_second":"22"}
		}
	}`
	fake.outboundsBody = `{
		"counter_since":"2026-12-22T00:00:00Z",
		"outbounds":[
			{"name":"tiny","active_connections":0,"total_connections":"0","upload_bytes":"0","download_bytes":"0"},
			{"name":"direct","active_connections":1,"total_connections":"3","upload_bytes":"4","download_bytes":"5"},
			{"name":"proxy","active_connections":2,"total_connections":"30","upload_bytes":"400","download_bytes":"600"}
		]
	}`
	recorder := newTrafficRecorder()
	now := time.Now()
	recorder.observe(now.Add(-10*time.Second), runtimeSample("since-a", 100, 200))
	recorder.observe(now, runtimeSample("since-a", 300, 500))
	router := trafficTestRouter(t, fake, true, recorder)
	httpResponse := requestTraffic(router)
	if httpResponse.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", httpResponse.Code, httpResponse.Body.String())
	}
	var response struct {
		BucketSeconds int                `json:"bucketSeconds"`
		Buckets       []trafficBucket    `json:"buckets"`
		Rate          map[string]*uint64 `json:"rate"`
		Since         *string            `json:"since"`
		Outbounds     []daeapi.Outbound  `json:"outbounds"`
	}
	if err := json.Unmarshal(httpResponse.Body.Bytes(), &response); err != nil {
		t.Fatalf("解析响应: %v body=%s", err, httpResponse.Body.String())
	}
	if response.BucketSeconds != 150 || len(response.Buckets) != 24 {
		t.Fatalf("bucket shape = %d / %d", response.BucketSeconds, len(response.Buckets))
	}
	for index, bucket := range response.Buckets {
		if index > 0 && bucket.At-response.Buckets[index-1].At != 150 {
			t.Fatalf("buckets not aligned: %+v", response.Buckets)
		}
	}
	if response.Buckets[len(response.Buckets)-1].Seconds <= 0 {
		t.Fatalf("expected current bucket coverage: %+v", response.Buckets[len(response.Buckets)-1])
	}
	if response.Rate["upload"] == nil || *response.Rate["upload"] != 11 || response.Rate["download"] == nil || *response.Rate["download"] != 22 {
		t.Fatalf("rate = %+v", response.Rate)
	}
	if response.Since == nil || *response.Since != "2026-12-22T00:00:00Z" {
		t.Fatalf("since = %v", response.Since)
	}
	if len(response.Outbounds) != 3 {
		t.Fatalf("outbounds = %+v", response.Outbounds)
	}
	if response.Outbounds[0].Name != "proxy" || response.Outbounds[1].Name != "direct" || response.Outbounds[2].Name != "tiny" {
		t.Fatalf("outbounds order = %+v", response.Outbounds)
	}
	if response.Outbounds[0].Active != 2 || response.Outbounds[0].Connections == nil || *response.Outbounds[0].Connections != 30 ||
		response.Outbounds[0].Upload == nil || *response.Outbounds[0].Upload != 400 ||
		response.Outbounds[0].Download == nil || *response.Outbounds[0].Download != 600 {
		t.Fatalf("proxy counters = %+v", response.Outbounds[0])
	}
	if response.Outbounds[2].Upload == nil || *response.Outbounds[2].Upload != 0 || response.Outbounds[2].Download == nil || *response.Outbounds[2].Download != 0 {
		t.Fatalf("zero outbound not returned as numbers: %+v", response.Outbounds[2])
	}
	// 响应里是数字而不是十进制字符串。
	var raw map[string]any
	_ = json.Unmarshal(httpResponse.Body.Bytes(), &raw)
	rawOutbounds := raw["outbounds"].([]any)
	rawZero := rawOutbounds[2].(map[string]any)
	for _, key := range []string{"upload", "download", "connections"} {
		if _, ok := rawZero[key].(float64); !ok {
			t.Fatalf("%s should be JSON number: %#v", key, rawZero[key])
		}
	}
}

func TestTrafficHandlerMissingRateAndSinceStayNull(t *testing.T) {
	fake := newFakeTrafficDae()
	fake.runtimeBody = `{"lifecycle":{"state":"running"}}`
	fake.outboundsBody = `{"outbounds":[]}`
	router := trafficTestRouter(t, fake, true, newTrafficRecorder())
	recorder := requestTraffic(router)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response struct {
		Rate      map[string]*uint64 `json:"rate"`
		Since     *string            `json:"since"`
		Outbounds []any              `json:"outbounds"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if response.Rate["upload"] != nil || response.Rate["download"] != nil || response.Since != nil {
		t.Fatalf("missing values should be null: %+v", response)
	}
	if response.Outbounds == nil || len(response.Outbounds) != 0 {
		t.Fatalf("empty outbounds should be [] not null: %s", recorder.Body.String())
	}
}

func TestTrafficHandlerErrorsUseSharedCodes(t *testing.T) {
	t.Run("API 没开", func(t *testing.T) {
		fake := newFakeTrafficDae()
		fake.runtimeBody = `{"lifecycle":{"state":"running"}}`
		recorder := requestTraffic(trafficTestRouter(t, fake, false, newTrafficRecorder()))
		if recorder.Code != http.StatusConflict {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		if code, _ := decodeTrafficError(t, recorder); code != "dae_api_disabled" {
			t.Fatalf("code=%s", code)
		}
	})
	t.Run("连不上", func(t *testing.T) {
		server := httptest.NewServer(http.NotFoundHandler())
		url := server.URL
		server.Close()
		router := http.NewServeMux()
		registerTrafficRoutes(router, daeapi.New(), newTrafficRecorder(), nil, &mutableConfiguration{content: nodeGroupsConfig(url, true)})
		recorder := requestTraffic(router)
		if recorder.Code != http.StatusServiceUnavailable {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		if code, _ := decodeTrafficError(t, recorder); code != "dae_api_unreachable" {
			t.Fatalf("code=%s", code)
		}
	})
	t.Run("密钥错误且不外泄", func(t *testing.T) {
		fake := newFakeTrafficDae()
		fake.runtimeBody = `{"lifecycle":{"state":"running"}}`
		server := httptest.NewServer(fake)
		defer server.Close()
		router := http.NewServeMux()
		config := strings.ReplaceAll(nodeGroupsConfig(server.URL, true), nodeGroupsSecret, "wrong-secret")
		registerTrafficRoutes(router, daeapi.New(), newTrafficRecorder(), nil, &mutableConfiguration{content: config})
		recorder := requestTraffic(router)
		if recorder.Code != http.StatusBadGateway {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		code, message := decodeTrafficError(t, recorder)
		if code != "dae_api_unauthorized" || message != "dae API 不接受当前密钥；配置里的密钥改过之后要重启 dae 才生效" {
			t.Fatalf("code=%s message=%q", code, message)
		}
		if strings.Contains(recorder.Body.String(), "wrong-secret") || strings.Contains(recorder.Body.String(), nodeGroupsSecret) {
			t.Fatalf("响应泄露密钥: %s", recorder.Body.String())
		}
	})
	t.Run("/runtime 失败", func(t *testing.T) {
		fake := newFakeTrafficDae()
		fake.runtimeStatus = http.StatusInternalServerError
		recorder := requestTraffic(trafficTestRouter(t, fake, true, newTrafficRecorder()))
		if recorder.Code != http.StatusBadGateway {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		if code, _ := decodeTrafficError(t, recorder); code != "dae_api_error" {
			t.Fatalf("code=%s", code)
		}
	})
	t.Run("outbounds 失败", func(t *testing.T) {
		fake := newFakeTrafficDae()
		fake.runtimeBody = `{"lifecycle":{"state":"running"}}`
		fake.outboundsStatus = http.StatusInternalServerError
		recorder := requestTraffic(trafficTestRouter(t, fake, true, newTrafficRecorder()))
		if recorder.Code != http.StatusBadGateway {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		if code, _ := decodeTrafficError(t, recorder); code != "dae_api_error" {
			t.Fatalf("code=%s", code)
		}
	})
	t.Run("非法十进制计数", func(t *testing.T) {
		fake := newFakeTrafficDae()
		fake.runtimeBody = `{"lifecycle":{"state":"running"},"traffic":{"bytes":{"upload":"not-a-number","download":"0"}}}`
		fake.outboundsBody = `{"outbounds":[]}`
		recorder := requestTraffic(trafficTestRouter(t, fake, true, newTrafficRecorder()))
		if recorder.Code != http.StatusBadGateway {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		if code, _ := decodeTrafficError(t, recorder); code != "dae_api_error" {
			t.Fatalf("code=%s", code)
		}
	})
}

func TestTrafficHandlerTriggersRefreshAndReadsFreshRuntime(t *testing.T) {
	fake := newFakeTrafficDae()
	fake.runtimeBody = `{
		"lifecycle":{"state":"running"},
		"traffic":{"counter_since":"c","bytes":{"upload":"1","download":"2"},
		"rates":{"upload_bytes_per_second":"3","download_bytes_per_second":"4"}}
	}`
	fake.outboundsBody = `{"outbounds":[]}`
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)
	router := http.NewServeMux()
	refreshCalls := 0
	registerTrafficRoutes(router, daeapi.New(), newTrafficRecorder(), func(context.Context) { refreshCalls++ }, &mutableConfiguration{content: nodeGroupsConfig(server.URL, true)})
	response := requestTraffic(router)
	if response.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", response.Code, response.Body.String())
	}
	if refreshCalls != 1 || fake.runtimeHits != 1 || fake.outboundsHits != 1 {
		t.Fatalf("refresh=%d runtime=%d outbounds=%d", refreshCalls, fake.runtimeHits, fake.outboundsHits)
	}
	var decoded struct {
		Rate map[string]*uint64 `json:"rate"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &decoded); err != nil {
		t.Fatal(err)
	}
	if decoded.Rate["upload"] == nil || *decoded.Rate["upload"] != 3 || decoded.Rate["download"] == nil || *decoded.Rate["download"] != 4 {
		t.Fatalf("rate = %v", decoded.Rate)
	}
	// outbounds 为空数组时不能编码成 null。
	if bytes.Contains(response.Body.Bytes(), []byte(`"outbounds":null`)) {
		t.Fatalf("outbounds encoded as null: %s", response.Body.String())
	}
}
