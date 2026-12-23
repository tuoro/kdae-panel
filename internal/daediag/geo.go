// Package daediag 把 dae 运行期日志里的常见根因转换成面板可操作的提示。
package daediag

import (
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode"

	"github.com/tuoro/kdae-panel/internal/host"
)

// ExplainGeoFailure 说明 dae 因为缺少 Geo 分类而起不来：先看命令本身的输出，
// 再看近期日志。都不是就原样返回。
func ExplainGeoFailure(cause error, entries []host.LogEntry, since time.Time) error {
	if cause == nil {
		cause = errors.New("dae 启动失败")
	}
	classification := missingGeo(cause.Error())
	for index := len(entries) - 1; index >= 0 && classification == ""; index-- {
		entry := entries[index]
		if since.IsZero() || entry.Timestamp.IsZero() || !entry.Timestamp.Before(since.Add(-2*time.Second)) {
			classification = missingGeo(entry.Message)
		}
	}
	if classification == "" {
		return cause
	}
	return fmt.Errorf("规则用到了 %s，但 Geo 数据里没有这个分类，请换一个 Geo 来源，或者修改规则：%w", classification, cause)
}

// ExplainGeoError 只看命令本身的输出：reload 会把缺少的分类直接写在里面。
func ExplainGeoError(cause error) error {
	return ExplainGeoFailure(cause, nil, time.Time{})
}

// missingGeo 从「code gfw not found in /etc/dae/geosite.dat」里认出 geosite:gfw。
func missingGeo(message string) string {
	lower := strings.ToLower(message)
	marker := strings.Index(lower, " not found in ")
	if marker < 0 {
		return ""
	}
	kind := "geosite"
	switch file := lower[marker:]; {
	case strings.Contains(file, "geoip.dat"):
		kind = "geoip"
	case !strings.Contains(file, "geosite.dat") && !strings.Contains(file, "dlc.dat"):
		return ""
	}
	words := strings.Fields(message[:marker])
	if len(words) == 0 {
		return kind
	}
	return kind + ":" + strings.TrimFunc(words[len(words)-1], unicode.IsPunct)
}
