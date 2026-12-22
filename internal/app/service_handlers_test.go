package app

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/host"
)

type fakeRuntimeClient struct {
	state string
	err   error
	calls int
	delay time.Duration
}

func (c *fakeRuntimeClient) RuntimeState(ctx context.Context, _ daeconfig.APISettings) (string, error) {
	c.calls++
	if c.delay > 0 {
		select {
		case <-time.After(c.delay):
		case <-ctx.Done():
			return "", ctx.Err()
		}
	}
	return c.state, c.err
}

func newServiceTestRouter(content string, hostService *stubHostService, client serviceRuntimeClient) http.Handler {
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
	t.Run("dae 未运行", func(t *testing.T) {
		client := &fakeRuntimeClient{state: "suspended"}
		handler := newServiceTestRouter(nativeEnabledConfig,
			&stubHostService{status: host.Status{ActiveState: "inactive"}}, client)
		suspendService(t, handler)
		if serviceSuspended(t, handler) || client.calls != 0 {
			t.Fatalf("dae 未运行时不问 API 且不应显示暂停，calls=%d", client.calls)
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
