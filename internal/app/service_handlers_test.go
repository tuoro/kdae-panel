package app

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/host"
)

type fakeRuntimeClient struct {
	state string
	err   error
	calls int
	delay time.Duration
}

func (c *fakeRuntimeClient) Runtime(ctx context.Context, _ daeconfig.APISettings) (daeapi.Runtime, error) {
	c.calls++
	if c.delay > 0 {
		select {
		case <-time.After(c.delay):
		case <-ctx.Done():
			return daeapi.Runtime{}, ctx.Err()
		}
	}
	return daeapi.Runtime{State: c.state}, c.err
}

func newServiceTestRouter(content string, hostService HostService, client serviceRuntimeClient) http.Handler {
	router := http.NewServeMux()
	registerServiceRoutes(router, stubDaeService{}, hostService, &mutableConfiguration{content: content}, client, &sync.Mutex{})
	return router
}

func serviceSuspended(t *testing.T, handler http.Handler) bool {
	t.Helper()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/service", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("读取服务状态失败: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
	var payload struct {
		Suspended bool `json:"suspended"`
	}
	if err := json.NewDecoder(recorder.Body).Decode(&payload); err != nil {
		t.Fatal(err)
	}
	return payload.Suspended
}

func suspendService(t *testing.T, handler http.Handler) {
	t.Helper()
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/service/actions/suspend", nil))
	if recorder.Code != http.StatusOK {
		t.Fatalf("暂停失败: status=%d body=%s", recorder.Code, recorder.Body.String())
	}
}

func TestServiceSuspendedFollowsDaeRuntimeState(t *testing.T) {
	hostService := &stubHostService{status: host.Status{ActiveState: "active", MainPID: 42}}
	client := &fakeRuntimeClient{state: "suspended"}
	handler := newServiceTestRouter(nativeEnabledConfig, hostService, client)
	// 面板重启后内存记录为空，dae 在命令行被暂停时仍应显示已暂停。
	if !serviceSuspended(t, handler) || client.calls != 1 {
		t.Fatalf("应采信 dae 报告的暂停状态，calls=%d", client.calls)
	}
	// dae 已由面板外恢复运行，面板里的旧暂停记录不能覆盖真实状态。
	suspendService(t, handler)
	client.state = "running"
	if serviceSuspended(t, handler) {
		t.Fatal("dae 报告 running 时不应继续显示已暂停")
	}
}

func TestServiceSuspendedFallsBackWhenRuntimeUnavailable(t *testing.T) {
	active := host.Status{ActiveState: "active", MainPID: 42}
	t.Run("API 未开启", func(t *testing.T) {
		client := &fakeRuntimeClient{state: "running"}
		handler := newServiceTestRouter("global { log_level: info }", &stubHostService{status: active}, client)
		suspendService(t, handler)
		if !serviceSuspended(t, handler) || client.calls != 0 {
			t.Fatalf("API 未开启时应退回面板记录，calls=%d", client.calls)
		}
	})
	t.Run("API 连不上", func(t *testing.T) {
		client := &fakeRuntimeClient{state: "suspended", err: context.DeadlineExceeded}
		handler := newServiceTestRouter(nativeEnabledConfig, &stubHostService{status: active}, client)
		suspendService(t, handler)
		if !serviceSuspended(t, handler) || client.calls != 1 {
			t.Fatalf("API 连不上时应退回面板记录，calls=%d", client.calls)
		}
	})
	t.Run("reloading 过渡态", func(t *testing.T) {
		client := &fakeRuntimeClient{state: "reloading"}
		handler := newServiceTestRouter(nativeEnabledConfig, &stubHostService{status: active}, client)
		suspendService(t, handler)
		if !serviceSuspended(t, handler) || client.calls != 1 {
			t.Fatalf("过渡态应退回面板记录，calls=%d", client.calls)
		}
	})
	t.Run("dae 停止后", func(t *testing.T) {
		client := &fakeRuntimeClient{state: "suspended"}
		hostService := &stubHostService{status: host.Status{ActiveState: "active", MainPID: 42}}
		handler := newServiceTestRouter(nativeEnabledConfig, hostService, client)
		suspendService(t, handler)
		hostService.status = host.Status{ActiveState: "inactive"}
		if serviceSuspended(t, handler) || client.calls != 0 {
			t.Fatalf("dae 停止后不问 API 且不应显示暂停，calls=%d", client.calls)
		}
	})
}

func TestServiceSuspendedTracksMainPID(t *testing.T) {
	disabled := "global { log_level: info }"
	run := func(t *testing.T, statuses ...host.Status) bool {
		t.Helper()
		hostService := &stubHostService{status: statuses[0]}
		handler := newServiceTestRouter(disabled, hostService, &fakeRuntimeClient{})
		suspendService(t, handler)
		suspended := true
		for _, status := range statuses {
			hostService.status = status
			suspended = serviceSuspended(t, handler)
		}
		return suspended
	}
	t.Run("reloading 期间读过一次，回到 active 后仍已暂停", func(t *testing.T) {
		if !run(t,
			host.Status{ActiveState: "active", MainPID: 42},
			host.Status{ActiveState: "reloading", MainPID: 42},
			host.Status{ActiveState: "active", MainPID: 42},
		) {
			t.Fatal("reloading 不应清掉面板的暂停记录")
		}
	})
	t.Run("停止后 MainPID 为 0 清掉暂停", func(t *testing.T) {
		if run(t,
			host.Status{ActiveState: "active", MainPID: 42},
			host.Status{ActiveState: "inactive", MainPID: 0},
		) {
			t.Fatal("停止后应清掉暂停记录")
		}
	})
	t.Run("重启换了 MainPID 清掉暂停", func(t *testing.T) {
		if run(t,
			host.Status{ActiveState: "active", MainPID: 42},
			host.Status{ActiveState: "active", MainPID: 43},
		) {
			t.Fatal("换 PID 后应清掉暂停记录")
		}
	})
}

func TestServiceSuspendedDoesNotWaitForSlowRuntime(t *testing.T) {
	client := &fakeRuntimeClient{state: "suspended", delay: 3 * time.Second}
	handler := newServiceTestRouter(nativeEnabledConfig,
		&stubHostService{status: host.Status{ActiveState: "active", MainPID: 42}}, client)
	started := time.Now()
	if serviceSuspended(t, handler) {
		t.Fatal("API 卡住时应退回面板记录，而不是等待结果")
	}
	if elapsed := time.Since(started); elapsed >= 2*time.Second {
		t.Fatalf("服务状态被卡住的 API 拖了 %v", elapsed)
	}
	if client.calls != 1 {
		t.Fatalf("calls = %d，期望 1", client.calls)
	}
}

// logQueryRecordingHost 记录日志接口收到的查询，用于断言 after/limit 的透传。
type logQueryRecordingHost struct {
	*stubHostService
	queries []host.LogQuery
}

func (h *logQueryRecordingHost) ReadLogs(ctx context.Context, query host.LogQuery) ([]host.LogEntry, error) {
	h.queries = append(h.queries, query)
	return h.stubHostService.ReadLogs(ctx, query)
}

func TestLogsEndpointPassesAfterAndLimit(t *testing.T) {
	hostService := &logQueryRecordingHost{stubHostService: &stubHostService{
		logs: []host.LogEntry{{Message: "started", Cursor: "s=abc;i=2"}},
	}}
	handler := newServiceTestRouter(nativeEnabledConfig, hostService, &fakeRuntimeClient{})

	for _, test := range []struct {
		name  string
		query string
		after string
		limit int
	}{
		{name: "默认读取最近 200 条", limit: 200},
		{name: "透传 after 与 limit", query: "?after=s%3Dabc%3Bi%3D2&limit=50", after: "s=abc;i=2", limit: 50},
		{name: "limit 夹到 500", query: "?limit=999999", limit: host.MaxLogLines},
	} {
		t.Run(test.name, func(t *testing.T) {
			hostService.queries = nil
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/logs"+test.query, nil))
			if recorder.Code != http.StatusOK {
				t.Fatalf("状态码 = %d，响应 = %s", recorder.Code, recorder.Body.String())
			}
			if len(hostService.queries) != 1 {
				t.Fatalf("ReadLogs 调用次数 = %d，期望 1", len(hostService.queries))
			}
			if query := hostService.queries[0]; query.After != test.after || query.Limit != test.limit {
				t.Fatalf("ReadLogs 查询 = %+v，期望 after=%q limit=%d", query, test.after, test.limit)
			}
			if test.after == "" {
				var entries []host.LogEntry
				if err := json.NewDecoder(recorder.Body).Decode(&entries); err != nil {
					t.Fatalf("解析日志响应失败: %v", err)
				}
				if len(entries) != 1 || entries[0].Cursor != "s=abc;i=2" {
					t.Fatalf("日志响应应带回游标: %+v", entries)
				}
			}
		})
	}
}

func TestLogsEndpointRejectsNonPositiveLimit(t *testing.T) {
	hostService := &logQueryRecordingHost{stubHostService: &stubHostService{}}
	handler := newServiceTestRouter(nativeEnabledConfig, hostService, &fakeRuntimeClient{})

	for _, query := range []string{"?limit=0", "?limit=-3", "?limit=abc"} {
		recorder := httptest.NewRecorder()
		handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/logs"+query, nil))
		if recorder.Code != http.StatusBadRequest {
			t.Fatalf("%s 状态码 = %d，响应 = %s", query, recorder.Code, recorder.Body.String())
		}
		var response struct {
			Error struct {
				Code string `json:"code"`
			} `json:"error"`
		}
		if err := json.NewDecoder(recorder.Body).Decode(&response); err != nil {
			t.Fatalf("解析响应失败: %v", err)
		}
		if response.Error.Code != "invalid_log_limit" {
			t.Fatalf("%s 错误码 = %q", query, response.Error.Code)
		}
	}
	if len(hostService.queries) != 0 {
		t.Fatalf("非法 limit 不应读取日志: %+v", hostService.queries)
	}
}

func TestLogsEndpointReportsLogsUnavailable(t *testing.T) {
	hostService := &logQueryRecordingHost{stubHostService: &stubHostService{logsErr: errors.New("journald 不可读")}}
	handler := newServiceTestRouter(nativeEnabledConfig, hostService, &fakeRuntimeClient{})

	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, httptest.NewRequest(http.MethodGet, "/api/v1/logs", nil))
	if recorder.Code != http.StatusServiceUnavailable {
		t.Fatalf("状态码 = %d，响应 = %s", recorder.Code, recorder.Body.String())
	}
	var response struct {
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	if err := json.NewDecoder(recorder.Body).Decode(&response); err != nil {
		t.Fatalf("解析响应失败: %v", err)
	}
	if response.Error.Code != "logs_unavailable" {
		t.Fatalf("错误码 = %q，期望 logs_unavailable", response.Error.Code)
	}
}
