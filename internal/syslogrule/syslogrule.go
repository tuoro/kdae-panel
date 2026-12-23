// Package syslogrule 让 dae 的日志只留在 journald，不再被 rsyslog 抄进 /var/log/syslog。
//
// Debian 系的 journald 默认把每条日志再转给 rsyslog。journald 自己有占用上限（默认
// 不超过磁盘的 10% 和 4 GB），rsyslog 写的 /var/log/syslog 却只按周轮转、不限大小。
// 新版 kdae 的连接流水只在 debug 级输出，面板会引导用户打开它，于是 dae 的日志能在
// 下一次轮转之前把系统盘写满，连累同一台机器上的其他服务。
//
// 面板读的本来就是 journald，去掉重复的那一份不影响任何页面，debug 也不必关。
//
// 规则写在 /etc/rsyslog.d，而面板的沙箱里 /etc 只读。自升级又只替换二进制、不更新
// 服务单元，靠放宽单元的 ReadWritePaths 到不了老用户手里。所以由面板请 systemd 起
// 一个一次性任务，用面板自己的二进制写规则；它只能写 /etc/rsyslog.d，写完即退出，
// 面板常驻进程的权限不变。
package syslogrule

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"github.com/tuoro/kdae-panel/internal/atomicfile"
	"github.com/tuoro/kdae-panel/internal/command"
)

const (
	// ApplyFlag 是一次性任务调用面板二进制时用的参数名。
	ApplyFlag = "apply-syslog-rule"

	// 文件名以 10- 开头：rsyslog 按文件名顺序处理，必须排在 Ubuntu 写
	// /var/log/syslog 的 50-default.conf 之前，stop 才拦得住。
	ruleName = "10-kdae-panel.conf"

	// taskUnit 固定名字，同一时刻最多只有一个任务在写规则。
	taskUnit = "kdae-panel-syslog-rule"

	// taskTimeout 覆盖配置检查与 rsyslog 重启。
	taskTimeout = 60 * time.Second
)

// Outcome 说明这次做了什么，或为什么不用做。
type Outcome string

const (
	OutcomeApplied Outcome = "applied"
	// OutcomePresent 规则文件已经存在，内容是什么都不再改动：用户可以把它清空来
	// 恢复原来的行为，面板不该在下次启动时又写回去。
	OutcomePresent Outcome = "present"
	// OutcomeNoRsyslog 没装 rsyslog，日志本来就只有 journald 一份。
	OutcomeNoRsyslog Outcome = "no-rsyslog"
	// OutcomeVolatileJournal journald 只把日志放在内存里，/var/log/syslog 是唯一能
	// 留过重启的一份，拦掉它就真的丢日志了。
	OutcomeVolatileJournal Outcome = "volatile-journal"
	// OutcomeUnprivileged 面板不是 root（开发、测试环境），没有资格也没有必要改系统。
	OutcomeUnprivileged Outcome = "unprivileged"
)

// Manager 判断并写入规则。零值不可用，用 New 创建。
type Manager struct {
	ruleDir           string
	journalDir        string // 持久日志
	runtimeJournalDir string // 内存日志
	program           string
	systemctl         string
	executable        string
	runner            command.Runner
	geteuid           func() int
}

// New 创建 Manager。program 是 dae 的可执行文件名或路径：systemd 用它的文件名当日志标识，
// rsyslog 据此认出 dae 的行。
func New(program, systemctl string) (*Manager, error) {
	executable, err := os.Executable()
	if err != nil {
		return nil, fmt.Errorf("定位面板二进制: %w", err)
	}
	if systemctl == "" {
		systemctl = "systemctl"
	}
	return newManager(program, systemctl, executable, command.ExecRunner{})
}

func newManager(program, systemctl, executable string, runner command.Runner) (*Manager, error) {
	name := filepath.Base(program)
	if !validProgram(name) {
		return nil, fmt.Errorf("dae 程序名 %q 不能用作日志标识", name)
	}
	return &Manager{
		ruleDir:           "/etc/rsyslog.d",
		journalDir:        "/var/log/journal",
		runtimeJournalDir: "/run/log/journal",
		program:           name,
		systemctl:         systemctl,
		executable:        executable,
		runner:            runner,
		geteuid:           os.Geteuid,
	}, nil
}

// validProgram 只放行能原样写进 rsyslog 规则的名字：引号、反斜杠、换行都会改变规则的
// 含义，而这份规则是以 root 写进系统配置的。
func validProgram(name string) bool {
	if name == "" || name == "." || name == ".." || len(name) > 64 {
		return false
	}
	for _, char := range name {
		switch {
		case char >= 'a' && char <= 'z', char >= 'A' && char <= 'Z', char >= '0' && char <= '9':
		case char == '-', char == '_', char == '.':
		default:
			return false
		}
	}
	return true
}

func (m *Manager) rulePath() string { return filepath.Join(m.ruleDir, ruleName) }

// check 返回不需要写规则的原因；空值表示需要写。
func (m *Manager) check() (Outcome, error) {
	info, err := os.Stat(m.ruleDir)
	if errors.Is(err, fs.ErrNotExist) || (err == nil && !info.IsDir()) {
		return OutcomeNoRsyslog, nil
	}
	if err != nil {
		return "", fmt.Errorf("检查 %s: %w", m.ruleDir, err)
	}
	// Lstat：指向 /dev/null 之类的符号链接同样是用户的选择，不跟随、也不覆盖。
	if _, err := os.Lstat(m.rulePath()); err == nil {
		return OutcomePresent, nil
	} else if !errors.Is(err, fs.ErrNotExist) {
		return "", fmt.Errorf("检查 %s: %w", m.rulePath(), err)
	}
	// 光看 /var/log/journal 有没有日志不够：改成 Storage=volatile 之后旧文件还留在那里。
	// 日志真正落盘时，journald 会把 /run/log/journal 里的那份搬走并删掉，所以两处要一起看。
	// 从 volatile 改回落盘后，内存里的旧文件要到重启机器才消失，这期间按"没落盘"处理：
	// 宁可晚一次启动再写规则，也不能拦掉唯一留得住的那份日志。
	if !hasSystemJournal(m.journalDir) || hasSystemJournal(m.runtimeJournalDir) {
		return OutcomeVolatileJournal, nil
	}
	return "", nil
}

// hasSystemJournal 判断目录下有没有系统日志。布局是 <机器 ID>/system.journal；
// 独立日志空间的目录叫 <机器 ID>.<名字>，与 dae 所在的默认空间无关。
func hasSystemJournal(directory string) bool {
	// Glob 只在模式写错时返回错误，这里的模式是固定的。
	matches, _ := filepath.Glob(filepath.Join(directory, "*", "system.journal"))
	return slices.ContainsFunc(matches, func(path string) bool {
		return !strings.Contains(filepath.Base(filepath.Dir(path)), ".")
	})
}

// Ensure 由面板启动后调用：需要规则时请 systemd 起一次性任务去写。
func (m *Manager) Ensure(ctx context.Context) (Outcome, error) {
	if m.geteuid() != 0 {
		return OutcomeUnprivileged, nil
	}
	outcome, err := m.check()
	if err != nil || outcome != "" {
		return outcome, err
	}
	ctx, cancel := context.WithTimeout(ctx, taskTimeout)
	defer cancel()
	// --wait 等任务结束并带回退出码，--pipe 带回它的错误输出，--collect 让失败的任务
	// 也不在 systemd 里留下痕迹。
	result, err := m.runner.Run(ctx, "systemd-run",
		"--quiet", "--wait", "--pipe", "--collect",
		"--unit="+taskUnit,
		"--description=kdae-panel: keep dae logs out of rsyslog",
		"--property=ProtectSystem=strict",
		"--property=ReadWritePaths="+m.ruleDir,
		"--property=ProtectHome=yes",
		"--property=PrivateTmp=yes",
		"--property=NoNewPrivileges=yes",
		"--",
		m.executable, "-"+ApplyFlag, "-dae-binary="+m.program, "-systemctl="+m.systemctl,
	)
	if err != nil {
		return "", fmt.Errorf("写入 rsyslog 规则: %s", command.Describe(err, result))
	}
	return OutcomeApplied, nil
}

// Apply 在一次性任务里执行：写规则、让 rsyslog 检查配置、重启它。
// 任何一步失败都撤掉规则，不能为了省空间弄坏用户的系统日志。
func (m *Manager) Apply(ctx context.Context) (Outcome, error) {
	outcome, err := m.check()
	if err != nil || outcome != "" {
		return outcome, err
	}
	if err := atomicfile.Write(m.rulePath(), []byte(m.rule()), 0o644); err != nil {
		return "", err
	}
	// 先检查再重启：rsyslog 重启时读到坏配置会起不来，而正在运行的那个还是好的。
	if result, err := m.runner.Run(ctx, "rsyslogd", "-N1"); err != nil {
		return "", errors.Join(
			fmt.Errorf("rsyslog 没有通过配置检查: %s", command.Describe(err, result)),
			m.removeRule(),
		)
	}
	// try-restart：没在运行的 rsyslog 不该被面板启动。
	if err := m.rsyslogAction(ctx, "try-restart"); err != nil {
		removeErr := m.removeRule()
		// try-restart 只有在 rsyslog 原本运行着时才会失败，此刻它已经停了：
		// 再用 try-restart 是空操作，必须用 restart 把它拉回来。
		return "", errors.Join(err, removeErr, m.rsyslogAction(ctx, "restart"))
	}
	return OutcomeApplied, nil
}

func (m *Manager) rsyslogAction(ctx context.Context, action string) error {
	result, err := m.runner.Run(ctx, m.systemctl, action, "rsyslog.service")
	if err != nil {
		return fmt.Errorf("重启 rsyslog: %s", command.Describe(err, result))
	}
	return nil
}

func (m *Manager) removeRule() error {
	if err := os.Remove(m.rulePath()); err != nil && !errors.Is(err, fs.ErrNotExist) {
		return fmt.Errorf("撤回 rsyslog 规则: %w", err)
	}
	return nil
}

func (m *Manager) rule() string {
	return strings.Join([]string{
		"# 由 kdae-panel 写入：dae 的日志只留在 journald（journalctl -u dae），不再抄进",
		"# /var/log/syslog。那个文件没有大小上限，dae 开 debug 时会写满系统盘。",
		"#",
		"# 想恢复原样：把本文件清空（不要删除，否则面板下次启动会重新写入），",
		"# 然后执行 systemctl restart rsyslog。面板不会改动已经存在的本文件。",
		`:programname, isequal, "` + m.program + `" stop`,
		"",
	}, "\n")
}
