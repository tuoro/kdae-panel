package daeconfig

import (
	"slices"
	"strings"
	"testing"
)

const testSecret = "0123456789abcdef0123456789abcdef"

func TestAPIReadsOnlyTheTopLevelBlock(t *testing.T) {
	content := `
# api { enabled: true }
global { log_level: info }
node { 'api { enabled: true secret: "x" }' }
routing { api { enabled: true } }
/* api { enabled: true } */
api {
    enabled: true # 行尾注释
    listen: '127.0.0.1:9600'
    allow_origins: 'http://a.example', 'http://b.example'
    secret: "s3cret"
    allow_anonymous_loopback: false
}
`
	settings, found := API(content)
	want := APISettings{Enabled: true, Listen: "127.0.0.1:9600", Secret: "s3cret"}
	if !found || settings != want {
		t.Fatalf("found=%v settings=%+v", found, settings)
	}
	for _, content := range []string{"", "global { api: true }", "apis { enabled: true }", "api { enabled: true"} {
		if settings, found := API(content); found {
			t.Errorf("%q 不应识别出 api 段: %+v", content, settings)
		}
	}
	if settings, found := API("api { }"); !found || settings.Enabled || settings.Listen != DefaultAPIListen {
		t.Errorf("空的 api 段应取 dae 的默认值: %+v", settings)
	}
}

func TestEnableAPIAppendsBlockWithoutTouchingTheRest(t *testing.T) {
	original := "global { log_level: debug }\n# 结尾注释"
	content, err := EnableAPI(original, "127.0.0.1:9528", testSecret)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(content, original+"\n") {
		t.Errorf("原有内容应原样保留: %q", content)
	}
	if settings, found := API(content); !found || settings != (APISettings{Enabled: true, Listen: "127.0.0.1:9528", Secret: testSecret}) {
		t.Errorf("追加的 api 段不对: %+v", settings)
	}
	if LogLevel(content) != "debug" {
		t.Error("日志级别不应被改动")
	}
}

func TestEnableAPIKeepsWhatTheUserWrote(t *testing.T) {
	cases := []struct {
		name, content, want string
	}{
		{
			"已关闭，有密钥",
			"api {\n    enabled: false # 先关着\n    listen: '127.0.0.1:9600'\n    secret: 'mine'\n}\n",
			"api {\n    enabled: true # 先关着\n    listen: '127.0.0.1:9600'\n    secret: 'mine'\n}\n",
		},
		{
			"没写 enabled 和 secret",
			"api {\n    listen: '127.0.0.1:9600'\n}\n",
			"api {\n    enabled: true\n    secret: '" + testSecret + "'\n    listen: '127.0.0.1:9600'\n}\n",
		},
		{
			"密钥写成了空值",
			"api { enabled: 'false' secret: '' }",
			"api { enabled: true secret: '" + testSecret + "' }",
		},
		{
			"允许本机匿名时不补密钥",
			"api { allow_anonymous_loopback: true enabled: false }",
			"api { allow_anonymous_loopback: true enabled: true }",
		},
		{
			"监听局域网时匿名无效，必须补密钥",
			"api { enabled: false allow_anonymous_loopback: true listen: '0.0.0.0:9527' }",
			"api {\n    secret: '" + testSecret + "' enabled: true allow_anonymous_loopback: true listen: '0.0.0.0:9527' }",
		},
	}
	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			got, err := EnableAPI(test.content, DefaultAPIListen, testSecret)
			if err != nil || got != test.want {
				t.Fatalf("err=%v\n得到 %q\n期望 %q", err, got, test.want)
			}
		})
	}
	for _, secret := range []string{"", "a'b", "a b", "a,b", `a\b`} {
		if _, err := EnableAPI("", DefaultAPIListen, secret); err == nil {
			t.Errorf("密钥 %q 不应被接受", secret)
		}
	}
}

func TestBindsInterface(t *testing.T) {
	tests := []struct {
		name    string
		content string
		bound   bool
	}{
		{name: "都没声明", content: "global { log_level: info }", bound: false},
		{name: "空局域网", content: "global { lan_interface: '' }", bound: false},
		{name: "空广域网", content: `global { wan_interface: "" }`, bound: false},
		{name: "局域网", content: "global { lan_interface: br-lan }", bound: true},
		{name: "广域网", content: "global { wan_interface: eth0 }", bound: true},
		{name: "引号内逗号分隔", content: "global { lan_interface: 'br-lan,docker0' }", bound: true},
		{name: "裸值逗号分隔", content: "global { lan_interface: a,b }", bound: true},
		{name: "同一文件两个 global 段", content: "global { log_level: info }\nglobal { wan_interface: eth0 }", bound: true},
		{name: "同一段先空后非空", content: "global { lan_interface: '' lan_interface: a,b }", bound: true},
		{name: "注释里的不算", content: "# global { wan_interface: eth0 }\nglobal {}", bound: false},
		{name: "嵌套段里的不算", content: "routing { rule { wan_interface: eth0 } }\nglobal {}", bound: false},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := BindsInterface(test.content); got != test.bound {
				t.Fatalf("BindsInterface = %v，期望 %v", got, test.bound)
			}
		})
	}
}

func TestIncludes(t *testing.T) {
	content := "# include { no.dae }\ninclude {\n    config.d/*.dae # 模块\n    'api.dae'\n}\nglobal { include: x }"
	if got := Includes(content); !slices.Equal(got, []string{"config.d/*.dae", "api.dae"}) {
		t.Errorf("include = %q", got)
	}
	if got := Includes("global { log_level: info }"); got != nil {
		t.Errorf("没有 include 时应为空: %q", got)
	}
}
