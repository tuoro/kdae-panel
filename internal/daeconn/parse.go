// Package daeconn 从 dae 的公开输出读取连接记录。
//
// 日志提供连接建立流水；API 提供进行中与最近结束的连接。
package daeconn

import (
	"cmp"
	"net"
	"net/netip"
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

// Event 是一条连接。地址在读入时就拆好，之后的筛选、统计和页面都不再解析。
type Event struct {
	// ID 是 dae 给的编号；日志没有编号，由那一行的内容拼成。
	ID        string    `json:"id"`
	Timestamp time.Time `json:"at"`
	Network   string    `json:"network"` // tcp 或 udp
	Client    string    `json:"client"`
	Mac       string    `json:"-"`
	// Host 是域名，没有就是 IP。一个 UDP 会话可以对应多个目标，这时三项都为空。
	Host     string `json:"host,omitempty"`
	Port     uint16 `json:"port,omitempty"`
	Address  string `json:"address,omitempty"`
	Outbound string `json:"group,omitempty"`
	Dialer   string `json:"node,omitempty"`
	Pname    string `json:"process,omitempty"`

	// 以下字段只有从 dae 的 API 读取时才有；日志只在建立时写一行，给不出后续状态。
	State         string     `json:"state,omitempty"`
	EndedAt       *time.Time `json:"endedAt,omitempty"`
	UploadBytes   *uint64    `json:"upload,omitempty"` // 空表示不知道，和零不同
	DownloadBytes *uint64    `json:"download,omitempty"`
	UploadRate    *uint64    `json:"uploadRate,omitempty"`
	DownloadRate  *uint64    `json:"downloadRate,omitempty"`
}

// SetEndpoints 填写连接的两端。destination 可以无效，domain 可以为空。
func (event *Event) SetEndpoints(source, destination netip.AddrPort, domain string) {
	event.Client = source.Addr().Unmap().String()
	event.Host = strings.ToLower(strings.TrimSuffix(domain, "."))
	if !destination.IsValid() {
		return
	}
	address := destination.Addr().Unmap()
	event.Port = destination.Port()
	event.Address = netip.AddrPortFrom(address, event.Port).String()
	event.Host = cmp.Or(event.Host, address.String())
}

// LastAt 是这条连接最近一次有动静的时间：结束了就是结束时间，否则是建立时间。
func (event Event) LastAt() time.Time {
	if event.EndedAt != nil {
		return *event.EndedAt
	}
	return event.Timestamp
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
			// continue，连接页安静地变成空白，没有任何告警。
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
		if event, ok := parseEvent(line.Timestamp, fields); ok {
			events = append(events, event)
		} else {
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

func parseEvent(timestamp time.Time, fields map[string]string) (Event, bool) {
	source, target, _ := strings.Cut(fields["msg"], connectionMarker)
	source, target = strings.TrimSpace(source), strings.TrimSpace(target)
	network := strings.TrimRight(fields["network"], "46")
	if (network != "tcp" && network != "udp") || fields["outbound"] == "" || target == "" {
		return Event{}, false
	}
	destination, _ := netip.ParseAddrPort(fields["ip"])
	// 客户端连到自己时 dae 写成 localhost，还原成实际地址。
	if port, local := strings.CutPrefix(source, "localhost:"); local && destination.IsValid() {
		source = net.JoinHostPort(destination.Addr().String(), port)
	}
	client, err := netip.ParseAddrPort(source)
	if err != nil {
		return Event{}, false
	}
	event := Event{
		Timestamp: timestamp,
		Network:   network,
		Mac:       strings.TrimPrefix(fields["mac"], "00:00:00:00:00:00"), // 本机发起的连接没有 MAC
		Outbound:  fields["outbound"],
		Dialer:    fields["dialer"],
		Pname:     fields["pname"],
	}
	event.ID = strings.Join([]string{
		timestamp.UTC().Format(time.RFC3339Nano), network, source, target, event.Outbound, event.Dialer,
	}, " ")
	host, _, _ := net.SplitHostPort(target)
	event.SetEndpoints(client, destination, cmp.Or(fields["sniffed"], host))
	return event, true
}
