package app

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

const nodeGroupsSecret = "test-node-groups-secret-0123456789"

type fakeNodeGroupsDae struct {
	mu              sync.Mutex
	secret          string
	groups          []map[string]any
	groupsRaw       []byte
	groupsStatus    int
	providersRaw    []byte
	providersStatus int
	nodesPages      map[string][]map[string]any
	pageNext        map[string]*string
	detailHits      map[string]int
	pinned          map[string]bool
	policies        map[string]string
	selectionBodies []string
	probeBodies     []string
	probeStatus     int
	probeCode       string
	polls           int
	pollResponses   []string
	pollNotify      chan struct{}
}

func newFakeNodeGroupsDae() *fakeNodeGroupsDae {
	return &fakeNodeGroupsDae{
		secret: nodeGroupsSecret, detailHits: map[string]int{}, pinned: map[string]bool{},
		policies: map[string]string{}, nodesPages: map[string][]map[string]any{}, pageNext: map[string]*string{},
	}
}

func (fake *fakeNodeGroupsDae) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	if request.Header.Get("Authorization") != "Bearer "+fake.secret {
		writeFakeDaeError(writer, http.StatusUnauthorized, "authentication_required")
		return
	}
	fake.mu.Lock()
	defer fake.mu.Unlock()
	path := request.URL.Path
	switch {
	case request.Method == http.MethodGet && path == "/api/v1/groups":
		if fake.groupsStatus != 0 {
			writeFakeDaeError(writer, fake.groupsStatus, "resource_not_found")
			return
		}
		if len(fake.groupsRaw) > 0 {
			writer.WriteHeader(http.StatusOK)
			_, _ = writer.Write(fake.groupsRaw)
			return
		}
		writeFakeJSON(writer, http.StatusOK, fake.groups)
	case request.Method == http.MethodGet && path == "/api/v1/providers":
		if fake.providersStatus != 0 {
			writeFakeDaeError(writer, fake.providersStatus, "resource_not_found")
			return
		}
		if len(fake.providersRaw) > 0 {
			writer.WriteHeader(http.StatusOK)
			_, _ = writer.Write(fake.providersRaw)
			return
		}
		writeFakeDaeError(writer, http.StatusNotFound, "resource_not_found")
	case request.Method == http.MethodGet && path == "/api/v1/nodes":
		cursor := request.URL.Query().Get("cursor")
		writeFakeJSON(writer, http.StatusOK, map[string]any{"nodes": fake.nodesPages[cursor], "next_cursor": fake.pageNext[cursor]})
	case request.Method == http.MethodGet && strings.HasPrefix(path, "/api/v1/groups/") && !strings.HasSuffix(path, "/selection"):
		id := strings.TrimPrefix(path, "/api/v1/groups/")
		fake.detailHits[id]++
		policy := fake.policies[id]
		source := "runtime"
		if policy == "fixed" {
			source = "policy"
		} else if fake.pinned[id] {
			source = "override"
		}
		var tcp, udp any = map[string]any{"source": source}, map[string]any{"source": source}
		if policy == "random" && !fake.pinned[id] {
			tcp, udp = nil, nil
		}
		writeFakeJSON(writer, http.StatusOK, map[string]any{"id": id, "runtime": map[string]any{"selection": map[string]any{"tcp": tcp, "udp": udp}}})
	case strings.HasPrefix(path, "/api/v1/groups/") && strings.HasSuffix(path, "/selection"):
		id := strings.TrimSuffix(strings.TrimPrefix(path, "/api/v1/groups/"), "/selection")
		if request.Method == http.MethodPut {
			body, _ := io.ReadAll(request.Body)
			fake.selectionBodies = append(fake.selectionBodies, string(body))
			switch id {
			case "g_fixed":
				writeFakeDaeError(writer, http.StatusUnprocessableEntity, "unsupported_value")
			case "g_selector", "g_urltest", "g_random":
				if id != "g_selector" {
					fake.pinned[id] = true
				}
				writer.WriteHeader(http.StatusNoContent)
			default:
				writeFakeDaeError(writer, http.StatusNotFound, "resource_not_found")
			}
			return
		}
		if request.Method == http.MethodDelete {
			switch id {
			case "g_selector":
				writeFakeDaeError(writer, http.StatusConflict, "state_conflict")
			case "g_urltest", "g_random":
				fake.pinned[id] = false
				writer.WriteHeader(http.StatusNoContent)
			case "g_fixed":
				writeFakeDaeError(writer, http.StatusUnprocessableEntity, "unsupported_value")
			default:
				writeFakeDaeError(writer, http.StatusNotFound, "resource_not_found")
			}
			return
		}
		writeFakeDaeError(writer, http.StatusMethodNotAllowed, "method_not_allowed")
	case request.Method == http.MethodPost && path == "/api/v1/probes":
		body, _ := io.ReadAll(request.Body)
		fake.probeBodies = append(fake.probeBodies, string(body))
		if fake.probeStatus != 0 {
			writeFakeDaeError(writer, fake.probeStatus, fake.probeCode)
			return
		}
		writeFakeJSON(writer, http.StatusAccepted, map[string]any{"operation_id": "op1", "status": "queued", "href": "/ignored/href"})
	case request.Method == http.MethodGet && path == "/api/v1/operations/op1":
		index := fake.polls
		fake.polls++
		if fake.pollNotify != nil {
			select {
			case fake.pollNotify <- struct{}{}:
			default:
			}
		}
		body := `{"status":"running","result":{"results":[]}}`
		if index < len(fake.pollResponses) {
			body = fake.pollResponses[index]
		}
		writer.WriteHeader(http.StatusOK)
		_, _ = writer.Write([]byte(body))
	default:
		writeFakeDaeError(writer, http.StatusNotFound, "resource_not_found")
	}
}

func writeFakeJSON(writer http.ResponseWriter, status int, value any) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(status)
	_ = json.NewEncoder(writer).Encode(value)
}

func writeFakeDaeError(writer http.ResponseWriter, status int, code string) {
	writer.Header().Set("Content-Type", "application/json")
	writer.WriteHeader(status)
	_ = json.NewEncoder(writer).Encode(map[string]any{"error": map[string]string{"code": code, "message": "dae internal message with secret " + nodeGroupsSecret}})
}

func nodeGroupsConfig(serverURL string, enabled bool) string {
	listen := strings.TrimPrefix(serverURL, "http://")
	return fmt.Sprintf("api {\n enabled: %t\n listen: '%s'\n secret: '%s'\n}", enabled, listen, nodeGroupsSecret)
}

func newNodeGroupsRouter(t *testing.T, fake *fakeNodeGroupsDae, enabled bool) (http.Handler, *daeapi.Client) {
	t.Helper()
	server := httptest.NewServer(fake)
	t.Cleanup(server.Close)
	client := daeapi.New()
	client.ProbePollInterval = time.Millisecond
	router := http.NewServeMux()
	registerNodeGroupRoutes(router, client, &mutableConfiguration{content: nodeGroupsConfig(server.URL, enabled)})
	return router, client
}

func requestNodeGroups(handler http.Handler, method, path, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	return recorder
}

func decodeBodyMap(t *testing.T, recorder *httptest.ResponseRecorder) map[string]any {
	t.Helper()
	var body map[string]any
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
		t.Fatalf("解析响应失败: %v, body=%s", err, recorder.Body.String())
	}
	return body
}

func errorCode(t *testing.T, recorder *httptest.ResponseRecorder) string {
	t.Helper()
	body := decodeBodyMap(t, recorder)
	errorValue, _ := body["error"].(map[string]any)
	code, _ := errorValue["code"].(string)
	return code
}

func errorMessage(t *testing.T, recorder *httptest.ResponseRecorder) string {
	t.Helper()
	body := decodeBodyMap(t, recorder)
	errorValue, _ := body["error"].(map[string]any)
	message, _ := errorValue["message"].(string)
	return message
}

func groupsFixture(fake *fakeNodeGroupsDae) {
	fake.groups = []map[string]any{
		{"id": "g_selector", "name": "选择", "policy": map[string]any{"kind": "selector", "native": "select(0)"}, "selection": map[string]any{"tcp_member_id": "n1", "udp_member_id": "n1"}},
		{"id": "g_urltest", "name": "自动", "policy": map[string]any{"kind": "urltest", "native": "min_moving_avg"}, "selection": map[string]any{"tcp_member_id": "n2", "udp_member_id": "n2"}},
		{"id": "g_random", "name": "随机", "policy": map[string]any{"kind": "random", "native": "random"}, "selection": map[string]any{}},
		{"id": "g_fixed", "name": "固定", "policy": map[string]any{"kind": "fixed", "native": "fixed(0)"}, "selection": map[string]any{"tcp_member_id": "n3", "udp_member_id": "n3"}},
	}
	fake.policies["g_selector"] = "selector"
	fake.policies["g_urltest"] = "urltest"
	fake.policies["g_random"] = "random"
	fake.policies["g_fixed"] = "fixed"
	firstNext := "page-2"
	fake.pageNext[""] = &firstNext
	fake.pageNext["page-2"] = nil
	fake.nodesPages[""] = []map[string]any{
		{"id": "n1", "name": "香港 01", "protocol": "shadowsocks", "subscription_tag": "sub-a", "group_ids": []string{"g_selector", "g_urltest"}, "health": []map[string]any{
			{"transport": "tcp", "purpose": "data", "ip_version": "ipv4", "warmth": "unknown", "measurement": "http_headers", "sample_source": "probe", "state": "healthy", "latency_ms": 5.0, "moving_avg_ms": 4.0, "avg10_ms": 4.5, "observed_at": "2026-12-22T09:18:10Z", "error": nil},
			{"transport": "tcp", "purpose": "data", "ip_version": "ipv6", "warmth": "unknown", "measurement": "http_headers", "sample_source": "probe", "state": "healthy", "latency_ms": 2.65979, "moving_avg_ms": 2.131057, "avg10_ms": 2.9322205, "observed_at": "2026-12-22T09:18:16Z", "error": nil},
			{"transport": "udp", "purpose": "data", "ip_version": "ipv6", "warmth": "unknown", "state": "healthy", "latency_ms": 30.0, "observed_at": "2026-12-22T09:18:12Z", "error": nil},
			{"transport": "tcp", "purpose": "dns", "ip_version": "ipv4", "state": "healthy", "latency_ms": 1.0, "observed_at": "2026-12-22T09:18:30Z", "error": nil},
		}},
		{"id": "n2", "name": "日本 02", "protocol": "vless", "subscription_tag": "sub-a", "group_ids": []string{"g_selector", "g_urltest"}, "health": []map[string]any{
			{"transport": "tcp", "purpose": "data", "ip_version": "ipv6", "state": "unavailable", "latency_ms": nil, "observed_at": "2026-12-22T09:18:16Z", "error": "probe_failed"},
		}},
	}
	fake.nodesPages["page-2"] = []map[string]any{
		{"id": "n3", "name": "美国 03", "protocol": "trojan", "subscription_tag": "sub-b", "group_ids": []string{"g_selector", "g_fixed"}, "health": []map[string]any{
			{"transport": "tcp", "purpose": "data", "ip_version": "ipv4", "warmth": "unknown", "measurement": "http_headers", "sample_source": "probe", "state": "unavailable", "latency_ms": nil, "observed_at": "2026-12-22T09:18:16Z", "error": "probe_failed"},
			{"transport": "tcp", "purpose": "data", "ip_version": "ipv6", "state": "unavailable", "latency_ms": nil, "observed_at": "2026-12-22T09:18:10Z", "error": "probe_failed"},
			{"transport": "udp", "purpose": "dns", "ip_version": "ipv4", "state": "healthy", "latency_ms": 1.0, "error": nil},
		}},
	}
}

func TestNodeGroupsMergesNodesAndHealth(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	handler, _ := newNodeGroupsRouter(t, fake, true)
	recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response daeapi.GroupsResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if len(response.Groups) != 4 || len(response.Nodes) != 3 {
		t.Fatalf("groups=%d nodes=%d", len(response.Groups), len(response.Nodes))
	}
	selector, urltest, random, fixed := response.Groups[0], response.Groups[1], response.Groups[2], response.Groups[3]
	if selector.Kind != daeapi.GroupKindSelect || selector.Policy != "select(0)" || len(selector.Members) != 3 {
		t.Fatalf("selector=%+v", selector)
	}
	if urltest.Kind != daeapi.GroupKindPin || urltest.Policy != "min_moving_avg" || random.Kind != daeapi.GroupKindPin || fixed.Kind != daeapi.GroupKindNone {
		t.Fatalf("kinds=%s/%s/%s policies=%q/%q", urltest.Kind, random.Kind, fixed.Kind, urltest.Policy, fixed.Policy)
	}
	if selector.Pinned || urltest.Pinned || random.Pinned {
		t.Fatalf("初始不应固定: %+v %+v %+v", selector, urltest, random)
	}
	if fake.detailHits["g_selector"] != 0 || fake.detailHits["g_fixed"] != 0 || fake.detailHits["g_urltest"] != 1 || fake.detailHits["g_random"] != 1 {
		t.Fatalf("只应读取自动组详情: %+v", fake.detailHits)
	}
	if strings.Join(selector.Members, ",") != "n1,n2,n3" || strings.Join(fixed.Members, ",") != "n3" {
		t.Fatalf("members 顺序应跟 /nodes: %+v %+v", selector.Members, fixed.Members)
	}
	n1 := response.Nodes[0]
	if n1.TCP == nil || n1.TCP.State != "healthy" || n1.TCP.LatencyMS == nil || *n1.TCP.LatencyMS != 2.65979 ||
		n1.TCP.At == nil || *n1.TCP.At != time.Date(2026, 12, 22, 9, 18, 16, 0, time.UTC).Unix() {
		t.Fatalf("TCP 健康合并/最小延迟/最新时间错误: %+v", n1.TCP)
	}
	if n1.UDP == nil || n1.UDP.State != "healthy" || n1.UDP.LatencyMS == nil || *n1.UDP.LatencyMS != 30 ||
		n1.UDP.At == nil || *n1.UDP.At != time.Date(2026, 12, 22, 9, 18, 12, 0, time.UTC).Unix() {
		t.Fatalf("UDP IPv6-only 健康合并/时间错误: %+v", n1.UDP)
	}
	if response.Nodes[1].TCP != nil || response.Nodes[1].UDP != nil {
		t.Fatalf("没测过，或 IPv4 还在测，都应为 null: %+v", response.Nodes[1])
	}
	if response.Nodes[2].TCP == nil || response.Nodes[2].TCP.State != "unavailable" || response.Nodes[2].TCP.LatencyMS != nil || response.Nodes[2].UDP != nil {
		t.Fatalf("unavailable 与 dns 过滤错误: %+v", response.Nodes[2])
	}
	if n1.Subscription != "sub-a" || n1.ID != "n1" || n1.Name != "香港 01" {
		t.Fatalf("node 字段错误: %+v", n1)
	}
}

func TestNodeGroupsSubscriptions(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	fake.providersRaw = []byte(`{"providers":[
		{"id":"p_1","name":"main_sub","kind":"subscription","node_count":18,"updated_at":"2026-01-02T03:04:05Z","status":"ok","last_error":null},
		{"id":"p_2","name":"inline_nodes","kind":"inline","node_count":3,"updated_at":null,"status":"ok","last_error":null},
		{"id":"p_3","name":"broken","kind":"subscription","node_count":0,"updated_at":null,"status":"error","last_error":{"code":"download_failed","message":"下载失败"}},
		{"id":"p_4","name":"invalid_time","kind":"subscription","node_count":2,"updated_at":"not-a-time","status":"error","last_error":{"code":"download_failed","message":""}},
		{"id":"p_5","name":"leaky","kind":"subscription","node_count":0,"updated_at":null,"status":"error","last_error":{"code":"download_failed","message":"Get \"http://feed.example.net:8099/flaky?token=secret\": bootstrap resolver returned no usable address for \"feed.example.net\""}}
	]}`)
	handler, _ := newNodeGroupsRouter(t, fake, true)
	recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	if recorder.Code != http.StatusOK {
		t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var response daeapi.GroupsResponse
	if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if len(response.Groups) != 4 || len(response.Subscriptions) != 4 {
		t.Fatalf("groups=%d subscriptions=%+v", len(response.Groups), response.Subscriptions)
	}
	if got := response.Subscriptions[0]; got.Tag != "main_sub" || got.Nodes != 18 || got.Error != "" || got.UpdatedAt == nil || *got.UpdatedAt != time.Date(2026, 1, 2, 3, 4, 5, 0, time.UTC).Unix() {
		t.Fatalf("subscription=%+v", got)
	}
	if got := response.Subscriptions[1]; got.Tag != "broken" || got.Nodes != 0 || got.UpdatedAt != nil || got.Error != "下载失败" {
		t.Fatalf("broken subscription=%+v", got)
	}
	if got := response.Subscriptions[2]; got.Tag != "invalid_time" || got.UpdatedAt != nil || got.Error != "download_failed" {
		t.Fatalf("无效时间或空 message 回退 code 错误: %+v", got)
	}
	if got := response.Subscriptions[3]; got.Tag != "leaky" || got.UpdatedAt != nil || got.Error != `bootstrap resolver returned no usable address for "feed.example.net"` {
		t.Fatalf("订阅错误里的 URL 不应带出密钥: %+v", got)
	}

	// 旧版本 404 或别的错误不能把分组一起弄丢。
	for _, status := range []int{http.StatusNotFound, http.StatusInternalServerError} {
		fake.providersStatus = status
		recorder = requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusOK {
			t.Fatalf("providers %d 时 status=%d body=%s", status, recorder.Code, recorder.Body.String())
		}
		response = daeapi.GroupsResponse{}
		if err := json.Unmarshal(recorder.Body.Bytes(), &response); err != nil {
			t.Fatal(err)
		}
		if len(response.Groups) != 4 || len(response.Subscriptions) != 0 {
			t.Fatalf("providers %d fallback groups=%d subscriptions=%+v", status, len(response.Groups), response.Subscriptions)
		}
	}
}

func TestNodeGroupsSelectionAndPinnedLifecycle(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	handler, _ := newNodeGroupsRouter(t, fake, true)

	before := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	var response daeapi.GroupsResponse
	if err := json.Unmarshal(before.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if response.Groups[1].Pinned || response.Groups[2].Pinned {
		t.Fatal("固定前不应显示 pinned")
	}
	if recorder := requestNodeGroups(handler, http.MethodPut, "/api/v1/dae/groups/g_selector/selection", `{"member":"n2"}`); recorder.Code != http.StatusNoContent {
		t.Fatalf("selector 切换失败: %d %s", recorder.Code, recorder.Body.String())
	}
	if recorder := requestNodeGroups(handler, http.MethodPut, "/api/v1/dae/groups/g_urltest/selection", `{"member":"n1"}`); recorder.Code != http.StatusNoContent {
		t.Fatalf("urltest 固定失败: %d", recorder.Code)
	}
	if recorder := requestNodeGroups(handler, http.MethodPut, "/api/v1/dae/groups/g_random/selection", `{"member":"n2"}`); recorder.Code != http.StatusNoContent {
		t.Fatalf("random 固定失败: %d", recorder.Code)
	}
	if len(fake.selectionBodies) != 3 || !strings.Contains(fake.selectionBodies[0], `"network":"both"`) || !strings.Contains(fake.selectionBodies[0], `"member_id":"n2"`) {
		t.Fatalf("selection 请求体错误: %v", fake.selectionBodies)
	}
	after := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	if err := json.Unmarshal(after.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if !response.Groups[1].Pinned || !response.Groups[2].Pinned {
		t.Fatalf("固定后应显示 pinned: %+v %+v", response.Groups[1], response.Groups[2])
	}
	if recorder := requestNodeGroups(handler, http.MethodDelete, "/api/v1/dae/groups/g_selector/selection", ""); recorder.Code != http.StatusConflict || errorCode(t, recorder) != "group_changed" {
		t.Fatalf("selector 取消固定应 409: %d %s", recorder.Code, recorder.Body.String())
	}
	if recorder := requestNodeGroups(handler, http.MethodDelete, "/api/v1/dae/groups/g_urltest/selection", ""); recorder.Code != http.StatusNoContent {
		t.Fatalf("urltest 取消固定失败: %d", recorder.Code)
	}
	if recorder := requestNodeGroups(handler, http.MethodDelete, "/api/v1/dae/groups/g_random/selection", ""); recorder.Code != http.StatusNoContent {
		t.Fatalf("random 取消固定失败: %d", recorder.Code)
	}
	const unprocessable = "节点已不在这个分组里，或这个分组固定使用一个节点，请重新选择"
	if recorder := requestNodeGroups(handler, http.MethodDelete, "/api/v1/dae/groups/g_fixed/selection", ""); recorder.Code != http.StatusUnprocessableEntity || errorCode(t, recorder) != "group_changed" || errorMessage(t, recorder) != unprocessable {
		t.Fatalf("fixed 取消固定应 422: %d %s", recorder.Code, recorder.Body.String())
	}
	if recorder := requestNodeGroups(handler, http.MethodPut, "/api/v1/dae/groups/g_fixed/selection", `{"member":"n1"}`); recorder.Code != http.StatusUnprocessableEntity || errorCode(t, recorder) != "group_changed" || errorMessage(t, recorder) != unprocessable {
		t.Fatalf("fixed 切换应 422: %d %s", recorder.Code, recorder.Body.String())
	} else if strings.Contains(errorMessage(t, recorder), "selector") || strings.Contains(errorMessage(t, recorder), "urltest") {
		t.Fatalf("422 文案不应出现策略名: %q", errorMessage(t, recorder))
	}
	afterUnpin := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
	if err := json.Unmarshal(afterUnpin.Body.Bytes(), &response); err != nil {
		t.Fatal(err)
	}
	if response.Groups[1].Pinned || response.Groups[2].Pinned {
		t.Fatal("取消固定后不应再显示 pinned")
	}
}

func TestNodeGroupsProbeResults(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	fake.pollResponses = []string{
		`{"status":"running","result":{"results":[]}}`,
		`{"status":"succeeded","result":{"results":[` +
			`{"member_id":"n1","resolved_leaf_node_id":null,"kind":"http","purpose":"data","transport":"tcp","ip_version":"ipv4","warmth":"unknown","state":"healthy","latency_ms":2.65979,"health_updated":false,"error":null,"observed_at":"2026-12-22T09:18:16Z"},` +
			`{"member_id":"n2","resolved_leaf_node_id":null,"kind":"http","purpose":"data","transport":"tcp","ip_version":"ipv4","warmth":"unknown","state":"unavailable","latency_ms":null,"health_updated":false,"error":"Head \"http://192.0.2.1/\": dial tcp 192.0.2.9:1080: connect: no route to host","observed_at":"2026-12-22T09:18:17Z"},` +
			`{"member_id":"n3","resolved_leaf_node_id":null,"kind":"http","purpose":"data","transport":"tcp","ip_version":"ipv4","warmth":"unknown","state":"unknown","latency_ms":null,"health_updated":false,"error":null,"observed_at":"2026-12-22T09:18:18Z"}` +
			`]}}`,
	}
	handler, _ := newNodeGroupsRouter(t, fake, true)
	recorder := requestNodeGroups(handler, http.MethodPost, "/api/v1/dae/groups/g_selector/probe", `{"members":["n1","n2","n3"]}`)
	if recorder.Code != http.StatusOK {
		t.Fatalf("probe status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var body struct {
		Results []daeapi.ProbeResult `json:"results"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if len(body.Results) != 3 || body.Results[0].ID != "n1" || body.Results[0].State != "healthy" || body.Results[0].LatencyMS == nil || *body.Results[0].LatencyMS != 2.65979 ||
		body.Results[0].At == nil || *body.Results[0].At != time.Date(2026, 12, 22, 9, 18, 16, 0, time.UTC).Unix() ||
		body.Results[1].State != "unavailable" || body.Results[1].Error != `Head "http://192.0.2.1/": dial tcp 192.0.2.9:1080: connect: no route to host` ||
		body.Results[1].At == nil || *body.Results[1].At != time.Date(2026, 12, 22, 9, 18, 17, 0, time.UTC).Unix() ||
		body.Results[2].State != "unknown" || body.Results[2].LatencyMS != nil || body.Results[2].Error != "" ||
		body.Results[2].At == nil || *body.Results[2].At != time.Date(2026, 12, 22, 9, 18, 18, 0, time.UTC).Unix() {
		t.Fatalf("probe results=%+v", body.Results)
	}
	if fake.polls != 2 {
		t.Fatalf("polls=%d", fake.polls)
	}
	var sent map[string]any
	if err := json.Unmarshal([]byte(fake.probeBodies[0]), &sent); err != nil {
		t.Fatal(err)
	}
	if sent["kind"] != "http" || sent["ip_version"] != "ipv4" || sent["warmth"] != "cold" ||
		fmt.Sprint(sent["transport"]) != "[tcp]" || fmt.Sprint(sent["members"]) != "[n1 n2 n3]" {
		t.Fatalf("probe 请求体错误: %s", fake.probeBodies[0])
	}
	target, _ := sent["target"].(map[string]any)
	if target["type"] != "group" || target["group_id"] != "g_selector" {
		t.Fatalf("probe target 错误: %v", target)
	}
}

func TestNodeGroupsProbeFailedAndBusy(t *testing.T) {
	t.Run("任务失败", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		fake.pollResponses = []string{`{"status":"failed","result":{"results":[]}}`}
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodPost, "/api/v1/dae/groups/g_selector/probe", `{"members":["n1"]}`)
		if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_error" || errorMessage(t, recorder) != "dae API 返回错误，请稍后重试" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("节点不在分组", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		fake.probeStatus, fake.probeCode = http.StatusUnprocessableEntity, "invalid_request"
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodPost, "/api/v1/dae/groups/g_selector/probe", `{"members":["n1"]}`)
		if recorder.Code != http.StatusUnprocessableEntity || errorCode(t, recorder) != "group_changed" || errorMessage(t, recorder) != "节点已不在这个分组里，或这个分组固定使用一个节点，请重新选择" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	cases := []struct {
		name, code, message string
		status, want        int
	}{
		{"rate", "rate_limited", "测速太频繁，请稍后再试", http.StatusTooManyRequests, http.StatusTooManyRequests},
		{"queue", "", "测速任务排队已满，请稍后再试", http.StatusServiceUnavailable, http.StatusServiceUnavailable},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			fake := newFakeNodeGroupsDae()
			groupsFixture(fake)
			fake.probeStatus, fake.probeCode = test.status, test.code
			handler, _ := newNodeGroupsRouter(t, fake, true)
			recorder := requestNodeGroups(handler, http.MethodPost, "/api/v1/dae/groups/g_selector/probe", `{"members":["n1"]}`)
			if recorder.Code != test.want || errorCode(t, recorder) != "probe_busy" || errorMessage(t, recorder) != test.message {
				t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
			}
			if strings.Contains(recorder.Body.String(), nodeGroupsSecret) || strings.Contains(recorder.Body.String(), "secret") {
				t.Fatalf("错误泄露密钥: %s", recorder.Body.String())
			}
			if fake.polls != 0 {
				t.Fatalf("启动失败不应轮询: %d", fake.polls)
			}
		})
	}
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	handler, _ := newNodeGroupsRouter(t, fake, true)
	tooMany := "[" + strings.Repeat(`"n1",`, probeMembersLimit) + `"n9"]`
	recorder := requestNodeGroups(handler, http.MethodPost, "/api/v1/dae/groups/g_selector/probe", `{"members":`+tooMany+`}`)
	if recorder.Code != http.StatusBadRequest || errorCode(t, recorder) != "invalid_request" || !strings.Contains(errorMessage(t, recorder), "8") {
		t.Fatalf("超过上限应 400: %d %s", recorder.Code, recorder.Body.String())
	}
	if len(fake.probeBodies) != 0 {
		t.Fatal("超过上限不应提交 dae")
	}
}

func TestNodeGroupsProbeContextCancelStopsPolling(t *testing.T) {
	fake := newFakeNodeGroupsDae()
	groupsFixture(fake)
	fake.pollNotify = make(chan struct{}, 1)
	fake.pollResponses = []string{`{"status":"running","result":{"results":[]}}`}
	handler, client := newNodeGroupsRouter(t, fake, true)
	client.ProbePollInterval = time.Hour
	ctx, cancel := context.WithCancel(context.Background())
	request := httptest.NewRequest(http.MethodPost, "/api/v1/dae/groups/g_selector/probe", strings.NewReader(`{"members":["n1"]}`)).WithContext(ctx)
	recorder := httptest.NewRecorder()
	done := make(chan struct{})
	go func() { handler.ServeHTTP(recorder, request); close(done) }()
	<-fake.pollNotify
	cancel()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("请求取消后 handler 没有退出")
	}
	fake.mu.Lock()
	polls := fake.polls
	fake.mu.Unlock()
	if polls != 1 {
		t.Fatalf("取消后不应继续轮询: %d", polls)
	}
}

func TestNodeGroupsErrorsAndSecret(t *testing.T) {
	t.Run("API 没开", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		handler, _ := newNodeGroupsRouter(t, fake, false)
		recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusConflict || errorCode(t, recorder) != "dae_api_disabled" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("组不存在", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodPut, "/api/v1/dae/groups/g_missing/selection", `{"member":"n1"}`)
		if recorder.Code != http.StatusNotFound || errorCode(t, recorder) != "group_changed" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("内核太旧", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		fake.groupsStatus = http.StatusNotFound
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_unsupported" || errorMessage(t, recorder) != "当前 dae 不支持节点分组，请升级内核" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("密钥错误不外泄", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		groupsFixture(fake)
		server := httptest.NewServer(fake)
		defer server.Close()
		router := http.NewServeMux()
		registerNodeGroupRoutes(router, daeapi.New(), &mutableConfiguration{content: strings.ReplaceAll(nodeGroupsConfig(server.URL, true), nodeGroupsSecret, "wrong-secret")})
		var logs bytes.Buffer
		logger := slog.New(slog.NewTextHandler(&logs, nil))
		recorder := requestNodeGroups(requestLogger(logger, proxyTrust{})(router), http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_unauthorized" || errorMessage(t, recorder) != "dae API 不接受当前密钥；配置里的密钥改过之后要重启 dae 才生效" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
		settings := daeconfig.APISettings{Enabled: true, Listen: strings.TrimPrefix(server.URL, "http://"), Secret: "wrong-secret"}
		_, clientErr := daeapi.New().Groups(context.Background(), settings)
		if clientErr == nil {
			t.Fatal("密钥错误应返回 error")
		}
		for name, text := range map[string]string{"响应": recorder.Body.String(), "日志": logs.String(), "错误": clientErr.Error()} {
			if strings.Contains(text, "wrong-secret") || strings.Contains(text, nodeGroupsSecret) {
				t.Fatalf("%s泄露密钥: %s", name, text)
			}
		}
	})
	t.Run("解析失败", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		fake.groupsRaw = []byte("not json")
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_error" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("响应过大", func(t *testing.T) {
		fake := newFakeNodeGroupsDae()
		fake.groupsRaw = bytes.Repeat([]byte(" "), 8<<20+1)
		handler, _ := newNodeGroupsRouter(t, fake, true)
		recorder := requestNodeGroups(handler, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusBadGateway || errorCode(t, recorder) != "dae_api_error" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
	t.Run("连不上", func(t *testing.T) {
		server := httptest.NewServer(http.NotFoundHandler())
		url := server.URL
		server.Close()
		router := http.NewServeMux()
		registerNodeGroupRoutes(router, daeapi.New(), &mutableConfiguration{content: nodeGroupsConfig(url, true)})
		recorder := requestNodeGroups(router, http.MethodGet, "/api/v1/dae/groups", "")
		if recorder.Code != http.StatusServiceUnavailable || errorCode(t, recorder) != "dae_api_unreachable" {
			t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
		}
	})
}
