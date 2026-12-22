package app

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
)

// trafficStart 是一个桶的起点。
var trafficStart = time.Unix(1_800_000_000, 0)

type trafficReading struct {
	at               int64
	since            string
	upload, download uint64
}

func recordTraffic(readings ...trafficReading) *trafficRecorder {
	recorder := &trafficRecorder{}
	for _, reading := range readings {
		recorder.observe(trafficStart.Add(time.Duration(reading.at)*time.Second), daeapi.Traffic{
			Since: reading.since, Total: daeapi.Bytes{Upload: reading.upload, Download: reading.download},
		})
	}
	return recorder
}

func TestTrafficRecorder(t *testing.T) {
	type sum struct {
		upload, download uint64
		seconds          int64
	}
	for name, test := range map[string]struct {
		readings []trafficReading
		want     sum
	}{
		"首次读取只作起点":     {[]trafficReading{{0, "a", 100, 200}}, sum{}},
		"正常差值":         {[]trafficReading{{0, "a", 100, 200}, {10, "a", 300, 600}, {20, "a", 301, 602}}, sum{201, 402, 20}},
		"零流量也算观测到":     {[]trafficReading{{0, "a", 100, 200}, {10, "a", 100, 200}}, sum{0, 0, 10}},
		"dae 重启":       {[]trafficReading{{0, "a", 100, 200}, {10, "b", 500, 600}, {20, "b", 540, 680}}, sum{40, 80, 10}},
		"累计值变小":        {[]trafficReading{{0, "a", 100, 200}, {10, "a", 200, 20}, {20, "a", 240, 100}}, sum{40, 80, 10}},
		"相隔 30 秒仍可信":   {[]trafficReading{{0, "a", 0, 0}, {30, "a", 30, 60}}, sum{30, 60, 30}},
		"中断太久":         {[]trafficReading{{0, "a", 0, 0}, {31, "a", 1000, 2000}, {41, "a", 1040, 2080}}, sum{40, 80, 10}},
		"系统时间倒退":       {[]trafficReading{{20, "a", 100, 200}, {10, "a", 500, 700}, {20, "a", 520, 740}}, sum{20, 40, 10}},
		"同一秒重复读取并入下一次": {[]trafficReading{{0, "a", 100, 200}, {0, "a", 300, 400}, {10, "a", 350, 460}}, sum{250, 260, 10}},
	} {
		t.Run(name, func(t *testing.T) {
			buckets := recordTraffic(test.readings...).snapshot(trafficStart.Add(time.Minute))
			last := buckets[len(buckets)-1]
			if got := (sum{last.Upload, last.Download, last.Seconds}); got != test.want {
				t.Fatalf("当前桶 = %+v，期望 %+v", got, test.want)
			}
		})
	}
}

func TestTrafficSnapshotCoversTheLastHour(t *testing.T) {
	recorder := recordTraffic(trafficReading{145, "a", 0, 0}, trafficReading{155, "a", 80, 160})
	buckets := recorder.snapshot(trafficStart.Add(155 * time.Second))
	if len(buckets) != trafficBucketCount {
		t.Fatalf("桶数 = %d", len(buckets))
	}
	for i, bucket := range buckets {
		if want := trafficStart.Unix() + int64(i-trafficBucketCount+2)*trafficBucketSeconds; bucket.At != want {
			t.Fatalf("第 %d 个桶起点 = %d，期望 %d", i, bucket.At, want)
		}
	}
	// 跨桶的差值整笔记在读数所在的桶。
	if before, last := buckets[trafficBucketCount-2], buckets[trafficBucketCount-1]; before.Seconds != 0 || last.Upload != 80 || last.Seconds != 10 {
		t.Fatalf("跨桶 = %+v %+v", before, last)
	}
	// 一小时后同一个位置轮到新的桶，旧数据不能留下。
	for _, bucket := range recorder.snapshot(trafficStart.Add(155*time.Second + time.Hour)) {
		if bucket.Upload != 0 || bucket.Seconds != 0 {
			t.Fatalf("过期的桶还在: %+v", bucket)
		}
	}
}

func requestTraffic(t *testing.T, enabled bool, responses map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	server := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		body, ok := responses[request.URL.Path]
		if !ok {
			writeFakeDaeError(writer, http.StatusInternalServerError, "internal")
			return
		}
		_, _ = io.WriteString(writer, body)
	}))
	defer server.Close()
	router := http.NewServeMux()
	registerTrafficRoutes(router, daeapi.New(), &trafficRecorder{}, &mutableConfiguration{content: nodeGroupsConfig(server.URL, enabled)})
	return requestNodeGroups(router, http.MethodGet, "/api/v1/dae/traffic", "")
}

func TestTrafficEndpoint(t *testing.T) {
	const runtimePath, outboundsPath = "/api/v1/runtime", "/api/v1/runtime/outbounds"
	recorder := requestTraffic(t, true, map[string]string{
		runtimePath: `{"traffic":{"counter_since":"a","bytes":{"upload":"1","download":"2"},"rates":{"upload_bytes_per_second":"11","download_bytes_per_second":"22"}}}`,
		outboundsPath: `{"outbounds":[
			{"name":"direct","active_connections":0,"upload_bytes":"0","download_bytes":"0"},
			{"name":"proxy","active_connections":2,"upload_bytes":"400","download_bytes":"600"}]}`,
	})
	for _, want := range []string{
		`"bucketSeconds":150`, `"upload":0,"download":0,"seconds":0}`, `"rate":{"upload":11,"download":22}`,
		`"outbounds":[{"name":"proxy","active":2,"upload":400,"download":600},{"name":"direct","active":0,"upload":0,"download":0}]`,
	} {
		if recorder.Code != http.StatusOK || !strings.Contains(recorder.Body.String(), want) {
			t.Fatalf("status=%d，缺少 %s: %s", recorder.Code, want, recorder.Body.String())
		}
	}

	// 没有计数起点说明 dae 没给出流量计数，速度不能显示成零。
	recorder = requestTraffic(t, true, map[string]string{runtimePath: `{"traffic":{"counter_since":null}}`, outboundsPath: `{"outbounds":[]}`})
	if body := recorder.Body.String(); recorder.Code != http.StatusOK || !strings.Contains(body, `"rate":null,"outbounds":[]`) {
		t.Fatalf("status=%d body=%s", recorder.Code, body)
	}

	for name, test := range map[string]struct {
		enabled   bool
		responses map[string]string
		status    int
		code      string
	}{
		"API 没开":   {false, nil, http.StatusConflict, "dae_api_disabled"},
		"运行状态读取失败": {true, map[string]string{outboundsPath: `{}`}, http.StatusBadGateway, "dae_api_error"},
		"出站读取失败":   {true, map[string]string{runtimePath: `{}`}, http.StatusBadGateway, "dae_api_error"},
		"计数不是数字":   {true, map[string]string{runtimePath: `{"traffic":{"bytes":{"upload":"x"}}}`, outboundsPath: `{}`}, http.StatusBadGateway, "dae_api_error"},
	} {
		t.Run(name, func(t *testing.T) {
			recorder := requestTraffic(t, test.enabled, test.responses)
			if recorder.Code != test.status || errorCode(t, recorder) != test.code {
				t.Fatalf("status=%d body=%s", recorder.Code, recorder.Body.String())
			}
		})
	}
}
