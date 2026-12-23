package command

import (
	"errors"
	"testing"
)

func TestDescribePicksTheUsefulSentence(t *testing.T) {
	failed := errors.New("exit status 1")
	cases := map[string]struct {
		result Result
		want   string
	}{
		"先 stderr": {Result{Stderr: " 坏了 \n", Stdout: "别的"}, "坏了"},
		"再 stdout": {Result{Stdout: "坏了"}, "坏了"},
		"都空了用错误本身": {Result{}, "exit status 1"},
		"去掉用法说明": {Result{Stderr: "Error: reload failed: ApplyRulesOptimizers error:\ncode gfw not found in /etc/dae/geosite.dat\nUsage:\n  dae reload [pid] [flags]\n\nFlags:\n  -h, --help\n"},
			"reload failed: ApplyRulesOptimizers error:\ncode gfw not found in /etc/dae/geosite.dat"},
	}
	for name, test := range cases {
		t.Run(name, func(t *testing.T) {
			if got := Describe(failed, test.result); got != test.want {
				t.Fatalf("Describe = %q，期望 %q", got, test.want)
			}
		})
	}
}
