package daeapi

import "testing"

func TestHideURLs(t *testing.T) {
	for message, want := range map[string]string{
		`Get "http://feed.example.net:8099/flaky?[redacted]": bootstrap resolver returned no usable address for "feed.example.net"`: `bootstrap resolver returned no usable address for "feed.example.net"`,
		"subscription answered HTTP 403": "subscription answered HTTP 403",
		"download https://user:password@feed.example.net:8099/secret?token=secret#secret failed": "download feed.example.net failed",
		"subscription https-file://feed.example.net/secret exceeds the 8 MiB download cap":       "subscription feed.example.net exceeds the 8 MiB download cap",
		"dial http://[2001:db8::1]:8099/secret failed":                                           "dial [2001:db8::1] failed",
	} {
		if got := hideURLs(message); got != want {
			t.Errorf("hideURLs(%q) = %q，应为 %q", message, got, want)
		}
	}
}
