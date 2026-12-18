package app

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/dae"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/host"
)

type recordingConfiguration struct {
	path    string
	content string
	saves   []string
	applied []bool
	saveErr error
}

func (c *recordingConfiguration) Read(context.Context) (configstore.Document, error) {
	return configstore.Document{Path: c.path, Content: c.content, Hash: "hash:" + c.content}, nil
}

func (c *recordingConfiguration) Save(_ context.Context, content, expectedHash string, apply bool) (configstore.SaveResult, error) {
	if c.saveErr != nil {
		return configstore.SaveResult{}, c.saveErr
	}
	if expectedHash != "hash:"+c.content {
		return configstore.SaveResult{}, configstore.ErrConflict
	}
	c.content = content
	c.saves, c.applied = append(c.saves, content), append(c.applied, apply)
	return configstore.SaveResult{Hash: "hash:" + content}, nil
}

// brittleHost 按配置内容决定 dae 能不能起来。
type brittleHost struct {
	stubHostService
	startable func() bool
	diesLater func() bool
}

func (h *brittleHost) restarts() int {
	count := 0
	for _, action := range h.actions {
		if action == host.ActionRestart {
			count++
		}
	}
	return count
}

func (h *brittleHost) Action(ctx context.Context, action host.Action) error {
	_ = h.stubHostService.Action(ctx, action)
	if action != host.ActionRestart {
		return nil
	}
	if h.diesLater != nil && h.diesLater() {
		h.status.ActiveState = "failed"
		return nil // systemctl 报告成功，dae 随后才退出
	}
	if h.startable != nil && !h.startable() {
		h.status.ActiveState = "failed"
		return errors.New("Job for dae.service failed")
	}
	h.status.ActiveState = "active"
	return nil
}

type enablerFixture struct {
	configuration *recordingConfiguration
	host          *brittleHost
	client        *fakeNativeClient
	busy          map[string]bool
	outline       dae.Outline
}

func newEnablerFixture(content string) *enablerFixture {
	return &enablerFixture{
		configuration: &recordingConfiguration{path: "/etc/dae/config.dae", content: content},
		host:          &brittleHost{stubHostService: stubHostService{status: host.Status{ActiveState: "active", MainPID: 42}}},
		client:        &fakeNativeClient{},
		busy:          map[string]bool{},
		outline:       dae.Outline{Structure: []dae.OutlineElement{{Mapping: "api"}}},
	}
}

func (f *enablerFixture) post(t *testing.T) (int, nativeAPIResult, string) {
	t.Helper()
	router := http.NewServeMux()
	registerNativeAPIRoutes(router, nativeAPIEnabler{
		dae: stubDaeService{outline: f.outline}, host: f.host, configuration: f.configuration, client: f.client,
		readyTimeout: 10 * time.Millisecond,
		listenFree: func(address string) error {
			if f.busy[address] {
				return errors.New("address already in use")
			}
			return nil
		},
	}, &sync.Mutex{})
	recorder := httptest.NewRecorder()
	router.ServeHTTP(recorder, httptest.NewRequest(http.MethodPost, "/api/v1/connections/native-api", nil))
	var result nativeAPIResult
	if recorder.Code == http.StatusOK {
		if err := json.Unmarshal(recorder.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
	}
	return recorder.Code, result, recorder.Body.String()
}

func TestEnableNativeAPIWritesConfigAndRestarts(t *testing.T) {
	fixture := newEnablerFixture("global { log_level: debug }\n")
	fixture.busy["127.0.0.1:9527"] = true
	code, result, body := fixture.post(t)
	if code != http.StatusOK || !result.Changed || !result.Restarted || !result.Reachable || result.Deferred {
		t.Fatalf("%d %s", code, body)
	}
	settings, found := daeconfig.API(fixture.configuration.content)
	if !found || !settings.Enabled || settings.Listen != "127.0.0.1:9528" || len(settings.Secret) < 32 {
		t.Errorf("应避开被占用的端口并生成密钥: %+v", settings)
	}
	if daeconfig.LogLevel(fixture.configuration.content) != "debug" {
		t.Error("不应改动日志级别")
	}
	// reload 读不到 api 段，必须是重启；保存时也不能顺带 reload。
	// dae 的单元限制 5 分钟内启动 5 次，重启前要先清计数，否则连恢复都会被拒绝。
	if !slices.Equal(fixture.host.actions, []host.Action{host.ActionResetFailed, host.ActionRestart}) || fixture.configuration.applied[0] {
		t.Errorf("应清计数后只重启一次: %v %v", fixture.host.actions, fixture.configuration.applied)
	}
	if strings.Contains(body, settings.Secret) {
		t.Error("响应不应带出密钥")
	}
}

func TestEnableNativeAPIRollsBackWhenDaeCannotStart(t *testing.T) {
	original := "global { log_level: info }\n"
	fixture := newEnablerFixture(original)
	fixture.host.startable = func() bool { return !strings.Contains(fixture.configuration.content, "api {") }
	code, _, body := fixture.post(t)
	if code != http.StatusBadGateway || !strings.Contains(body, "已恢复原配置并重新启动 dae") {
		t.Fatalf("%d %s", code, body)
	}
	if fixture.configuration.content != original || fixture.host.status.ActiveState != "active" || fixture.host.restarts() != 2 {
		t.Errorf("应恢复配置并让 dae 重新运行: %q %s %v", fixture.configuration.content, fixture.host.status.ActiveState, fixture.host.actions)
	}
	// 恢复之后 dae 还是起不来时，必须照实说。
	fixture = newEnablerFixture(original)
	fixture.host.startable = func() bool { return false }
	if _, _, body := fixture.post(t); !strings.Contains(body, "dae 仍未启动") {
		t.Errorf("应说明 dae 没在运行: %s", body)
	}
}

func TestEnableNativeAPIRollsBackWhenDaeExitsAfterReportingReady(t *testing.T) {
	original := "global { log_level: info }\n"
	fixture := newEnablerFixture(original)
	fixture.client.pingErr = errors.New("connection refused")
	fixture.host.diesLater = func() bool { return strings.Contains(fixture.configuration.content, "api {") }
	code, _, body := fixture.post(t)
	if code != http.StatusBadGateway || !strings.Contains(body, "启动后随即退出") || !strings.Contains(body, "已恢复原配置并重新启动 dae") {
		t.Fatalf("%d %s", code, body)
	}
	if fixture.configuration.content != original || fixture.host.status.ActiveState != "active" {
		t.Errorf("应恢复配置并让 dae 重新运行: %q %s", fixture.configuration.content, fixture.host.status.ActiveState)
	}
}

func TestEnableNativeAPIRefusesBeforeTouchingAnything(t *testing.T) {
	cases := []struct {
		name, code string
		prepare    func(*enablerFixture)
	}{
		{"旧版没有 API", "native_api_unsupported", func(f *enablerFixture) { f.outline = dae.Outline{} }},
		{"用户指定的端口被占用", "native_api_port_in_use", func(f *enablerFixture) {
			f.configuration.content = "api { enabled: false listen: '127.0.0.1:9600' }"
			f.busy["127.0.0.1:9600"] = true
		}},
		{"已开启但端口被别的程序占用", "native_api_port_in_use", func(f *enablerFixture) {
			f.configuration.content = nativeEnabledConfig
			f.client.pingErr = errors.New("dae API 返回 404")
			f.busy[daeconfig.DefaultAPIListen] = true
		}},
		{"配置没通过校验", "configuration_invalid", func(f *enablerFixture) {
			f.configuration.saveErr = &configstore.ValidationError{Cause: errors.New("unknown section")}
		}},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			fixture := newEnablerFixture("global { }")
			test.prepare(fixture)
			code, _, body := fixture.post(t)
			if code == http.StatusOK || !strings.Contains(body, test.code) {
				t.Fatalf("%d %s", code, body)
			}
			if len(fixture.host.actions) != 0 || len(fixture.configuration.saves) != 0 {
				t.Errorf("不应动配置或 dae: %v %v", fixture.host.actions, fixture.configuration.saves)
			}
		})
	}
}

func TestEnableNativeAPIWhenAlreadyDeclared(t *testing.T) {
	fixture := newEnablerFixture(nativeEnabledConfig)
	if code, result, body := fixture.post(t); code != http.StatusOK || result.Changed || result.Restarted || !result.Reachable {
		t.Fatalf("已经在用时不应再重启: %d %s", code, body)
	}
	if len(fixture.host.actions) != 0 {
		t.Fatalf("已经在用时不应再重启: %v", fixture.host.actions)
	}
	// 配置里开了、dae 还没重启：只补一次重启，不改配置。
	fixture.client.pingErr = errors.New("connection refused")
	code, result, body := fixture.post(t)
	if code != http.StatusOK || result.Changed || !result.Restarted || result.Reachable || len(fixture.configuration.saves) != 0 {
		t.Fatalf("%d %s", code, body)
	}
}

func TestEnableNativeAPIWhileDaeIsStopped(t *testing.T) {
	fixture := newEnablerFixture("global { }")
	fixture.host.status = host.Status{ActiveState: "inactive"}
	code, result, body := fixture.post(t)
	if code != http.StatusOK || !result.Changed || !result.Deferred || result.Restarted || len(fixture.host.actions) != 0 {
		t.Fatalf("停着的 dae 不应被启动: %d %s %v", code, body, fixture.host.actions)
	}
}
