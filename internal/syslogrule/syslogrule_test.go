package syslogrule

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/tuoro/kdae-panel/internal/command"
)

type call struct {
	name string
	args []string
}

// stubRunner 记录命令，并按命令名（或 "命令 子命令"）返回预设错误。
type stubRunner struct {
	calls []call
	fail  map[string]int // 剩余失败次数，-1 表示一直失败
}

func (r *stubRunner) Run(_ context.Context, name string, args ...string) (command.Result, error) {
	r.calls = append(r.calls, call{name: name, args: args})
	if left := r.fail[name]; left != 0 {
		if left > 0 {
			r.fail[name] = left - 1
		}
		return command.Result{Stderr: name + " 坏了", ExitCode: 1}, errors.New("exit status 1")
	}
	return command.Result{}, nil
}

func (r *stubRunner) names() []string {
	names := make([]string, 0, len(r.calls))
	for _, call := range r.calls {
		names = append(names, call.name)
	}
	return names
}

// newTestManager 造出一台装了 rsyslog、journald 持久保存的机器。
func newTestManager(t *testing.T, runner *stubRunner) *Manager {
	t.Helper()
	manager, err := newManager("/usr/bin/dae", "systemctl", "/usr/bin/kdae-panel", runner)
	if err != nil {
		t.Fatal(err)
	}
	root := t.TempDir()
	manager.ruleDir = filepath.Join(root, "rsyslog.d")
	manager.journalDir = filepath.Join(root, "journal")
	manager.runtimeJournalDir = filepath.Join(root, "run-journal")
	manager.geteuid = func() int { return 0 }
	machine := filepath.Join(manager.journalDir, "0123456789abcdef")
	for _, dir := range []string{manager.ruleDir, machine} {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			t.Fatal(err)
		}
	}
	writeJournal(t, machine)
	return manager
}

func writeJournal(t *testing.T, directory string) {
	t.Helper()
	if err := os.MkdirAll(directory, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(directory, "system.journal"), nil, 0o640); err != nil {
		t.Fatal(err)
	}
}

func TestEnsureRunsTaskThatCanOnlyWriteRsyslogRules(t *testing.T) {
	runner := &stubRunner{}
	manager := newTestManager(t, runner)
	outcome, err := manager.Ensure(context.Background())
	if err != nil || outcome != OutcomeApplied {
		t.Fatalf("outcome=%q err=%v", outcome, err)
	}
	if len(runner.calls) != 1 || runner.calls[0].name != "systemd-run" {
		t.Fatalf("应只调用一次 systemd-run: %+v", runner.calls)
	}
	args := runner.calls[0].args
	for _, want := range []string{
		"--wait", "--property=ProtectSystem=strict", "--property=ReadWritePaths=" + manager.ruleDir,
	} {
		if !slices.Contains(args, want) {
			t.Errorf("缺少参数 %s: %q", want, args)
		}
	}
	separator := slices.Index(args, "--")
	wantCommand := []string{"/usr/bin/kdae-panel", "-" + ApplyFlag, "-dae-binary=dae", "-systemctl=systemctl"}
	if separator < 0 || !slices.Equal(args[separator+1:], wantCommand) {
		t.Errorf("任务命令不对: %q", args)
	}
	// 面板进程自己不碰系统配置，写规则是任务的事。
	if _, err := os.Lstat(manager.rulePath()); !errors.Is(err, os.ErrNotExist) {
		t.Errorf("Ensure 不应自己写规则: %v", err)
	}
}

func TestEnsureReportsTaskFailure(t *testing.T) {
	manager := newTestManager(t, &stubRunner{fail: map[string]int{"systemd-run": -1}})
	if _, err := manager.Ensure(context.Background()); err == nil || !strings.Contains(err.Error(), "systemd-run 坏了") {
		t.Fatalf("应带出任务的错误输出: %v", err)
	}
}

func TestEnsureSkips(t *testing.T) {
	cases := []struct {
		name    string
		prepare func(t *testing.T, manager *Manager)
		want    Outcome
	}{
		{"不是 root", func(_ *testing.T, manager *Manager) {
			manager.geteuid = func() int { return 1000 }
		}, OutcomeUnprivileged},
		{"没装 rsyslog", func(t *testing.T, manager *Manager) {
			if err := os.Remove(manager.ruleDir); err != nil {
				t.Fatal(err)
			}
		}, OutcomeNoRsyslog},
		{"journald 从未落盘", func(t *testing.T, manager *Manager) {
			// 目录还在，里面只有别的日志空间。
			if err := os.Remove(filepath.Join(manager.journalDir, "0123456789abcdef", "system.journal")); err != nil {
				t.Fatal(err)
			}
			writeJournal(t, filepath.Join(manager.journalDir, "0123456789abcdef.other"))
		}, OutcomeVolatileJournal},
		{"journald 改为只存内存，旧文件还在", func(t *testing.T, manager *Manager) {
			writeJournal(t, filepath.Join(manager.runtimeJournalDir, "0123456789abcdef"))
		}, OutcomeVolatileJournal},
		{"用户清空了规则", func(t *testing.T, manager *Manager) {
			if err := os.WriteFile(manager.rulePath(), nil, 0o644); err != nil {
				t.Fatal(err)
			}
		}, OutcomePresent},
		{"用户用悬空链接屏蔽", func(t *testing.T, manager *Manager) {
			if err := os.Symlink(filepath.Join(manager.ruleDir, "missing"), manager.rulePath()); err != nil {
				t.Skip("当前系统不支持符号链接")
			}
		}, OutcomePresent},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			runner := &stubRunner{}
			manager := newTestManager(t, runner)
			test.prepare(t, manager)
			outcome, err := manager.Ensure(context.Background())
			if err != nil || outcome != test.want {
				t.Fatalf("outcome=%q err=%v，期望 %q", outcome, err, test.want)
			}
			if len(runner.calls) != 0 {
				t.Fatalf("不应执行任何命令: %+v", runner.calls)
			}
		})
	}
}

func TestApplyWritesRuleThenChecksAndRestarts(t *testing.T) {
	runner := &stubRunner{}
	manager := newTestManager(t, runner)
	outcome, err := manager.Apply(context.Background())
	if err != nil || outcome != OutcomeApplied {
		t.Fatalf("outcome=%q err=%v", outcome, err)
	}
	content, err := os.ReadFile(manager.rulePath())
	if err != nil {
		t.Fatal(err)
	}
	var rules []string
	for _, line := range strings.Split(string(content), "\n") {
		if line != "" && !strings.HasPrefix(line, "#") {
			rules = append(rules, line)
		}
	}
	if !slices.Equal(rules, []string{`:programname, isequal, "dae" stop`}) {
		t.Errorf("规则不对: %q", rules)
	}
	if !slices.Equal(runner.names(), []string{"rsyslogd", "systemctl"}) ||
		!slices.Equal(runner.calls[1].args, []string{"try-restart", "rsyslog.service"}) {
		t.Errorf("应先检查配置再重启: %+v", runner.calls)
	}
	// 再来一次不该有任何动作。
	runner.calls = nil
	if outcome, err := manager.Apply(context.Background()); err != nil || outcome != OutcomePresent || len(runner.calls) != 0 {
		t.Errorf("重复执行应当什么都不做: %q %v %+v", outcome, err, runner.calls)
	}
}

func TestApplyWithdrawsRuleWhenRsyslogRejectsIt(t *testing.T) {
	runner := &stubRunner{fail: map[string]int{"rsyslogd": -1}}
	manager := newTestManager(t, runner)
	if _, err := manager.Apply(context.Background()); err == nil {
		t.Fatal("配置检查失败应报错")
	}
	assertNoRule(t, manager)
	if slices.Contains(runner.names(), "systemctl") {
		t.Errorf("配置没通过检查时不该重启 rsyslog: %+v", runner.calls)
	}
}

func TestApplyWithdrawsRuleAndRestartsAgainWhenRestartFails(t *testing.T) {
	runner := &stubRunner{fail: map[string]int{"systemctl": 1}}
	manager := newTestManager(t, runner)
	if _, err := manager.Apply(context.Background()); err == nil {
		t.Fatal("重启失败应报错")
	}
	assertNoRule(t, manager)
	if !slices.Equal(runner.names(), []string{"rsyslogd", "systemctl", "systemctl"}) {
		t.Fatalf("撤掉规则后应再启动一次 rsyslog: %+v", runner.calls)
	}
	// 重启失败后 rsyslog 已经停了，try-restart 对停着的服务什么都不做。
	if last := runner.calls[2].args[0]; last != "restart" {
		t.Errorf("应当用 restart 拉起 rsyslog，实际是 %s", last)
	}
}

func TestProgramNameMustBeSafeInsideRule(t *testing.T) {
	for _, program := range []string{"", "/", "..", `/opt/da"e`, "/opt/dae\n*.* stop", "/opt/我的dae", "/opt/my dae"} {
		if _, err := newManager(program, "systemctl", "/usr/bin/kdae-panel", &stubRunner{}); err == nil {
			t.Errorf("%q 不应被接受", program)
		}
	}
	manager, err := newManager("/opt/dae-1.0/kdae_x", "systemctl", "/usr/bin/kdae-panel", &stubRunner{})
	if err != nil || !strings.Contains(manager.rule(), `"kdae_x" stop`) {
		t.Errorf("自定义程序名应写进规则: %v", err)
	}
}

func assertNoRule(t *testing.T, manager *Manager) {
	t.Helper()
	entries, err := os.ReadDir(manager.ruleDir)
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 0 {
		t.Errorf("失败后不应留下任何文件: %v", entries)
	}
}
