package daeapi

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"reflect"
	"strconv"
	"strings"
	"sync"
	"testing"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

func dnsRecordJSON(observed, id string) string {
	return fmt.Sprintf(`{"id":%q,"observed_at":%q,"src":"[::ffff:192.0.2.10]:1234",
		"question":{"name":"example.com.","type":"A"},"status":"NOERROR","cached":false,
		"upstream":null,"elapsed_ms":12.5,"answers":[{"name":"example.com.","type":"A","ttl":60,"data":"192.0.2.1"}]}`,
		id, observed)
}

func dnsLogFixture(observed string, count int) []string {
	records := make([]string, count)
	for index := range records {
		records[index] = dnsRecordJSON(observed, fmt.Sprintf("dl_%d", count-index))
	}
	return records
}

func dnsRecordID(observed string, index, count int) string {
	return observed + ":dl_" + strconv.Itoa(count-index)
}

type dnsLogServer struct {
	mu      sync.Mutex
	records []string
	limits  []string
	cursors []string
}

func (s *dnsLogServer) ServeHTTP(writer http.ResponseWriter, request *http.Request) {
	if request.URL.Path != "/api/v1/dns/log" || request.Method != http.MethodGet {
		http.NotFound(writer, request)
		return
	}
	limit, _ := strconv.Atoi(request.URL.Query().Get("limit"))
	s.mu.Lock()
	s.limits = append(s.limits, request.URL.Query().Get("limit"))
	s.cursors = append(s.cursors, request.URL.Query().Get("cursor"))
	records := s.records
	s.mu.Unlock()
	end := min(limit, len(records))
	writer.Header().Set("Content-Type", "application/json")
	_, _ = fmt.Fprintf(writer, `{"total":%d,"records":[%s]}`, len(records), strings.Join(records[:end], ","))
}

func newDNSLogClient(t *testing.T, records []string) (*Client, *dnsLogServer, daeconfig.APISettings) {
	t.Helper()
	server := &dnsLogServer{records: records}
	settings := start(t, server)
	return New(), server, settings
}

func TestDNSLogFirstReadAndMapping(t *testing.T) {
	observed := "2026-12-23T23:15:56Z"
	client, server, settings := newDNSLogClient(t, dnsLogFixture(observed, 1200))
	response, err := client.DNSLog(context.Background(), settings, "")
	if err != nil {
		t.Fatal(err)
	}
	if !response.Reset || len(response.Records) != 1000 {
		t.Fatalf("reset=%v records=%d", response.Reset, len(response.Records))
	}
	first := response.Records[0]
	if first.ID != observed+":dl_1200" || first.At != observed || first.Name != "example.com" || first.Type != "A" ||
		first.Client != "192.0.2.10" || first.Status != "NOERROR" || first.Cached || first.Upstream != "" ||
		first.ElapsedMS != 12.5 || !reflect.DeepEqual(first.Answers, []DNSAnswer{{Type: "A", TTL: 60, Data: "192.0.2.1"}}) {
		t.Fatalf("第一条记录不对: %+v", first)
	}
	if len(server.limits) != 1 || server.limits[0] != "1000" || server.cursors[0] != "" {
		t.Fatalf("第一次读取应只取一页 1000 条且不翻页: limits=%v cursors=%v", server.limits, server.cursors)
	}
}

func TestDNSLogCursorCases(t *testing.T) {
	observed := "2026-12-23T23:15:56Z"
	const count = 1200
	for _, test := range []struct {
		name    string
		after   string
		limits  []string
		reset   bool
		records int
		firstID string
	}{
		{
			name: "第一页接得上", after: dnsRecordID(observed, 5, count),
			limits: []string{"200"}, reset: false, records: 5, firstID: dnsRecordID(observed, 0, count),
		},
		{
			name: "要读第二次才接上", after: dnsRecordID(observed, 500, count),
			limits: []string{"200", "1000"}, reset: false, records: 500, firstID: dnsRecordID(observed, 0, count),
		},
		{
			name: "dae 重启后同一个编号", after: "2026-12-22T00:00:00Z:dl_1200",
			limits: []string{"200", "1000"}, reset: true, records: 1000, firstID: dnsRecordID(observed, 0, count),
		},
		{
			name: "接不上", after: "gone",
			limits: []string{"200", "1000"}, reset: true, records: 1000, firstID: dnsRecordID(observed, 0, count),
		},
	} {
		t.Run(test.name, func(t *testing.T) {
			client, server, settings := newDNSLogClient(t, dnsLogFixture(observed, count))
			response, err := client.DNSLog(context.Background(), settings, test.after)
			if err != nil {
				t.Fatal(err)
			}
			if !reflect.DeepEqual(server.limits, test.limits) {
				t.Fatalf("limit = %v，应为 %v", server.limits, test.limits)
			}
			for _, cursor := range server.cursors {
				if cursor != "" {
					t.Fatalf("不应翻页: cursor=%q", cursor)
				}
			}
			if response.Reset != test.reset || len(response.Records) != test.records {
				t.Fatalf("reset=%v records=%d，应为 reset=%v records=%d", response.Reset, len(response.Records), test.reset, test.records)
			}
			if test.records > 0 && response.Records[0].ID != test.firstID {
				t.Fatalf("第一条 ID = %q，应为 %q", response.Records[0].ID, test.firstID)
			}
			for _, record := range response.Records {
				if record.ID == test.after {
					t.Fatalf("返回了 after 本身: %q", record.ID)
				}
			}
		})
	}
}

func TestDNSLogNoMoreRecordsAndNewestCursor(t *testing.T) {
	observed := "2026-12-23T23:15:56Z"
	client, server, settings := newDNSLogClient(t, dnsLogFixture(observed, 150))
	response, err := client.DNSLog(context.Background(), settings, "gone")
	if err != nil {
		t.Fatal(err)
	}
	if !response.Reset || len(response.Records) != 150 || !reflect.DeepEqual(server.limits, []string{"200"}) {
		t.Fatalf("没有更多记录时应直接全部返回: reset=%v records=%d limits=%v", response.Reset, len(response.Records), server.limits)
	}

	client, server, settings = newDNSLogClient(t, dnsLogFixture(observed, 150))
	response, err = client.DNSLog(context.Background(), settings, dnsRecordID(observed, 0, 150))
	if err != nil {
		t.Fatal(err)
	}
	if response.Reset || len(response.Records) != 0 || response.Records == nil {
		t.Fatalf("after 是最新一条时应返回空数组且不 reset: %+v", response)
	}
}

func TestDNSLogEmptyRecordsIsArray(t *testing.T) {
	client, _, settings := newDNSLogClient(t, nil)
	response, err := client.DNSLog(context.Background(), settings, "")
	if err != nil {
		t.Fatal(err)
	}
	if response.Records == nil || len(response.Records) != 0 {
		t.Fatalf("空日志应返回空数组: %#v", response.Records)
	}
}

func TestDNSQueryPayloadAndMapping(t *testing.T) {
	var mu sync.Mutex
	var bodies []map[string]any
	handler := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		if request.URL.Path != "/api/v1/dns/query" || request.Method != http.MethodPost {
			http.NotFound(writer, request)
			return
		}
		body := map[string]any{}
		_ = json.NewDecoder(request.Body).Decode(&body)
		mu.Lock()
		bodies = append(bodies, body)
		mu.Unlock()
		writer.Header().Set("Content-Type", "application/json")
		_, _ = writer.Write([]byte(`{"results":[
			{"type":"A","status":"NOERROR","upstream":"udp://192.0.2.53:53","elapsed_ms":12.5,"answers":[{"name":"example.com.","type":"A","ttl":60,"data":"192.0.2.1"}]},
			{"type":"AAAA","status":"REJECT","upstream":null,"elapsed_ms":0,"answers":null}
		]}`))
	})
	settings := start(t, handler)
	client := New()

	response, err := client.DNSQuery(context.Background(), settings, "example.com", "googledns")
	if err != nil {
		t.Fatal(err)
	}
	if len(response.Results) != 2 {
		t.Fatalf("results 数量 = %d", len(response.Results))
	}
	first := response.Results[0]
	if first.Type != "A" || first.Status != "NOERROR" || first.Upstream != "udp://192.0.2.53:53" || first.ElapsedMS != 12.5 ||
		!reflect.DeepEqual(first.Answers, []DNSAnswer{{Type: "A", TTL: 60, Data: "192.0.2.1"}}) {
		t.Fatalf("第一个结果不对: %+v", first)
	}
	if second := response.Results[1]; second.Upstream != "" || second.Answers == nil || len(second.Answers) != 0 {
		t.Fatalf("第二个结果不对: %+v", second)
	}

	_, err = client.DNSQuery(context.Background(), settings, "example.com", "")
	if err != nil {
		t.Fatal(err)
	}
	mu.Lock()
	defer mu.Unlock()
	if len(bodies) != 2 {
		t.Fatalf("请求次数 = %d", len(bodies))
	}
	for index, body := range bodies {
		if body["domain"] != "example.com" || body["cache_mode"] != "bypass" || !reflect.DeepEqual(body["type"], []any{"A", "AAAA"}) {
			t.Fatalf("第 %d 个请求体不对: %v", index, body)
		}
	}
	if bodies[0]["upstream"] != "googledns" {
		t.Fatalf("指定上游时应传 upstream: %v", bodies[0])
	}
	if _, exists := bodies[1]["upstream"]; exists {
		t.Fatalf("不指定上游时不应传 upstream: %v", bodies[1])
	}
}

func TestDNSCacheAndFlush(t *testing.T) {
	var mu sync.Mutex
	var methods []string
	var queries []string
	var bodies []string
	handler := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		body, _ := io.ReadAll(request.Body)
		mu.Lock()
		methods = append(methods, request.Method)
		queries = append(queries, request.URL.RawQuery)
		bodies = append(bodies, string(body))
		mu.Unlock()
		writer.Header().Set("Content-Type", "application/json")
		switch request.URL.Path {
		case "/api/v1/dns/cache":
			_, _ = writer.Write([]byte(`{"usage":{"entries":"342"}}`))
		case "/api/v1/dns/cache/flush":
			_, _ = writer.Write([]byte(`{"matched":4,"deleted":3}`))
		default:
			http.NotFound(writer, request)
		}
	})
	settings := start(t, handler)
	client := New()

	cache, err := client.DNSCache(context.Background(), settings)
	if err != nil || cache.Entries != 342 {
		t.Fatalf("cache=%+v err=%v", cache, err)
	}
	flushed, err := client.FlushDNSCache(context.Background(), settings)
	if err != nil || flushed.Deleted != 3 {
		t.Fatalf("flush=%+v err=%v", flushed, err)
	}
	mu.Lock()
	defer mu.Unlock()
	if !reflect.DeepEqual(methods, []string{http.MethodGet, http.MethodPost}) {
		t.Fatalf("methods=%v", methods)
	}
	if queries[0] != "limit=1" {
		t.Fatalf("缓存条数只应读一条: %q", queries[0])
	}
	if strings.TrimSpace(bodies[1]) != "{}" {
		t.Fatalf("清空缓存请求体应为 {}: %q", bodies[1])
	}
}
