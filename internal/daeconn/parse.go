// Package daeconn 从 dae 的公开输出推导连接活动。
//
// 日志提供连接建立流水；API 提供进行中与最近结束的连接。
package daeconn

import (
	"net/netip"
	"strconv"
	"strings"
	"time"

	"github.com/tuoro/kdae-panel/internal/logfmt"
)

// LogLine 是连接解析所需的最小日志契约。
type LogLine struct {
	Timestamp time.Time
	Message   string
	PID       string
}

// ParseOptions 描述连接日志的接收边界。CurrentPID 把 debug 行限定在当前 dae 进程，
// 避免版本切换前的旧调试日志污染当前契约。
type ParseOptions struct {
	CurrentPID string
}

// Event 是 dae 在连接建立时输出的元数据。
type Event struct {
	Timestamp time.Time `json:"at"`
	Network   string    `json:"network"`
	Src       string    `json:"src"`
	Target    string    `json:"dst"`
	DstAddr   string    `json:"dstAddr,omitempty"`
	Sniffed   string    `json:"sniffed,omitempty"`
	Outbound  string    `json:"outbound,omitempty"`
	Dialer    string    `json:"dialer,omitempty"`
	Pname     string    `json:"pname,omitempty"`
	Mac       string    `json:"mac,omitempty"`

	// 以下字段只有从 dae 的 API 读取时才有；日志只在建立时写一行，给不出后续状态。
	ID            string     `json:"id,omitempty"`
	State         string     `json:"state,omitempty"`
	EndedAt       *time.Time `json:"endedAt,omitempty"`
	UploadBytes   *uint64    `json:"uploadBytes,omitempty"`
	DownloadBytes *uint64    `json:"downloadBytes,omitempty"`
	UploadRate    *uint64    `json:"uploadRate,omitempty"`
	DownloadRate  *uint64    `json:"downloadRate,omitempty"`
}

const (
	StateActive = "active"
	StateClosed = "closed"
)

const connectionMarker = " <-> "

// Parse 从日志中筛出“新建连接”事件。info 始终可接收；debug 只要来自当前 dae PID
// 且带目标 ip 也接收。dropped 只统计形似连接事件、但不符合当前格式的行，便于在
// 上游日志格式变化时暴露兼容性问题。
func Parse(lines []LogLine, options ParseOptions) (events []Event, dropped int) {
	events, droppedAt := ParseDetailed(lines, options)
	return events, len(droppedAt)
}

// ParseDetailed 与 Parse 相同，但给出每条被丢弃行的时间，供后台采集按时间窗统计。
func ParseDetailed(lines []LogLine, options ParseOptions) (events []Event, droppedAt []time.Time) {
	for _, line := range lines {
		fields, ok := logfmt.ParseEntry(line.Message)
		if !ok {
			// 整行都认不出来、原文却明显是连接日志：说明 dae 又换了日志格式。
			// 必须计入 dropped，页面才会提示格式变化。dae v2 改格式时这里直接
			// continue，连接活动安静地变成空白，没有任何告警。
			if looksLikeConnection(line.Message) {
				droppedAt = append(droppedAt, line.Timestamp)
			}
			continue
		}
		if !connectionCandidate(fields) {
			continue
		}
		if !acceptedConnectionLevel(fields, line.PID, options) {
			continue
		}
		event, outcome := parseEvent(line.Timestamp, fields)
		switch outcome {
		case parseOK:
			events = append(events, event)
		case parseFailed:
			droppedAt = append(droppedAt, line.Timestamp)
		}
	}
	return events, droppedAt
}

func acceptedConnectionLevel(fields map[string]string, pid string, options ParseOptions) bool {
	if fields["level"] == "info" {
		return true
	}
	// kdae 的 DNS 路由调试行（control/dns_controller_forwarder.go）也带 <->、network
	// 和 outbound，但只有真正的 TCP/UDP 新建连接行带目标 ip，避免把 DNS 查询计成连接。
	return fields["level"] == "debug" && fields["ip"] != "" &&
		options.CurrentPID != "" && pid == options.CurrentPID
}

// looksLikeConnection 只看原文：带连接标记，且带 dae 连接日志特有的字段名。
// Netkit 设备对之类的普通 <-> 日志没有这些字段，不会误报。
func looksLikeConnection(message string) bool {
	return strings.Contains(message, connectionMarker) &&
		strings.Contains(message, "outbound=") && strings.Contains(message, "network=")
}

func connectionCandidate(fields map[string]string) bool {
	if !strings.Contains(fields["msg"], connectionMarker) {
		return false
	}
	// kdae 还会用 <-> 描述 Netkit 设备对。只有同时带连接元数据的日志才进入
	// 严格校验，普通接口生命周期日志既不是连接，也不应制造格式变化告警。
	return fields["network"] != "" || fields["outbound"] != "" || fields["dialer"] != "" ||
		fields["ip"] != "" || fields["sniffed"] != ""
}

type parseOutcome uint8

const (
	parseOK parseOutcome = iota
	parseFailed
)

func parseEvent(timestamp time.Time, fields map[string]string) (Event, parseOutcome) {
	network, valid := normalizeNetwork(fields["network"])
	if !valid || fields["outbound"] == "" {
		return Event{}, parseFailed
	}
	source, target, found := strings.Cut(fields["msg"], connectionMarker)
	if !found || strings.TrimSpace(source) == "" || strings.TrimSpace(target) == "" {
		return Event{}, parseFailed
	}

	event := Event{
		Timestamp: timestamp,
		Network:   network,
		Src:       strings.TrimSpace(source),
		Target:    strings.TrimSpace(target),
		DstAddr:   fields["ip"],
		Sniffed:   fields["sniffed"],
		Outbound:  fields["outbound"],
		Dialer:    fields["dialer"],
		Pname:     fields["pname"],
		Mac:       fields["mac"],
	}
	destination, destinationValid := parseAddrPort(event.DstAddr)
	if destinationValid {
		event.DstAddr = destination.String()
	}
	if port, localhost := strings.CutPrefix(event.Src, "localhost:"); localhost && destinationValid {
		if parsed, err := strconv.ParseUint(port, 10, 16); err == nil {
			event.Src = netip.AddrPortFrom(destination.Addr(), uint16(parsed)).String()
		}
	} else if address, valid := parseAddrPort(event.Src); valid {
		event.Src = address.String()
	}
	return event, parseOK
}

// Key 是连接的唯一标识：API 用 dae 的编号，日志用内容拼成。
func (event Event) Key() string {
	if event.ID != "" {
		return event.ID
	}
	return strconv.Quote(event.Network) + strconv.Quote(event.Src) + strconv.Quote(event.Target) +
		strconv.Quote(event.Outbound) + strconv.Quote(event.Dialer) + "|" +
		event.Timestamp.UTC().Format(time.RFC3339Nano)
}

func normalizeNetwork(value string) (string, bool) {
	switch value {
	case "tcp", "tcp4", "tcp6":
		return "tcp", true
	case "udp", "udp4", "udp6":
		return "udp", true
	default:
		return "", false
	}
}

func parseAddrPort(value string) (netip.AddrPort, bool) {
	address, err := netip.ParseAddrPort(value)
	if err != nil {
		return netip.AddrPort{}, false
	}
	return netip.AddrPortFrom(address.Addr().Unmap(), address.Port()), true
}
