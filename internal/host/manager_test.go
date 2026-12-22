package host

import (
	"context"
	"encoding/json"
	"errors"
	"reflect"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/command"
)

func TestInterfacesAreSorted(t *testing.T) {
	manager := &Manager{}
	interfaces, err := manager.Interfaces(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if len(interfaces) == 0 {
		t.Fatal("系统至少应暴露一个网络接口")
	}
	for index, item := range interfaces {
		if item.Name == "" {
			t.Fatal("接口名不能为空")
		}
		if index > 0 && interfaces[index-1].Name > item.Name {
			t.Fatalf("接口未按名称排序: %+v", interfaces)
		}
		if !sort.StringsAreSorted(item.Addresses) {
			t.Fatalf("%s 的地址未排序: %v", item.Name, item.Addresses)
		}
	}
}

func TestInterfacesHonorCanceledContext(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	manager := &Manager{}
	if _, err := manager.Interfaces(ctx); !errors.Is(err, context.Canceled) {
		t.Fatalf("错误 = %v，期望 context.Canceled", err)
	}
}

type fakeRunner struct {
	results map[string]command.Result
	errors  map[string]error
	calls   []string
}

func (r *fakeRunner) Run(_ context.Context, name string, args ...string) (command.Result, error) {
	key := name
	for _, arg := range args {
		key += " " + arg
	}
	r.calls = append(r.calls, key)
	return r.results[key], r.errors[key]
}

func TestStatus(t *testing.T) {
	key := "systemctl show dae --no-page --property=Id,Description,LoadState,ActiveState,SubState,UnitFileState,MainPID,ExecMainStatus,ActiveEnterTimestamp,ExecMainStartTimestamp,MemoryCurrent,TasksCurrent,NRestarts,FragmentPath,ExecStart,Environment"
	runner := &fakeRunner{results: map[string]command.Result{
		key: {Stdout: "Id=dae.service\nDescription=dae Service\nLoadState=loaded\nActiveState=active\nSubState=running\nMainPID=123\nActiveEnterTimestamp=Sat 2026-08-01 10:20:00 UTC\nExecMainStartTimestamp=Sat 2026-08-01 10:20:01 UTC\nMemoryCurrent=4096\nTasksCurrent=7\nNRestarts=2\nExecStart={ path=/usr/local/bin/dae ; argv[]=/usr/local/bin/dae run --disable-timestamp ; ignore_errors=no }\nEnvironment=DAE_LOCATION_ASSET=/opt/geo LANG=C\n"},
	}, errors: map[string]error{}}
	manager, err := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)
	if err != nil {
		t.Fatal(err)
	}

	status, err := manager.Status(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if status.Name != "dae.service" || status.ActiveState != "active" || status.MainPID != 123 || status.MemoryBytes != 4096 || status.Restarts != 2 {
		t.Fatalf("状态解析异常: %+v", status)
	}
	// 安装新版本时要替换的正是这个路径，解析错会导致"装了但没换"
	if status.ExecStartPath != "/usr/local/bin/dae" {
		t.Fatalf("ExecStart 路径解析 = %q", status.ExecStartPath)
	}
	// DAE_LOCATION_ASSET 决定 dae 从哪里读 geo，漏了它会把更新写到不生效的地方
	if status.Environment["DAE_LOCATION_ASSET"] != "/opt/geo" {
		t.Fatalf("环境变量解析 = %+v", status.Environment)
	}
	if status.ActiveSince != "2026-08-01T10:20:00Z" || status.StartedAt != "2026-08-01T10:20:01Z" {
		t.Fatalf("时间未规范化: active=%q started=%q", status.ActiveSince, status.StartedAt)
	}
}

func TestParseEnvironment(t *testing.T) {
	got := parseEnvironment("DAE_LOCATION_ASSET=/etc/dae LANG=C EMPTY=")
	if got["DAE_LOCATION_ASSET"] != "/etc/dae" || got["LANG"] != "C" {
		t.Fatalf("解析结果 = %+v", got)
	}
	if value, ok := got["EMPTY"]; !ok || value != "" {
		t.Fatalf("空值也应保留键: %+v", got)
	}
	if parseEnvironment("") != nil {
		t.Fatal("空输入应返回 nil")
	}
	if parseEnvironment("没有等号") != nil {
		t.Fatal("解析不出任何键值时应返回 nil")
	}
}

func TestParseExecStartPath(t *testing.T) {
	cases := map[string]string{
		"{ path=/usr/local/bin/dae ; argv[]=/usr/local/bin/dae run ; ignore_errors=no }": "/usr/local/bin/dae",
		"{ path=/usr/bin/dae ; argv[]=/usr/bin/dae run -c /etc/dae/config.dae }":         "/usr/bin/dae",
		"":                            "",
		"{ argv[]=/usr/bin/dae run }": "",
	}
	for input, want := range cases {
		if got := parseExecStartPath(input); got != want {
			t.Fatalf("parseExecStartPath(%q) = %q，期望 %q", input, got, want)
		}
	}
}

func TestActionAllowlist(t *testing.T) {
	runner := &fakeRunner{results: map[string]command.Result{
		"systemctl restart dae":       {},
		"systemctl enable dae":        {},
		"systemctl disable dae":       {},
		"systemctl enable --now dae":  {},
		"systemctl disable --now dae": {},
	}, errors: map[string]error{}}
	manager, _ := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)
	if err := manager.Action(context.Background(), ActionRestart); err != nil {
		t.Fatal(err)
	}
	if err := manager.Action(context.Background(), ActionEnable); err != nil {
		t.Fatal(err)
	}
	if err := manager.Action(context.Background(), ActionDisable); err != nil {
		t.Fatal(err)
	}
	if err := manager.Action(context.Background(), ActionEnableNow); err != nil {
		t.Fatal(err)
	}
	if err := manager.Action(context.Background(), ActionDisableNow); err != nil {
		t.Fatal(err)
	}
	for _, forbidden := range []Action{"mask", "isolate", "poweroff"} {
		if err := manager.Action(context.Background(), forbidden); err == nil {
			t.Fatalf("未允许的动作 %q 应该被拒绝", forbidden)
		}
	}
	want := []string{
		"systemctl restart dae",
		"systemctl enable dae",
		"systemctl disable dae",
		"systemctl enable --now dae",
		"systemctl disable --now dae",
	}
	if !reflect.DeepEqual(runner.calls, want) {
		t.Fatalf("命令调用 = %v，期望 %v", runner.calls, want)
	}
}

func TestNormalizeSystemdTimestampRejectsAmbiguousInput(t *testing.T) {
	for input, want := range map[string]string{
		"Sat 2026-08-01 18:20:01 +08":    "2026-08-01T18:20:01+08:00",
		"Sat 2026-08-01 18:20:01 +0800":  "2026-08-01T18:20:01+08:00",
		"Sat 2026-08-01 18:20:01 +08:00": "2026-08-01T18:20:01+08:00",
	} {
		if got := normalizeSystemdTimestamp(input); got != want {
			t.Fatalf("normalizeSystemdTimestamp(%q) = %q，期望 %q", input, got, want)
		}
	}
	if got := normalizeSystemdTimestamp("n/a"); got != "" {
		t.Fatalf("n/a = %q，期望空值", got)
	}
	if got := normalizeSystemdTimestamp("不是时间"); got != "" {
		t.Fatalf("非法时间 = %q，期望空值", got)
	}
}

// daemon-reload 是全局动作，不带服务名——带上服务名会让 systemctl 报错。
func TestDaemonReloadTakesNoServiceName(t *testing.T) {
	runner := &fakeRunner{results: map[string]command.Result{
		"systemctl daemon-reload": {},
	}, errors: map[string]error{}}
	manager, _ := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)

	if err := manager.Action(context.Background(), ActionDaemonReload); err != nil {
		t.Fatal(err)
	}
	want := []string{"systemctl daemon-reload"}
	if !reflect.DeepEqual(runner.calls, want) {
		t.Fatalf("命令调用 = %v，期望 %v", runner.calls, want)
	}
}

func TestLogs(t *testing.T) {
	runner := &fakeRunner{results: map[string]command.Result{
		"journalctl --unit dae --no-pager --output json --output-fields MESSAGE,PRIORITY,_PID,_SYSTEMD_UNIT --lines 2": {Stdout: "{\"__REALTIME_TIMESTAMP\":\"1000000\",\"PRIORITY\":\"6\",\"MESSAGE\":\"started\",\"_SYSTEMD_UNIT\":\"dae.service\",\"_PID\":\"9\"}\n"},
	}, errors: map[string]error{}}
	manager, _ := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)

	entries, err := manager.ReadLogs(context.Background(), LogQuery{Limit: 2})
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 1 || entries[0].Message != "started" || entries[0].Level != "info" || !entries[0].Timestamp.Equal(time.Unix(1, 0).UTC()) {
		t.Fatalf("日志解析异常: %+v", entries)
	}
}

func TestLogsRejectInvalidPriorityValue(t *testing.T) {
	entries, err := parseJournal("{\"PRIORITY\":\"invalid\",\"MESSAGE\":\"test\"}\n")
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 1 || entries[0].Priority != -1 || entries[0].Level != "unknown" {
		t.Fatalf("非法优先级解析结果 = %+v", entries)
	}
}

func TestLogsPreferDaeMessageLevel(t *testing.T) {
	entries, err := parseJournal(
		"{\"PRIORITY\":\"6\",\"MESSAGE\":\"level=debug msg=\\\"dialing node\\\"\"}\n" +
			"{\"PRIORITY\":\"6\",\"MESSAGE\":\"level=warning msg=\\\"slow request\\\"\"}\n" +
			"{\"PRIORITY\":\"6\",\"MESSAGE\":\"level=trace msg=\\\"packet detail\\\"\"}\n" +
			"{\"PRIORITY\":\"6\",\"MESSAGE\":\"ordinary output containing level=debug\"}\n" +
			"{\"PRIORITY\":\"6\",\"MESSAGE\":\"level=\"}\n")
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 5 {
		t.Fatalf("日志数量 = %d，期望 5", len(entries))
	}
	if entries[0].Priority != 7 || entries[0].Level != "debug" {
		t.Fatalf("debug 日志解析异常: %+v", entries[0])
	}
	if entries[1].Priority != 4 || entries[1].Level != "warning" {
		t.Fatalf("warning 日志解析异常: %+v", entries[1])
	}
	if entries[2].Priority != 7 || entries[2].Level != "trace" {
		t.Fatalf("trace 日志解析异常: %+v", entries[2])
	}
	if entries[3].Priority != 6 || entries[3].Level != "info" {
		t.Fatalf("正文中间的 level 字样不应覆盖 journald 级别: %+v", entries[3])
	}
	if entries[4].Priority != 6 || entries[4].Level != "info" {
		t.Fatalf("空 level 不应引发异常或覆盖 journald 级别: %+v", entries[4])
	}
}

// dae v2 起日志不再是 logfmt，级别是行首的大写词。journald 对标准输出一律记
// PRIORITY=6，只看它会把真实的 warning / error 全部当成 info，诊断页的近期
// 异常日志随之失效。样本由实际格式化库按 dae 的参数生成。
func TestLogsReadV2FormatLevel(t *testing.T) {
	messages := []string{
		` WARN Failed to load geoip: country code CN not found in /etc/dae/geoip.dat`,
		`ERROR health check failed: a=b err=dial tcp: i/o timeout`,
		`DEBUG 192.0.2.23:4567 <-> example.com:443 dialer=tokyo network=tcp4 outbound=proxy`,
		`TRACE packet detail`,
		` INFO Started dae`,
		`[2026-10-12 14:24:17] ERROR timestamped error`,
		`FATAL cannot attach eBPF program`,
	}
	var journal strings.Builder
	for _, message := range messages {
		encoded, err := json.Marshal(map[string]string{"PRIORITY": "6", "MESSAGE": message})
		if err != nil {
			t.Fatal(err)
		}
		journal.Write(encoded)
		journal.WriteByte('\n')
	}
	entries, err := parseJournal(journal.String())
	if err != nil {
		t.Fatal(err)
	}
	want := []struct {
		priority int
		level    string
	}{{4, "warning"}, {3, "error"}, {7, "debug"}, {7, "trace"}, {6, "info"}, {3, "error"}, {2, "critical"}}
	if len(entries) != len(want) {
		t.Fatalf("日志数量 = %d，期望 %d", len(entries), len(want))
	}
	for index, expected := range want {
		if entries[index].Priority != expected.priority || entries[index].Level != expected.level {
			t.Fatalf("%q => priority=%d level=%q，期望 %d %q",
				messages[index], entries[index].Priority, entries[index].Level, expected.priority, expected.level)
		}
	}
}

func TestCommandError(t *testing.T) {
	runner := &fakeRunner{
		results: map[string]command.Result{"systemctl start dae": {Stderr: "permission denied"}},
		errors:  map[string]error{"systemctl start dae": errors.New("exit status 1")},
	}
	manager, _ := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)
	if err := manager.Action(context.Background(), ActionStart); err == nil || !strings.Contains(err.Error(), "permission denied") {
		t.Fatalf("错误信息异常: %v", err)
	}
}

func TestReadLogsUsesCursorAndCarriesItBack(t *testing.T) {
	base := "journalctl --unit dae --no-pager --output json --output-fields MESSAGE,PRIORITY,_PID,_SYSTEMD_UNIT"
	backfill := base + " --lines 3"
	follow := base + " --lines 10000 --after-cursor s=abc;i=2"
	runner := &fakeRunner{results: map[string]command.Result{
		backfill: {Stdout: `{"__CURSOR":"s=abc;i=1","__REALTIME_TIMESTAMP":"1760250000000000","PRIORITY":"6","_PID":"42","MESSAGE":" INFO Started dae"}` + "\n" +
			`{"__CURSOR":"s=abc;i=2","__REALTIME_TIMESTAMP":"1760250001000000","PRIORITY":"6","_PID":"42","MESSAGE":"DEBUG 192.0.2.1:1 <-> example.com:443 network=tcp4 outbound=proxy"}` + "\n"},
		follow: {Stdout: ""},
	}, errors: map[string]error{}}
	manager, err := NewManagerWithRunner("dae", "systemctl", "journalctl", runner, time.Second)
	if err != nil {
		t.Fatal(err)
	}

	// 回填：不带游标，不能出现 --after-cursor，也不能用 --since（与 --lines 组合时语义因版本而异）。
	entries, err := manager.ReadLogs(context.Background(), LogQuery{Limit: 3})
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) != 2 || entries[1].Cursor != "s=abc;i=2" || entries[1].PID != "42" || entries[1].Level != "debug" {
		t.Fatalf("回填结果异常: %+v", entries)
	}
	// 增量：从上一批最后一条的游标接着读；越界的 Limit 收回到单批上限。
	if _, err := manager.ReadLogs(context.Background(), LogQuery{After: entries[1].Cursor, Limit: 999999}); err != nil {
		t.Fatal(err)
	}
	if len(runner.calls) != 2 || runner.calls[0] != backfill || runner.calls[1] != follow {
		t.Fatalf("journalctl 调用参数异常: %q", runner.calls)
	}
	for _, call := range runner.calls {
		if strings.Contains(call, "--since") {
			t.Fatalf("不应使用 --since: %s", call)
		}
	}
}

func TestLogEntryCursorIsSerialized(t *testing.T) {
	encoded, err := json.Marshal(LogEntry{Message: "x", Cursor: "s=secret"})
	if err != nil {
		t.Fatal(err)
	}
	var payload map[string]any
	if err := json.Unmarshal(encoded, &payload); err != nil {
		t.Fatal(err)
	}
	if payload["cursor"] != "s=secret" {
		t.Fatalf("游标应随日志对外输出，供客户端以 after 继续读取: %s", encoded)
	}
}
