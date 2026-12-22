// Package daeinstall 把选定版本的 dae 可执行文件安装到位。
//
// 安装是一个带回滚的事务，顺序刻意如此：
//
//	下载并校验 sha256 → 写入同目录暂存文件 → 用暂存的新二进制跑 --version
//	→ 用它 validate 现有配置 → 备份当前二进制 → 原子替换
//	→ 若服务原本运行则重启并确认稳定；否则保持未运行。
//
// 先验证再替换，是为了让"新版本根本跑不起来"或"新版本不认现有配置"这两类
// 问题在磁盘被改动之前就暴露出来。
package daeinstall

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/tuoro/kdae-panel/internal/atomicfile"
	"github.com/tuoro/kdae-panel/internal/dae"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daediag"
	"github.com/tuoro/kdae-panel/internal/geodata"
	"github.com/tuoro/kdae-panel/internal/host"
	"github.com/tuoro/kdae-panel/internal/upstream"
)

const (
	binaryMode      = 0o755
	probeTimeout    = 60 * time.Second
	restartTimeout  = 150 * time.Second
	restartAttempts = 3
	// 重启后需要连续观察一段时间:dae validate 不加载 eBPF,能通过自检的版本
	// 仍可能在真正挂载 eBPF 时崩掉,只查一次状态会把这种失败当成成功。
	healthWindow   = 10 * time.Second
	healthInterval = time.Second
)

// Probe 用某个具体路径上的 dae 可执行文件做验证。
type Probe interface {
	Inspect(ctx context.Context) dae.Report
	Validate(ctx context.Context, configPath string) error
}

// ProbeFactory 为给定路径构造探针，便于测试注入。
type ProbeFactory func(binaryPath string) Probe

// ServiceController 控制 dae 的 systemd 单元。
type ServiceController interface {
	Action(ctx context.Context, action host.Action) error
	Status(ctx context.Context) (host.Status, error)
}

// Fetcher 取回并校验指定资产，返回发布包内的全部可用物料。
type Fetcher interface {
	List(ctx context.Context, source upstream.Source, limit int) ([]upstream.Version, error)
	Resolve(ctx context.Context, source upstream.Source, ref string, platform upstream.Platform) (upstream.Asset, error)
	FetchBinary(ctx context.Context, asset upstream.Asset) ([]byte, error)
	FetchBundle(ctx context.Context, asset upstream.Asset) (upstream.Bundle, error)
}

// State 记录当前装的是哪个版本。
// dae --version 对 CI 构建往往无法区分 commit，因此以面板自己的记录为准，
// 同时保存二进制摘要，用于发现外部手动替换。
type State struct {
	Source upstream.Source `json:"source,omitempty"`
	Ref    string          `json:"ref,omitempty"`
	Label  string          `json:"label,omitempty"`
	// Platform 是安装时实际下载到的资产变体，不是本机首选变体。
	Platform    string    `json:"platform,omitempty"`
	Version     string    `json:"version,omitempty"`
	InstalledAt time.Time `json:"installedAt,omitempty"`
	SHA256      string    `json:"sha256,omitempty"`
}

// Status 是对外暴露的安装状态。
// 磁盘上是什么、面板以为装了什么、服务是否跑得起来，是三件独立的事，
// 出问题时必须分别可见，不能糅成一个"版本"字段。
type Status struct {
	// BinaryPath 是 systemd 单元实际启动的可执行文件，也是替换的目标。
	BinaryPath string `json:"binaryPath,omitempty"`
	// Platform 保留为首选资产标识，兼容旧客户端。
	Platform          string `json:"platform"`
	Architecture      string `json:"architecture"`
	PreferredPlatform string `json:"preferredPlatform"`
	// Ready 为假表示还不具备安装条件，Problem 说明原因。
	Ready bool `json:"ready"`
	// Present 为假表示目标路径上没有可执行文件。
	Present bool `json:"present"`
	// Version 是对磁盘上那个二进制实际探测到的版本。
	Version string `json:"version,omitempty"`
	Managed *State `json:"managed,omitempty"`
	// Drifted 为真表示磁盘上的二进制不是面板装的那个（被外部替换过）。
	Drifted bool `json:"drifted,omitempty"`
	// RollbackAvailable 为真表示存在可回滚的上一版本。
	RollbackAvailable bool `json:"rollbackAvailable"`
	// ServiceActive 反映替换后服务是否真的在跑。
	ServiceActive bool `json:"serviceActive"`
	// Warnings 是不阻断安装但用户应当知道的问题，如缺少 geo 数据文件。
	Warnings []string `json:"warnings,omitempty"`
	Problem  string   `json:"problem,omitempty"`
}

// Compatibility 是目标二进制对当前机器与配置的只读预检结果。
// 预检只执行公开命令，不替换二进制，也不触碰服务状态。
type Compatibility struct {
	Compatible          bool     `json:"compatible"`
	Version             string   `json:"version,omitempty"`
	OutlineSupported    bool     `json:"outlineSupported"`
	ConfigPresent       bool     `json:"configPresent"`
	UnsupportedFeatures []string `json:"unsupportedFeatures,omitempty"`
	ValidationError     string   `json:"validationError,omitempty"`
	Problem             string   `json:"problem,omitempty"`
}

type Installer struct {
	binaryPath  string
	configPath  string
	statePath   string
	backupPath  string
	serviceName string
	cache       *versionCache
	// unitDir 是 systemd 单元的落地目录，留空即用系统默认，测试会覆盖它。
	unitDir string
	// geoSearchDirs 只供卸载测试把搜索范围收进临时目录；生产环境留空，
	// 始终使用 dae 的真实 geo 搜索顺序。
	geoSearchDirs []string
	fetcher       Fetcher
	newProbe      ProbeFactory
	service       ServiceController
	logger        *slog.Logger
	// health/interval 是重启后的健康观察窗口与采样间隔，测试会调短它们。
	health   time.Duration
	interval time.Duration
}

type Options struct {
	BinaryPath  string
	ConfigPath  string
	StatePath   string
	ServiceName string
	Fetcher     Fetcher
	NewProbe    ProbeFactory
	Service     ServiceController
	Logger      *slog.Logger
}

func New(options Options) (*Installer, error) {
	if options.BinaryPath == "" {
		return nil, errors.New("dae 可执行文件路径不能为空")
	}
	if options.StatePath == "" {
		return nil, errors.New("安装状态文件路径不能为空")
	}
	if options.Fetcher == nil {
		return nil, errors.New("上游取回器不能为空")
	}
	if options.Service == nil {
		return nil, errors.New("服务控制器不能为空")
	}
	binaryPath, err := resolveBinaryPath(options.BinaryPath)
	if err != nil {
		return nil, fmt.Errorf("解析 dae 路径: %w", err)
	}
	newProbe := options.NewProbe
	if newProbe == nil {
		newProbe = func(path string) Probe { return dae.NewClient(path) }
	}
	logger := options.Logger
	if logger == nil {
		logger = slog.Default()
	}
	return &Installer{
		binaryPath:  binaryPath,
		configPath:  options.ConfigPath,
		statePath:   options.StatePath,
		backupPath:  options.StatePath + ".previous-dae",
		serviceName: options.ServiceName,
		cache:       newVersionCache(options.StatePath),
		fetcher:     options.Fetcher,
		newProbe:    newProbe,
		service:     options.Service,
		logger:      logger,
		health:      healthWindow,
		interval:    healthInterval,
	}, nil
}

// resolveBinaryPath 把配置里的 dae 路径解析成绝对路径。
//
// 默认值是裸名 "dae"，靠 PATH 查找即可满足探测。但首次安装要往这个路径写文件，
// 而 filepath.Abs 会把裸名解析成进程 cwd 下的位置——systemd 启动的面板 cwd 是
// 根目录，于是预检会一本正经地建议把 / 加进 ReadWritePaths，安装则把 dae 装到
// /dae。裸名必须先按 PATH 查，查不到再退回约定俗成的 /usr/bin。
func resolveBinaryPath(configured string) (string, error) {
	if configured != filepath.Base(configured) {
		return filepath.Abs(configured)
	}
	if found, err := exec.LookPath(configured); err == nil {
		return filepath.Abs(found)
	}
	return filepath.Join("/usr/bin", configured), nil
}

func (i *Installer) Versions(ctx context.Context, source upstream.Source, limit int) ([]Version, error) {
	platform, err := upstream.DetectPlatform()
	if err != nil {
		return nil, err
	}
	cached, cacheErr := i.cache.list(source, platform.Name)
	if cacheErr != nil {
		i.logger.Warn("读取 dae 本地版本列表时跳过了无效条目", "error", cacheErr)
	}
	remote, upstreamErr := i.fetcher.List(ctx, source, limit)
	if upstreamErr != nil && len(cached) == 0 {
		return nil, upstreamErr
	}
	if upstreamErr != nil {
		i.logger.Warn("上游版本列表不可用，仅返回本地版本", "source", source, "error", upstreamErr)
	}

	versions := make([]Version, 0, len(remote)+len(cached))
	byRef := make(map[string]int, len(remote))
	for _, item := range remote {
		byRef[item.Ref] = len(versions)
		versions = append(versions, Version{Version: item})
	}
	for _, item := range cached {
		cachedAt := item.CachedAt
		if index, exists := byRef[item.Ref]; exists {
			versions[index].Cached = true
			versions[index].CachedAt = &cachedAt
			versions[index].CachedBytes = item.Size
			// 上游产物即使已经过期，本地副本仍可安装。
			versions[index].Installable = true
			continue
		}
		description := "仅保留在本机"
		if upstreamErr != nil {
			description = "上游暂不可用，仅显示本机缓存"
		}
		versions = append(versions, Version{
			Version: upstream.Version{
				Source:      item.Source,
				Ref:         item.Ref,
				Label:       item.Label,
				Description: description,
				PublishedAt: item.CachedAt,
				Installable: true,
			},
			Cached:      true,
			CachedOnly:  true,
			CachedAt:    &cachedAt,
			CachedBytes: item.Size,
		})
	}
	return versions, nil
}

// target 以 systemd 单元实际启动的可执行文件为准。
//
// 这一点至关重要：配置项 KDAE_PANEL_DAE_BINARY 只用于探测，若它与单元的
// ExecStart 不是同一个文件，替换它不会影响真正运行的进程——事务会全绿，
// 而 dae 仍跑着旧二进制。宁可拒绝安装，也不做这种静默的假成功。
func (i *Installer) target(ctx context.Context) (string, bool, error) {
	status, err := i.service.Status(ctx)
	if err != nil {
		return "", false, fmt.Errorf("读取 dae 服务状态失败，无法确定要替换哪个文件：%w", err)
	}
	if status.ExecStartPath == "" {
		return "", false, errors.New("dae 尚未作为 systemd 服务安装，面板只能升级或切换已有的 dae")
	}
	path, err := filepath.Abs(status.ExecStartPath)
	if err != nil {
		return "", false, fmt.Errorf("解析服务启动路径 %q: %w", status.ExecStartPath, err)
	}
	return path, status.ActiveState == "active", nil
}

func (i *Installer) Status(ctx context.Context) Status {
	platform, platformErr := upstream.DetectPlatform()
	status := Status{
		Platform:          platform.Name,
		Architecture:      platform.Architecture,
		PreferredPlatform: platform.Name,
	}
	if platformErr != nil {
		status.Problem = platformErr.Error()
		return status
	}
	if _, err := os.Stat(i.backupPath); err == nil {
		status.RollbackAvailable = true
	}

	target, active, err := i.target(ctx)
	if err != nil {
		status.Problem = err.Error()
		return status
	}
	status.BinaryPath = target
	status.ServiceActive = active

	digest, err := i.fileDigest(target)
	if err != nil {
		if os.IsNotExist(err) {
			status.Problem = fmt.Sprintf("服务指向的 %s 不存在", target)
		} else {
			status.Problem = err.Error()
		}
		return status
	}
	status.Present = true
	status.Ready = true
	// 备份与磁盘上完全相同时，回滚是个空操作，不该在界面上亮出按钮。
	if status.RollbackAvailable {
		if backup, err := i.fileDigest(i.backupPath); err == nil && backup == digest {
			status.RollbackAvailable = false
		}
	}

	if report := i.newProbe(target).Inspect(ctx); report.Available {
		status.Version = report.Version
	} else {
		status.Problem = report.Problem
	}
	if state, err := i.readState(); err == nil && state != nil {
		status.Managed = state
		status.Drifted = state.SHA256 != "" && state.SHA256 != digest
	}
	if i.binaryPath != target {
		status.Warnings = append(status.Warnings, fmt.Sprintf(
			"面板配置的 dae 路径是 %s，而服务实际启动的是 %s；安装会替换后者", i.binaryPath, target))
	}
	// 暂存备份只在事务进行中存在，结算时必然被提升或删除。它还留在磁盘上，
	// 说明上一次安装是被打断的（面板重启、进程被杀），当时磁盘处于哪一步无从
	// 得知，必须让用户自己核对版本，而不是假装什么都没发生。
	if _, err := os.Stat(i.pendingBackupPath()); err == nil {
		status.Warnings = append(status.Warnings,
			"发现上一次安装留下的暂存备份，说明它在中途被打断；请核对上面的运行版本是否符合预期")
	}
	status.Warnings = append(status.Warnings, i.geoWarnings(ctx)...)
	return status
}

// InstalledState 返回面板记录的当前 dae 安装来源。它只读取小型账本，不重新
// 探测或散列二进制；消费方若据此选择兼容策略，还应与运行中二进制的版本核对。
func (i *Installer) InstalledState() (*State, error) {
	return i.readState()
}

// geoSearchPath 取回 dae 查找 geo 数据文件的顺序。
// 顺序本身由 geodata 包定义，这里只补上本机的环境变量——两处各写一份的话，
// 早晚会出现"安装认为已就位、更新却写去了别处"这种自相矛盾。
func (i *Installer) geoSearchPath(ctx context.Context) []string {
	var environment map[string]string
	if status, err := i.service.Status(ctx); err == nil {
		environment = status.Environment
	}
	return geodata.SearchPath(i.configPath, environment)
}

// geoWarnings 检查 dae 运行所需的 geo 数据文件。
func (i *Installer) geoWarnings(ctx context.Context) []string {
	if warning := geodata.MissingWarning(i.geoSearchPath(ctx)); warning != "" {
		return []string{warning}
	}
	return nil
}

// Acquire 优先读取并重新校验本地版本；requireBundle 为真时仍取完整发布包，
// 因为首次安装还需要服务单元、种子配置与 geo，而缓存只保留可执行文件。
func (i *Installer) Acquire(ctx context.Context, source upstream.Source, ref, label string,
	requireBundle bool) (upstream.Bundle, bool, error) {
	platform, err := upstream.DetectPlatform()
	if err != nil {
		return upstream.Bundle{}, false, err
	}
	if !requireBundle {
		content, metadata, err := i.cache.load(source, ref, platform.Name)
		switch {
		case err == nil:
			i.logger.Info("使用已校验的 dae 本地版本", "source", source, "ref", ref,
				"cached_at", metadata.CachedAt, "bytes", len(content))
			return upstream.Bundle{Platform: metadata.AssetPlatform, Binary: content}, true, nil
		case errors.Is(err, ErrCachedVersionNotFound):
		case errors.Is(err, errInvalidVersionCache):
			i.logger.Warn("dae 本地版本已损坏，将重新下载", "source", source, "ref", ref, "error", err)
			if removeErr := i.cache.discardInvalid(source, ref, platform.Name); removeErr != nil {
				i.logger.Warn("清理损坏的 dae 本地版本失败", "source", source, "ref", ref, "error", removeErr)
			}
		default:
			return upstream.Bundle{}, false, fmt.Errorf("读取 dae 本地版本: %w", err)
		}
	}
	asset, err := i.fetcher.Resolve(ctx, source, ref, platform)
	if err != nil {
		return upstream.Bundle{}, false, err
	}
	var bundle upstream.Bundle
	if requireBundle {
		bundle, err = i.fetcher.FetchBundle(ctx, asset)
	} else {
		bundle.Binary, err = i.fetcher.FetchBinary(ctx, asset)
	}
	if err != nil {
		return upstream.Bundle{}, false, err
	}
	bundle.Platform = asset.Platform
	if err := i.cache.store(source, ref, label, platform.Name, asset.Platform, bundle.Binary); err != nil {
		return upstream.Bundle{}, false, fmt.Errorf("保存 dae 本地版本: %w", err)
	}
	i.logger.Info("已取得并校验 dae 发布包",
		"source", source, "ref", ref, "asset", asset.Filename, "bytes", len(bundle.Binary))
	return bundle, false, nil
}

// DeleteCached 删除指定版本的本地副本，不触碰当前运行文件与事务回滚点。
// 当前安装账本引用的版本必须保留；即使有人绕过前端直接调用 API，也不能删除。
func (i *Installer) DeleteCached(source upstream.Source, ref string) error {
	platform, err := upstream.DetectPlatform()
	if err != nil {
		return err
	}
	state, err := i.readState()
	if err != nil {
		return fmt.Errorf("读取当前 dae 版本: %w", err)
	}
	if state != nil && state.Source == source && state.Ref == ref {
		return ErrCachedVersionInUse
	}
	return i.cache.delete(source, ref, platform.Name)
}

func (i *Installer) unsupportedDNSRequestMatchers(report dae.Report) ([]string, bool, error) {
	content, err := os.ReadFile(i.configPath)
	if err != nil {
		return nil, false, fmt.Errorf("读取当前配置以检查版本兼容性: %w", err)
	}
	used := daeconfig.DNSRequestMatchers(string(content))
	if len(used) == 0 {
		return nil, true, nil
	}

	var supported []string
	known := false
	if report.Outline != nil {
		supported, known = dae.DNSRequestMatchers(*report.Outline)
	}
	available := make(map[string]bool, len(supported))
	for _, matcher := range supported {
		available[matcher] = true
	}
	unsupported := make([]string, 0, len(used))
	for _, matcher := range used {
		if !available[matcher] {
			unsupported = append(unsupported, matcher)
		}
	}
	return unsupported, known, nil
}

func dnsMatcherFeatures(matchers []string) []string {
	features := make([]string, len(matchers))
	for index, matcher := range matchers {
		features[index] = "dns.routing.request " + matcher + "()"
	}
	return features
}

func dnsMatcherCompatibilityProblem(matchers []string, known bool) string {
	functions := make([]string, len(matchers))
	for index, matcher := range matchers {
		functions[index] = matcher + "()"
	}
	if !known {
		return "目标版本未在配置结构中声明支持 DNS 内部选择器 " + strings.Join(functions, "、")
	}
	return "目标版本不支持当前配置使用的 DNS 内部选择器 " + strings.Join(functions, "、")
}

// Preflight 用目标版本执行 --version、export outline 与 validate，但不安装它。
// binary 已由 Acquire 完成来源校验；这里仍检查 ELF，防止缓存或解包契约回归。
func (i *Installer) Preflight(ctx context.Context, binary []byte) (Compatibility, error) {
	result := Compatibility{}
	if err := assertELF(binary); err != nil {
		result.Problem = err.Error()
		return result, nil
	}
	directory := filepath.Dir(i.binaryPath)
	if target, _, err := i.target(ctx); err == nil {
		directory = filepath.Dir(target)
	}
	staged, cleanup, err := atomicfile.Stage(directory, binary, binaryMode)
	if err != nil {
		return result, fmt.Errorf("暂存待预检的 dae: %w", err)
	}
	defer cleanup()

	probeCtx, cancelProbe := context.WithTimeout(ctx, probeTimeout)
	report := i.newProbe(staged).Inspect(probeCtx)
	cancelProbe()
	result.Version = report.Version
	result.OutlineSupported = report.OutlineSupported
	if !report.Available {
		result.Problem = report.Problem
		if result.Problem == "" {
			result.Problem = "目标版本无法在当前机器上运行"
		}
		return result, nil
	}

	if i.configPath == "" {
		result.Compatible = true
		return result, nil
	}
	if _, err := os.Stat(i.configPath); err != nil {
		if os.IsNotExist(err) {
			result.Compatible = true
			return result, nil
		}
		return result, fmt.Errorf("读取当前配置状态: %w", err)
	}
	result.ConfigPresent = true
	unsupported, known, err := i.unsupportedDNSRequestMatchers(report)
	if err != nil {
		return result, err
	}
	if len(unsupported) > 0 {
		result.UnsupportedFeatures = dnsMatcherFeatures(unsupported)
		result.Problem = dnsMatcherCompatibilityProblem(unsupported, known)
		return result, nil
	}
	validateCtx, cancelValidate := context.WithTimeout(ctx, probeTimeout)
	err = i.newProbe(staged).Validate(validateCtx, i.configPath)
	cancelValidate()
	if err != nil {
		result.ValidationError = err.Error()
		return result, nil
	}
	result.Compatible = true
	return result, nil
}

// Install 把已下载的内容装上去。调用方应在持有全局控制锁时调用它。
func (i *Installer) Install(ctx context.Context, binary []byte, source upstream.Source, ref, label, platform string) (Status, error) {
	return i.applyBinary(ctx, binary, &State{
		Source:      source,
		Ref:         ref,
		Label:       label,
		Platform:    platform,
		InstalledAt: nowUTC(),
		SHA256:      digestBytes(binary),
	})
}

func nowUTC() time.Time {
	return time.Now().UTC()
}

// Rollback 恢复上一次安装前备份的二进制。
func (i *Installer) Rollback(ctx context.Context) (Status, error) {
	binary, err := os.ReadFile(i.backupPath)
	if err != nil {
		if os.IsNotExist(err) {
			return Status{}, errors.New("没有可回滚的上一版本")
		}
		return Status{}, fmt.Errorf("读取备份的 dae: %w", err)
	}
	previous, _ := i.readPreviousState()
	if previous == nil {
		previous = &State{}
	}
	previous.InstalledAt = time.Now().UTC()
	previous.SHA256 = digestBytes(binary)
	return i.applyBinary(ctx, binary, previous)
}

// applyBinary 是共用的替换事务：验证 → 备份 → 替换；服务原本运行时再重启并在失败时回滚。
func (i *Installer) applyBinary(ctx context.Context, binary []byte, state *State) (Status, error) {
	// 这些字节马上就要以 root 落到 ExecStart 指向的位置并被执行。
	// 首次安装会做这项检查，升级同样不能少：上游若改了打包方式，
	// 按条目名挑出来的可能根本不是可执行文件。
	if err := assertELF(binary); err != nil {
		return Status{}, err
	}
	target, wasActive, err := i.target(ctx)
	if err != nil {
		return Status{}, err
	}
	// 只升级或切换已有安装：目标不存在时不去猜该往哪装，也不代为创建 dae 服务。
	info, err := os.Stat(target)
	if err != nil {
		if os.IsNotExist(err) {
			return Status{}, fmt.Errorf("服务指向的 %s 不存在，请先用官方安装器完成 dae 的首次安装", target)
		}
		return Status{}, err
	}
	// ExecStart 来自系统上的服务单元。若它指向的不是 dae，覆盖它就是在破坏
	// 一个无关的程序，因此宁可拒绝也不猜。
	if !info.Mode().IsRegular() {
		return Status{}, fmt.Errorf("服务指向的 %s 不是普通文件，拒绝替换", target)
	}
	if filepath.Base(target) != upstream.BinaryName {
		return Status{}, fmt.Errorf("服务启动的是 %s，文件名不是 %s，为避免覆盖无关程序已拒绝替换",
			target, upstream.BinaryName)
	}
	// 文件名可以骗人：ExecStart 完全可能指向一个名叫 dae 的启动包装脚本。
	// 覆盖它会毁掉运维的包装，而 dae 仍带着原参数起来，事务全绿却已经出错。
	if err := assertExecutable(target); err != nil {
		return Status{}, err
	}

	staged, cleanup, err := i.stage(binary, target, info.Mode().Perm())
	if err != nil {
		return Status{}, err
	}
	// 暂存文件在成功改名后已经不存在，用标志位区分，避免 defer 捕获到旧闭包。
	committed := false
	defer func() {
		if !committed {
			cleanup()
		}
	}()

	// 先用暂存的新二进制自证：能报版本，且认得现有配置。
	probeCtx, cancelProbe := context.WithTimeout(ctx, probeTimeout)
	report := i.newProbe(staged).Inspect(probeCtx)
	cancelProbe()
	if !report.Available {
		return Status{}, fmt.Errorf("新版本无法运行：%s", report.Problem)
	}
	state.Version = report.Version
	if i.configPath != "" {
		if _, err := os.Stat(i.configPath); err == nil {
			unsupported, known, err := i.unsupportedDNSRequestMatchers(report)
			if err != nil {
				return Status{}, err
			}
			if len(unsupported) > 0 {
				return Status{}, fmt.Errorf("新版本与当前配置不兼容，已中止安装：%s",
					dnsMatcherCompatibilityProblem(unsupported, known))
			}
			validateCtx, cancelValidate := context.WithTimeout(ctx, probeTimeout)
			err = i.newProbe(staged).Validate(validateCtx, i.configPath)
			cancelValidate()
			if err != nil {
				return Status{}, fmt.Errorf("新版本拒绝当前配置，已中止安装：%w", err)
			}
		} else if !os.IsNotExist(err) {
			return Status{}, fmt.Errorf("读取当前配置状态: %w", err)
		}
	}

	pending, err := i.backupCurrent(target)
	if err != nil {
		return Status{}, err
	}
	// 暂存的回滚点必须恰好结算一次：磁盘留下新版本就提升它，
	// 退回旧版本就丢弃它。早退路径（如替换失败）磁盘没变，回滚点原样保留。
	backupSettled := false
	defer func() {
		if !backupSettled {
			i.discardBackup()
		}
	}()

	if err := atomicfile.Replace(staged, target); err != nil {
		return Status{}, fmt.Errorf("替换 dae 可执行文件: %w", err)
	}
	committed = true

	if wasActive {
		if err := i.restart(ctx); err != nil {
			// 换上去起不来，必须退回原样。回滚用独立的 context：安装用的那个
			// 预算已被下载和这次失败的重启耗掉大半，甚至可能已经取消——
			// 而回滚恰恰是最不能因为超时或取消而半途而废的一步。
			restoreCtx, cancelRestore := context.WithTimeout(
				context.WithoutCancel(ctx), restartTimeout+i.health)
			outcome := i.restorePrevious(restoreCtx, target)
			cancelRestore()

			backupSettled = true
			if outcome.RestoreErr == nil {
				i.discardBackup() // 磁盘已退回旧版本，原有回滚点仍然有效
			} else {
				i.commitBackup(pending) // 磁盘上留着新版本，暂存的旧版本正是它的上一版
			}
			failure := outcome.RestoreErr
			if failure == nil {
				failure = outcome.RestartErr
			}
			return Status{}, &ApplyError{
				Cause:            err,
				RolledBack:       outcome.RestoreErr == nil,
				ServiceRecovered: outcome.RestoreErr == nil && outcome.RestartErr == nil,
				RestoreErr:       failure,
			}
		}
	}
	i.commitBackup(pending)
	backupSettled = true

	// 账本要在读状态之前写，否则 Status 拿到的还是上一版的记录。
	stateErr := i.writeState(state)
	if stateErr != nil {
		i.logger.Warn("记录 dae 安装状态失败", "error", stateErr)
	}
	status := i.Status(ctx)
	if stateErr != nil {
		// 安装本身已经成功，不能因此报错；但账本没写上，后续状态查询会把这次
		// 安装误报成"在面板之外被替换过"，必须让用户当场看见。
		status.Warnings = append(status.Warnings, fmt.Sprintf(
			"新版本已装上，但安装记录写入失败（%v）；面板会把它显示为在面板之外替换过", stateErr))
	}
	return status, nil
}

// ApplyError 表示二进制已替换但服务未能起来。
//
// RolledBack 只表示"磁盘上的二进制已还原"。旧版本能否重新跑起来是另一回事，
// 两者合成一个布尔值会让用户误以为一切已恢复原状，因此分开表达。
type ApplyError struct {
	Cause error
	// RolledBack 为真表示磁盘文件已还原为旧版本。
	RolledBack bool
	// ServiceRecovered 为真表示还原之后服务确实重新起来了。
	ServiceRecovered bool
	RestoreErr       error
}

func (e *ApplyError) Error() string {
	switch {
	case !e.RolledBack:
		return fmt.Sprintf("%v；磁盘文件未能还原：%v", e.Cause, e.RestoreErr)
	case !e.ServiceRecovered:
		return fmt.Sprintf("%v；已还原为原版本，但服务仍未恢复：%v", e.Cause, e.RestoreErr)
	default:
		return fmt.Sprintf("%v；已回滚到原版本且服务已恢复", e.Cause)
	}
}

func (e *ApplyError) Unwrap() error {
	return e.Cause
}

// stage 把新二进制写到目标同目录。
//
// 必须同目录，不能用 /tmp：面板单元开了 PrivateTmp，跨文件系统 rename 会 EXDEV；
// 而且 /tmp 常以 noexec 挂载，放那里的新二进制连自检都跑不了。
func (i *Installer) stage(binary []byte, target string, mode os.FileMode) (string, func(), error) {
	if len(binary) == 0 {
		return "", func() {}, errors.New("新版本内容为空")
	}
	// 沿用被替换文件原有的权限位；取不到时退回保守的 0755。
	if mode.Perm() == 0 {
		mode = binaryMode
	}
	return atomicfile.Stage(filepath.Dir(target), binary, mode)
}

// backupCurrent 把当前版本写进暂存回滚位，而不是直接覆盖正式回滚点。
//
// 正式回滚点的含义始终是"磁盘上这一版的前一版"。替换可能失败，重启失败还要把
// 磁盘退回原样——那些情况下磁盘上仍是旧版本，此时若已经覆盖了正式回滚点，
// 用户真正想回去的那一版就被本次安装永久删掉了。因此先写暂存位，
// 等结算时才知道该提升它还是丢弃它。
// pendingBackup 是一次事务里暂存的回滚材料。
// 账本只在内存里留到结算，没必要为它也在磁盘上开一个暂存文件。
type pendingBackup struct {
	// state 是被顶掉那一版的账本；为空表示它不是面板装的，没有记录可继承。
	state []byte
}

func (i *Installer) backupCurrent(target string) (*pendingBackup, error) {
	current, err := os.ReadFile(target)
	if err != nil {
		return nil, fmt.Errorf("读取当前 dae: %w", err)
	}
	if err := writeFileSynced(i.pendingBackupPath(), current, binaryMode); err != nil {
		return nil, fmt.Errorf("备份当前 dae: %w", err)
	}
	pending := &pendingBackup{}
	// 一并记下旧版本的账本，回滚后才能如实显示回到了哪一版。
	if state, err := i.readState(); err == nil && state != nil {
		pending.state, _ = json.Marshal(state)
		// 只有账本摘要与当前文件一致时才能用该账本给缓存命名；否则它可能是
		// 面板外替换的未知二进制，绝不能冒充已知版本。
		if state.Source != "" && state.Ref != "" && state.SHA256 != "" && state.SHA256 == digestBytes(current) {
			if platform, err := upstream.DetectPlatform(); err == nil {
				if err := i.cache.store(state.Source, state.Ref, state.Label, platform.Name, state.Platform, current); err != nil {
					i.logger.Warn("保留当前 dae 本地版本失败", "source", state.Source, "ref", state.Ref, "error", err)
				}
			}
		}
	}
	return pending, nil
}

// commitBackup 在磁盘上确实留下新版本后，把暂存位提升为正式回滚点。
func (i *Installer) commitBackup(pending *pendingBackup) {
	if err := os.Rename(i.pendingBackupPath(), i.backupPath); err != nil {
		i.logger.Warn("提交 dae 回滚点失败", "error", err)
		return
	}
	// 上一版可能是面板之外装的，没有账本；此时必须清掉更旧的那份，
	// 否则回滚后会显示一个根本不对应的版本。
	if len(pending.state) == 0 {
		_ = os.Remove(i.previousStatePath())
		return
	}
	if err := writeFileSynced(i.previousStatePath(), pending.state, 0o600); err != nil {
		i.logger.Warn("记录上一版本的安装信息失败", "error", err)
	}
}

// discardBackup 在磁盘已退回原样时丢弃暂存位，原封不动保住既有回滚点。
func (i *Installer) discardBackup() {
	_ = os.Remove(i.pendingBackupPath())
}

// restoreOutcome 区分"磁盘已还原"与"旧版本重新跑起来了"两件事。
// 把两者合成一个 error，调用方就无法分辨，只能对着成功的回滚报告失败。
type restoreOutcome struct {
	// RestoreErr 非空表示磁盘上的二进制没能还原。
	RestoreErr error
	// RestartErr 非空表示文件已还原，但旧版本没能重新起来。
	RestartErr error
}

func (i *Installer) restorePrevious(ctx context.Context, target string) restoreOutcome {
	// 要还原的是本次事务开始前的那一份（暂存位），不是历史回滚点。
	binary, err := os.ReadFile(i.pendingBackupPath())
	if err != nil {
		return restoreOutcome{RestoreErr: err}
	}
	mode := os.FileMode(binaryMode)
	if info, err := os.Stat(target); err == nil {
		mode = info.Mode().Perm()
	}
	staged, cleanup, err := i.stage(binary, target, mode)
	if err != nil {
		return restoreOutcome{RestoreErr: err}
	}
	committed := false
	defer func() {
		if !committed {
			cleanup()
		}
	}()
	if err := atomicfile.Replace(staged, target); err != nil {
		return restoreOutcome{RestoreErr: err}
	}
	committed = true
	return restoreOutcome{RestartErr: i.restart(ctx)}
}

// restart 重启服务并在一个观察窗口内反复确认它稳住了。
// 替换二进制后必须整体重启：dae 的 eBPF 程序要重新挂载，reload 不足以生效。
func (i *Installer) restart(ctx context.Context) error {
	startedAt := time.Now().UTC()
	restartCtx, cancel := context.WithTimeout(ctx, restartTimeout)
	defer cancel()
	var restartErr error
	for attempt := 1; attempt <= restartAttempts; attempt++ {
		restartErr = i.service.Action(restartCtx, host.ActionRestart)
		if restartErr == nil {
			break
		}
		if attempt == restartAttempts {
			return i.explainRestartFailure(ctx, startedAt,
				fmt.Errorf("重启 dae 连续失败 %d 次: %w", restartAttempts, restartErr))
		}
		i.logger.Warn("重启 dae 失败，准备重试", "attempt", attempt,
			"max_attempts", restartAttempts, "error", restartErr)
		select {
		case <-time.After(i.interval):
		case <-restartCtx.Done():
			return i.explainRestartFailure(ctx, startedAt, restartCtx.Err())
		}
	}

	deadline := time.Now().Add(i.health)
	var baseline uint64
	sampled := false
	for {
		select {
		case <-time.After(i.interval):
		case <-restartCtx.Done():
			return i.explainRestartFailure(ctx, startedAt, restartCtx.Err())
		}
		status, err := i.service.Status(restartCtx)
		if err != nil {
			return i.explainRestartFailure(ctx, startedAt, fmt.Errorf("重启后无法读取服务状态: %w", err))
		}
		// 崩溃重启循环里 ActiveState 会在 activating/failed 之间跳，
		// 任何一次不是 active 都判定失败，而不是等到窗口结束再看最后一眼。
		if status.ActiveState != "active" {
			return i.explainRestartFailure(ctx, startedAt,
				fmt.Errorf("重启后服务状态为 %s/%s", status.ActiveState, status.SubState))
		}
		// 只看 ActiveState 会漏掉采样间隔内跑完的崩溃-重启循环：
		// 两次采样都是 active，中间其实已经挂掉并被 systemd 拉起来过。
		// NRestarts 单调递增，正好把这种"看不见的崩溃"暴露出来。
		if !sampled {
			baseline, sampled = status.Restarts, true
			// 第一次采样只建立基线，不能因为调度延迟已经越过 deadline 就直接成功。
			// 至少再采一次，才能判断观察期间有没有发生崩溃重启。
			continue
		} else if status.Restarts > baseline {
			return i.explainRestartFailure(ctx, startedAt,
				fmt.Errorf("重启后服务在观察窗口内又重启了 %d 次，新版本很可能起不稳",
					status.Restarts-baseline))
		}
		if !time.Now().Before(deadline) {
			return nil
		}
	}
}

type serviceLogReader interface {
	ReadLogs(context.Context, host.LogQuery) ([]host.LogEntry, error)
}

func (i *Installer) explainRestartFailure(ctx context.Context, startedAt time.Time, cause error) error {
	reader, ok := i.service.(serviceLogReader)
	if !ok {
		return cause
	}
	logCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	entries, err := reader.ReadLogs(logCtx, host.LogQuery{Limit: 80})
	if err != nil {
		return cause
	}
	return daediag.ExplainGeoFailure(cause, entries, startedAt)
}

func (i *Installer) previousStatePath() string {
	return i.statePath + ".previous"
}

// pendingBackupPath 是回滚点二进制的暂存位，事务结算时才决定提升还是丢弃。
// 进程中途退出留下的暂存文件无害：下一次 backupCurrent 会直接覆盖它。
// 账本不落暂存文件，它在事务期间只存在于内存里的 pendingBackup.state。
func (i *Installer) pendingBackupPath() string {
	return i.backupPath + ".pending"
}

func (i *Installer) readState() (*State, error) {
	return readStateFile(i.statePath)
}

func (i *Installer) readPreviousState() (*State, error) {
	return readStateFile(i.previousStatePath())
}

func readStateFile(path string) (*State, error) {
	content, err := os.ReadFile(path)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, nil
		}
		return nil, err
	}
	var state State
	if err := json.Unmarshal(content, &state); err != nil {
		return nil, err
	}
	return &state, nil
}

func (i *Installer) writeState(state *State) error {
	content, err := json.Marshal(state)
	if err != nil {
		return err
	}
	return writeFileSynced(i.statePath, content, 0o600)
}

func writeFileSynced(path string, content []byte, mode os.FileMode) error {
	return atomicfile.Write(path, content, mode)
}

// elfMagic 是 ELF 文件的前四个字节。
const elfMagic = "\x7fELF"

// assertELF 确认内容是原生可执行文件。
func assertELF(content []byte) error {
	if len(content) == 0 {
		return errors.New("发布包内没有可执行文件")
	}
	if len(content) < len(elfMagic) || string(content[:len(elfMagic)]) != elfMagic {
		return errors.New("发布包内取出的文件不是 ELF 可执行文件，上游打包方式可能已变更")
	}
	return nil
}

// assertExecutable 确认目标是原生可执行文件而不是脚本。
// 面板只替换 dae 本体；ExecStart 指向包装脚本时应当由运维自己处理。
func assertExecutable(path string) error {
	file, err := os.Open(path)
	if err != nil {
		return err
	}
	defer file.Close()
	header := make([]byte, len(elfMagic))
	if _, err := io.ReadFull(file, header); err != nil {
		return fmt.Errorf("读取 %s 的文件头: %w", path, err)
	}
	if string(header) != elfMagic {
		return fmt.Errorf("服务启动的 %s 不是 ELF 可执行文件，看起来是启动脚本；"+
			"面板只替换 dae 本体，请把 ExecStart 指向 dae 可执行文件本身", path)
	}
	return nil
}

// fileDigest 每次都实打实地读文件算 sha256。
//
// 刻意不按 (路径, 大小, 修改时间) 缓存：那个键对它唯一的用途——发现二进制被
// 外部替换过——并不成立。tar 解包、cp -p、rsync -t 都会原样保留 mtime，
// 同尺寸的替换因此拿到同一个键，摘要会永久停在旧值，漂移检测直接失效。
// 而这点开销本来也不显眼：状态查询每轮已经要起两个子进程（systemctl show 与
// dae --version），它们比对一个已在页缓存里的文件做 sha256 贵得多。
func (i *Installer) fileDigest(path string) (string, error) {
	content, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	return digestBytes(content), nil
}

func digestBytes(content []byte) string {
	sum := sha256.Sum256(content)
	return hex.EncodeToString(sum[:])
}
