package daeapi

import (
	"context"
	"net/http"
	"testing"
	"time"
)

func TestSanitizeSubscriptionError(t *testing.T) {
	for _, test := range []struct {
		name    string
		message string
		want    string
	}{
		{
			name:    "去掉 Get 前缀和 URL 路径、查询",
			message: `Get "http://feed.example.net:8099/flaky?[redacted]": bootstrap resolver returned no usable address for "feed.example.net"`,
			want:    `bootstrap resolver returned no usable address for "feed.example.net"`,
		},
		{
			name:    "HTTP 状态错误不变",
			message: "subscription answered HTTP 403",
			want:    "subscription answered HTTP 403",
		},
		{
			name:    "空订阅不变",
			message: "subscription resolved to 0 nodes",
			want:    "subscription resolved to 0 nodes",
		},
		{
			name:    "消息里的带凭据 URL 只留主机名",
			message: "download https://user:password@feed.example.net:8099/sub?token=secret#frag failed",
			want:    "download feed.example.net failed",
		},
		{
			name:    "IPv6 URL 只留主机名",
			message: "dial http://[2001:db8::1]:8099/sub?token=secret failed",
			want:    "dial 2001:db8::1 failed",
		},
		{
			name:    "句读标点保留",
			message: "retry http://feed.example.net:8099/sub?token=secret, then continue",
			want:    "retry feed.example.net, then continue",
		},
		{
			name:    "不含 URL 的错误原样保留",
			message: `bootstrap resolver returned no usable address for "feed.example.net"`,
			want:    `bootstrap resolver returned no usable address for "feed.example.net"`,
		},
		{
			name:    "URL 解析不出主机名时整段丢掉",
			message: "dial http://[2001:db8::1 failed",
			want:    "dial  failed",
		},
	} {
		t.Run(test.name, func(t *testing.T) {
			if got := sanitizeSubscriptionError(test.message); got != test.want {
				t.Fatalf("sanitizeSubscriptionError(%q) = %q, want %q", test.message, got, test.want)
			}
		})
	}
}

func TestGroupsSanitizesSubscriptionErrors(t *testing.T) {
	dae := http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		if request.Header.Get("Authorization") != "Bearer "+secret {
			http.Error(writer, "unauthorized", http.StatusUnauthorized)
			return
		}
		switch request.URL.Path {
		case "/api/v1/groups":
			_, _ = writer.Write([]byte(`[]`))
		case "/api/v1/nodes":
			_, _ = writer.Write([]byte(`{"nodes":[],"next_cursor":null}`))
		case "/api/v1/providers":
			_, _ = writer.Write([]byte(`{"providers":[
				{"name":"resolver","kind":"subscription","node_count":0,"last_error":{"code":"download_failed","message":"Get \"http://feed.example.net:8099/flaky?token=secret\": bootstrap resolver returned no usable address for \"feed.example.net\""}},
				{"name":"http403","kind":"subscription","node_count":0,"last_error":{"code":"download_failed","message":"subscription answered HTTP 403"}},
				{"name":"zero","kind":"subscription","node_count":0,"last_error":{"code":"download_failed","message":"subscription resolved to 0 nodes"}},
				{"name":"creds","kind":"subscription","node_count":0,"last_error":{"code":"download_failed","message":"download https://user:password@feed.example.net:8099/sub?token=secret failed"}},
				{"name":"code_only","kind":"subscription","node_count":0,"updated_at":"not-a-time","last_error":{"code":"download_failed","message":""}},
				{"name":"inline","kind":"inline","node_count":3,"last_error":{"code":"download_failed","message":"Get \"http://feed.example.net:8099/flaky?token=secret\": secret"}},
				{"name":"timed","kind":"subscription","node_count":4,"updated_at":"2026-01-02T03:04:05Z","last_error":null}
			]}`))
		default:
			http.NotFound(writer, request)
		}
	})
	response, err := New().Groups(context.Background(), start(t, dae))
	if err != nil {
		t.Fatal(err)
	}
	if len(response.Subscriptions) != 6 {
		t.Fatalf("subscriptions = %+v", response.Subscriptions)
	}
	want := []struct {
		tag   string
		error string
	}{
		{"resolver", `bootstrap resolver returned no usable address for "feed.example.net"`},
		{"http403", "subscription answered HTTP 403"},
		{"zero", "subscription resolved to 0 nodes"},
		{"creds", "download feed.example.net failed"},
		{"code_only", "download_failed"},
		{"timed", ""},
	}
	for index, expected := range want {
		got := response.Subscriptions[index]
		if got.Tag != expected.tag || got.Error != expected.error {
			t.Fatalf("subscriptions[%d] = %+v, want tag=%q error=%q", index, got, expected.tag, expected.error)
		}
	}
	if got := response.Subscriptions[4].UpdatedAt; got != nil {
		t.Fatalf("无效 updated_at 应为 nil: %v", *got)
	}
	if got := response.Subscriptions[5].UpdatedAt; got == nil || *got != time.Date(2026, 1, 2, 3, 4, 5, 0, time.UTC).Unix() {
		t.Fatalf("updated_at = %v", got)
	}
}
