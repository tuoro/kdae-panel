package app

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/netip"
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/configstore"
	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daediag"
	"github.com/tuoro/kdae-panel/internal/host"
)

const (
	// dae 启动后 API 几乎立刻可用；这段时间主要留给慢设备加载 Geo 与 eBPF。
	nativeAPIReadyTimeout = 20 * time.Second
	nativeAPIPollInterval = 500 * time.Millisecond
	// 默认端口被占用时往后试几个。
	nativeAPIPortAttempts = 20
)

type nativeAPIConfiguration interface {
	Read(context.Context) (configstore.Document, error)
	Save(ctx context.Context, content, expectedHash string, apply bool) (configstore.SaveResult, error)
}

// nativeAPIEnabler 在 dae 配置里开启 api 段并重启 dae。
type nativeAPIEnabler struct {
	dae           DaeService
	host          HostService
	configuration nativeAPIConfiguration
	client        connectionNativeClient
	// 测试替换：端口探测与等待就绪的时长。
	listenFree   func(address string) error
	readyTimeout time.Duration
}

type nativeAPIResult struct {
	// Changed 表示改过配置；Restarted 表示重启过 dae；Deferred 表示 dae 没在运行，下次启动生效。
	Changed   bool   `json:"changed"`
	Restarted bool   `json:"restarted"`
	Deferred  bool   `json:"deferred"`
	Reachable bool   `json:"reachable"`
	Message   string `json:"message"`
}

// nativeAPIError 是可以直接给用户看的失败原因。
type nativeAPIError struct {
	status  int
	code    string
	message string
}

func (err *nativeAPIError) Error() string { return err.message }

func registerNativeAPIRoutes(router *http.ServeMux, enabler nativeAPIEnabler, operations *sync.Mutex) {
	router.HandleFunc("POST /api/v1/connections/native-api", func(writer http.ResponseWriter, request *http.Request) {
		if enabler.host == nil || enabler.configuration == nil || enabler.dae == nil {
			writeAPIError(writer, http.StatusServiceUnavailable, "native_api_unavailable", "主机或配置服务尚未初始化")
			return
		}
		if !acquireOperation(writer, operations) {
			return
		}
		defer operations.Unlock()
		// 中途关掉页面也要走完：停在"配置已写入、dae 没起来"比多等几秒糟糕得多。
		result, err := enabler.enable(context.WithoutCancel(request.Context()))
		var failure *nativeAPIError
		switch {
		case err == nil:
			writeJSON(writer, http.StatusOK, result)
		case errors.As(err, &failure):
			writeAPIError(writer, failure.status, failure.code, failure.message)
		default:
			writeConfigurationError(writer, err)
		}
	})
}

func (e nativeAPIEnabler) enable(ctx context.Context) (nativeAPIResult, error) {
	document, err := e.configuration.Read(ctx)
	if err != nil {
		return nativeAPIResult{}, err
	}
	location := daeapi.Locate(document.Path, document.Content)
	if location.Settings.Enabled {
		return e.restartForExisting(ctx, location.Settings)
	}
	if location.Path != "" && location.Path != document.Path {
		return nativeAPIResult{}, &nativeAPIError{http.StatusConflict, "native_api_declared_elsewhere",
			fmt.Sprintf("api 段写在 %s 里，面板只改入口配置；请在那个文件里把 enabled 设为 true，再重启 dae", location.Path)}
	}
	outline, err := e.dae.Outline(ctx)
	if err != nil {
		return nativeAPIResult{}, &nativeAPIError{http.StatusBadGateway, "dae_unavailable", "读取 dae 支持的配置项失败: " + err.Error()}
	}
	if !outlineHasAPI(outline) {
		return nativeAPIResult{}, &nativeAPIError{http.StatusConflict, "native_api_unsupported",
			"当前 dae 版本没有 API；请先升级到官方 v2.1.2 或 2026-11-26 之后的 kdae"}
	}

	listen, err := e.chooseListen(location)
	if err != nil {
		return nativeAPIResult{}, err
	}
	secret, err := newNativeAPISecret()
	if err != nil {
		return nativeAPIResult{}, err
	}
	content, err := daeconfig.EnableAPI(document.Content, listen, secret)
	if err != nil {
		return nativeAPIResult{}, err
	}
	status, err := e.host.Status(ctx)
	if err != nil {
		return nativeAPIResult{}, &nativeAPIError{http.StatusServiceUnavailable, "service_status_unavailable", err.Error()}
	}
	// 不走 reload：api 段只在启动时读取，reload 会保留原来的监听状态。
	saved, err := e.configuration.Save(ctx, content, document.Hash, false)
	if err != nil {
		return nativeAPIResult{}, err
	}
	if status.ActiveState != "active" {
		return nativeAPIResult{Changed: true, Deferred: true, Message: "API 已写入配置，dae 下次启动后生效"}, nil
	}
	if err := e.restart(ctx); err != nil {
		return nativeAPIResult{}, e.rollback(ctx, document.Content, saved.Hash, err)
	}
	settings, _ := daeconfig.API(content)
	reachable, err := e.waitReady(ctx, settings)
	if err != nil {
		return nativeAPIResult{}, e.rollback(ctx, document.Content, saved.Hash, err)
	}
	return nativeAPIResult{Changed: true, Restarted: true, Reachable: reachable, Message: restartedMessage(reachable)}, nil
}

// restartForExisting 处理配置里已经开启的情况：能连上就什么都不用做，连不上才需要重启。
func (e nativeAPIEnabler) restartForExisting(ctx context.Context, settings daeconfig.APISettings) (nativeAPIResult, error) {
	pingErr := e.client.Ping(ctx, settings)
	if pingErr == nil {
		return nativeAPIResult{Reachable: true, Message: "API 已经在使用"}, nil
	}
	status, err := e.host.Status(ctx)
	if err != nil {
		return nativeAPIResult{}, &nativeAPIError{http.StatusServiceUnavailable, "service_status_unavailable", err.Error()}
	}
	if status.ActiveState != "active" {
		return nativeAPIResult{Deferred: true, Message: "配置里已经开启 API，dae 启动后生效"}, nil
	}
	// 端口被别的程序占着时 dae 会拒绝启动，重启等于把代理弄断，先挡下来。
	// 占着端口的就是 dae 自己（只是密钥还没更新）时不算。
	if !daeapi.SecretRejected(pingErr) {
		if err := e.checkListen(settings.Listen); err != nil {
			return nativeAPIResult{}, err
		}
	}
	if err := e.restart(ctx); err != nil {
		return nativeAPIResult{}, &nativeAPIError{http.StatusBadGateway, "service_action_failed", err.Error()}
	}
	reachable, err := e.waitReady(ctx, settings)
	if err != nil {
		return nativeAPIResult{}, &nativeAPIError{http.StatusBadGateway, "service_action_failed", err.Error()}
	}
	return nativeAPIResult{Restarted: true, Reachable: reachable, Message: restartedMessage(reachable)}, nil
}

func restartedMessage(reachable bool) string {
	if reachable {
		return "API 已开启，连接记录不再依赖日志级别"
	}
	return "dae 已重启，但 API 还没有响应；稍后刷新页面，仍不可用时请查看运行日志"
}

// chooseListen 用户写过监听地址就沿用；否则从默认端口起找一个空闲的。
func (e nativeAPIEnabler) chooseListen(location daeapi.Location) (string, error) {
	if location.Path != "" {
		return location.Settings.Listen, e.checkListen(location.Settings.Listen)
	}
	base := netip.MustParseAddrPort(daeconfig.DefaultAPIListen)
	for offset := uint16(0); offset < nativeAPIPortAttempts; offset++ {
		candidate := netip.AddrPortFrom(base.Addr(), base.Port()+offset).String()
		if e.probeListen(candidate) == nil {
			return candidate, nil
		}
	}
	return "", &nativeAPIError{http.StatusConflict, "native_api_port_in_use",
		fmt.Sprintf("本机 %d 到 %d 端口都被占用，无法开启 API", base.Port(), base.Port()+nativeAPIPortAttempts-1)}
}

func (e nativeAPIEnabler) checkListen(listen string) error {
	if err := e.probeListen(listen); err != nil {
		return &nativeAPIError{http.StatusConflict, "native_api_port_in_use",
			fmt.Sprintf("api.listen 指定的 %s 不可用（%v）。dae 遇到这种情况会启动失败，已取消操作；请先换一个端口", listen, err)}
	}
	return nil
}

func (e nativeAPIEnabler) probeListen(address string) error {
	if e.listenFree != nil {
		return e.listenFree(address)
	}
	listener, err := net.Listen("tcp", address)
	if err != nil {
		return err
	}
	return listener.Close()
}

// restart 重启 dae，并在失败时从日志里找出更具体的原因。
func (e nativeAPIEnabler) restart(ctx context.Context) error {
	startedAt := time.Now().UTC()
	// 清不掉计数也继续：没到上限时照样能启动，到了上限由下面的重启报错。
	_ = e.host.Action(ctx, host.ActionResetFailed)
	if err := e.host.Action(ctx, host.ActionRestart); err != nil {
		return e.explain(ctx, err, startedAt)
	}
	return nil
}

func (e nativeAPIEnabler) explain(ctx context.Context, err error, since time.Time) error {
	if entries, logErr := e.host.ReadLogs(ctx, host.LogQuery{Limit: 80}); logErr == nil {
		return daediag.ExplainGeoFailure(err, entries, since)
	}
	return err
}

// rollback 恢复开启前的配置并再启动一次 dae，返回给用户看的错误。
func (e nativeAPIEnabler) rollback(ctx context.Context, content, currentHash string, cause error) error {
	failure := &nativeAPIError{status: http.StatusBadGateway, code: "native_api_restart_failed"}
	if _, err := e.configuration.Save(ctx, content, currentHash, false); err != nil {
		failure.message = fmt.Sprintf("开启 API 后 dae 没能启动：%v；恢复原配置也失败：%v", cause, err)
		return failure
	}
	err := e.restart(ctx)
	if err == nil {
		time.Sleep(nativeAPIPollInterval)
		if status, statusErr := e.host.Status(ctx); statusErr == nil && status.ActiveState != "active" {
			err = fmt.Errorf("状态为 %s/%s", status.ActiveState, status.SubState)
		}
	}
	if err != nil {
		failure.message = fmt.Sprintf("开启 API 后 dae 没能启动：%v；已恢复原配置，但 dae 仍未启动：%v", cause, err)
		return failure
	}
	failure.message = fmt.Sprintf("开启 API 后 dae 没能启动，已恢复原配置并重新启动 dae：%v", cause)
	return failure
}

// waitReady 等 API 可用。dae 先向 systemd 报告启动完成，之后才建立 API 监听，失败时
// 再退出：systemctl 报告成功不等于真的起来了，所以等待期间要一直看着服务状态。
func (e nativeAPIEnabler) waitReady(ctx context.Context, settings daeconfig.APISettings) (bool, error) {
	timeout := e.readyTimeout
	if timeout <= 0 {
		timeout = nativeAPIReadyTimeout
	}
	startedAt := time.Now().UTC()
	deadline := time.After(timeout)
	for {
		if e.client.Ping(ctx, settings) == nil {
			return true, nil
		}
		if status, err := e.host.Status(ctx); err == nil && (status.ActiveState == "failed" || status.ActiveState == "inactive") {
			return false, e.explain(ctx, fmt.Errorf("dae 启动后随即退出（%s/%s），原因见运行日志", status.ActiveState, status.SubState), startedAt)
		}
		select {
		case <-deadline:
			return false, nil
		case <-time.After(nativeAPIPollInterval):
		}
	}
}

func newNativeAPISecret() (string, error) {
	content := make([]byte, 24)
	if _, err := rand.Read(content); err != nil {
		return "", fmt.Errorf("生成 API 密钥: %w", err)
	}
	return hex.EncodeToString(content), nil
}
