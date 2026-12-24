// Package daeapi 从 dae 的原生 HTTP API 读取连接记录。
//
// 日志只在连接建立时写一行，而且新版 kdae 要开 debug 才写；API 直接给出进行中与
// 最近结束的连接，与日志级别无关。API 从官方 dae v2.1.2、kdae 2026-11-26 的构建起
// 提供，默认关闭，要在配置里声明 api 段并重启 dae。
package daeapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"strconv"
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
	"github.com/tuoro/kdae-panel/internal/daeconn"
)

const (
	requestTimeout = 5 * time.Second
	// dae 的 live 解析最多等 12 秒；DNS 查询本身 5 秒。HTTP 超时要比它们长。
	traceTimeout    = 15 * time.Second
	dnsQueryTimeout = 10 * time.Second
	// 一页最多 1000 条，每条不到 1 KB；留足余量，同时挡住异常响应。
	responseLimit = 8 << 20
	// dae 单页的上限。首次读取要把保留的历史取全，用最大页；之后通常几条就够。
	fullPage  = 1000
	shortPage = 200
	// 出现没见过的节点编号时重新取节点表，但不超过这个频率。
	nodeRefreshInterval = 30 * time.Second

	defaultHistoryCapacity  = 2048
	defaultHistoryRetention = 900 * time.Second
)

// Batch 是一次读取的结果。
type Batch struct {
	Active []daeconn.Event
	// ActiveTotal 是 kdae 在截断前报告的进行中连接总数（total_tcp + total_udp）。
	// 官方 dae 行为不同时这些字段按缺省 0 处理，其余字段照常解析，不报错。
	ActiveTotal int
	// ActiveTruncated 为真表示进行中的连接超过单页上限，缺席的不能当成已结束。
	ActiveTruncated bool
	// Closed 只含上次之后新结束的连接。
	Closed []daeconn.Event
	// CoveredSince 为零值表示与上次读取首尾相接；否则表示历史只能保证从该时间起完整。
	CoveredSince time.Time
}

// Client 读取 dae 的 API。零值不可用，用 New 创建。
type Client struct {
	http *http.Client
	now  func() time.Time
	// ProbePollInterval 是等待测速任务时的轮询间隔；测试可替换。
	ProbePollInterval time.Duration

	mu             sync.Mutex
	nodes          map[string]string
	nodesFetchedAt time.Time
}

func New() *Client {
	return &Client{
		http: &http.Client{
			// 请求带着密钥，只能直达本机的 dae：不走环境变量里的代理，也不跟随跳转。
			// 超时按请求在 do 里设置；这里不设总超时，否则 trace 和 DNS 查询也会被截在 5 秒。
			Transport: &http.Transport{
				Proxy:               nil,
				DialContext:         (&net.Dialer{Timeout: 2 * time.Second}).DialContext,
				MaxIdleConnsPerHost: 2,
				IdleConnTimeout:     time.Minute,
			},
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
		},
		now:               time.Now,
		nodes:             make(map[string]string),
		ProbePollInterval: 200 * time.Millisecond,
	}
}

// ErrUnreachable 表示连不上 dae API 或连接中断。
var ErrUnreachable = errors.New("dae API 不可达")

// ErrResolveTimeout 表示等 dae 查 DNS 的请求超时，或 dae 报 503。
var ErrResolveTimeout = errors.New("dae DNS 查询超时")

// statusError 保留状态码，供翻页逻辑识别游标失效。
type statusError struct {
	status int
	detail string
}

func (err *statusError) Error() string {
	if err.status == http.StatusUnauthorized {
		return "dae API 不接受当前密钥；配置里的密钥改过之后要重启 dae 才生效"
	}
	if err.detail != "" {
		return fmt.Sprintf("dae API 返回 %d：%s", err.status, err.detail)
	}
	return fmt.Sprintf("dae API 返回 %d", err.status)
}

// SecretRejected 表示对面确实是 dae，只是密钥对不上：配置改过、dae 还没重启。
func SecretRejected(err error) bool {
	var failure *statusError
	return errors.As(err, &failure) && failure.status == http.StatusUnauthorized && failure.detail == "authentication_required"
}

// baseURL 把监听地址换成可以连接的地址：通配监听改连回环。
func baseURL(listen string) (string, error) {
	address, err := netip.ParseAddrPort(listen)
	if err != nil {
		return "", fmt.Errorf("api.listen %q 无效: %w", listen, err)
	}
	if address.Addr().IsUnspecified() {
		loopback := netip.AddrFrom4([4]byte{127, 0, 0, 1})
		if address.Addr().Is6() {
			loopback = netip.IPv6Loopback()
		}
		address = netip.AddrPortFrom(loopback, address.Port())
	}
	return "http://" + address.String(), nil
}

func (c *Client) get(ctx context.Context, settings daeconfig.APISettings, path string, query url.Values, target any) error {
	return c.do(ctx, settings, http.MethodGet, path, query, nil, target)
}

func (c *Client) do(ctx context.Context, settings daeconfig.APISettings, method, path string, query url.Values, input, target any) error {
	return c.request(ctx, settings, requestTimeout, method, path, query, input, target)
}

// resolve 发一个要 dae 去查 DNS 的请求：等得比 dae 自己的时限久，超时单独报。
func (c *Client) resolve(ctx context.Context, settings daeconfig.APISettings, timeout time.Duration, path string, input, target any) error {
	err := c.request(ctx, settings, timeout, http.MethodPost, path, nil, input, target)
	if err == nil {
		return nil
	}
	if errors.Is(err, context.Canceled) {
		return err
	}
	if errors.Is(err, context.DeadlineExceeded) {
		return ErrResolveTimeout
	}
	if status, _ := StatusOf(err); status == http.StatusServiceUnavailable {
		return ErrResolveTimeout
	}
	return err
}

func (c *Client) request(ctx context.Context, settings daeconfig.APISettings, timeout time.Duration, method, path string, query url.Values, input, target any) error {
	ctx, cancel := context.WithTimeout(ctx, timeout)
	defer cancel()
	base, err := baseURL(settings.Listen)
	if err != nil {
		return fmt.Errorf("%w: %w", ErrUnreachable, err)
	}
	endpoint := base + path
	if len(query) > 0 {
		endpoint += "?" + query.Encode()
	}
	var payload io.Reader
	if input != nil {
		encoded, err := json.Marshal(input)
		if err != nil {
			return fmt.Errorf("编码 dae API 请求: %w", err)
		}
		payload = bytes.NewReader(encoded)
	}
	request, err := http.NewRequestWithContext(ctx, method, endpoint, payload)
	if err != nil {
		return err
	}
	if input != nil {
		request.Header.Set("Content-Type", "application/json")
	}
	if settings.Secret != "" {
		request.Header.Set("Authorization", "Bearer "+settings.Secret)
	}
	response, err := c.http.Do(request)
	if err != nil {
		return fmt.Errorf("%w: 连接 dae API: %w", ErrUnreachable, err)
	}
	defer func() { _ = response.Body.Close() }()
	body, err := io.ReadAll(io.LimitReader(response.Body, responseLimit+1))
	if err != nil {
		return fmt.Errorf("%w: 读取 dae API 响应: %w", ErrUnreachable, err)
	}
	if len(body) > responseLimit {
		return errors.New("dae API 响应过大")
	}
	if response.StatusCode < http.StatusOK || response.StatusCode >= http.StatusMultipleChoices {
		var failure struct {
			Error struct {
				Code string `json:"code"`
			} `json:"error"`
		}
		_ = json.Unmarshal(body, &failure)
		return &statusError{status: response.StatusCode, detail: failure.Error.Code}
	}
	// 202 和 204 都算成功；204、DELETE 等空响应体不需要解析 JSON。
	if target == nil || len(body) == 0 {
		return nil
	}
	if err := json.Unmarshal(body, target); err != nil {
		return fmt.Errorf("解析 dae API 响应: %w", err)
	}
	return nil
}

// StatusOf 取出 dae API 的 HTTP 状态码与错误码，供调用方映射成面板自己的错误。
func StatusOf(err error) (status int, code string) {
	var failure *statusError
	if errors.As(err, &failure) {
		return failure.status, failure.detail
	}
	return 0, ""
}

// CloseConnection 断开一条连接。已经不在了也算成功。
func (c *Client) CloseConnection(ctx context.Context, settings daeconfig.APISettings, id string) error {
	err := c.do(ctx, settings, http.MethodDelete, "/api/v1/connections/"+url.PathEscape(id), nil, nil, nil)
	if status, _ := StatusOf(err); status == http.StatusNotFound {
		return nil
	}
	return err
}

// Ping 确认 API 已经在监听，并且接受配置里的密钥。
func (c *Client) Ping(ctx context.Context, settings daeconfig.APISettings) error {
	var version struct {
		API struct {
			Major int `json:"major"`
		} `json:"api"`
	}
	if err := c.get(ctx, settings, "/api/v1/version", nil, &version); err != nil {
		return err
	}
	if version.API.Major != 1 {
		return fmt.Errorf("不支持的 dae API 版本 %d", version.API.Major)
	}
	return nil
}

type connectionRecord struct {
	FlowID        *string  `json:"flow_id"`
	Pname         *string  `json:"pname"`
	Src           string   `json:"src"`
	Dst           string   `json:"dst"`
	Domain        *string  `json:"domain"`
	Outbound      *string  `json:"outbound"`
	Chain         []string `json:"chain"`
	StartedAt     *string  `json:"started_at"`
	UploadBytes   *string  `json:"upload_bytes"`
	DownloadBytes *string  `json:"download_bytes"`
}

type flowRecord struct {
	ID        string   `json:"id"`
	Network   string   `json:"network"`
	Pname     *string  `json:"pname"`
	Outbound  *string  `json:"outbound"`
	Chain     []string `json:"chain"`
	StartedAt *string  `json:"started_at"`
	EndedAt   *string  `json:"ended_at"`
	Input     *struct {
		Src    *string `json:"src"`
		Dst    *string `json:"dst"`
		Domain *string `json:"domain"`
	} `json:"input"`
}

// Collect 读取进行中的连接，以及 known 认不出的已结束连接。
func (c *Client) Collect(ctx context.Context, settings daeconfig.APISettings, known func(id string) bool) (Batch, error) {
	// 先读进行中再读已结束：两次读取之间结束的连接会落在后一份里，不会两边都漏。
	var connections struct {
		Truncated bool               `json:"truncated"`
		TotalTCP  int                `json:"total_tcp"`
		TotalUDP  int                `json:"total_udp"`
		TCP       []connectionRecord `json:"tcp"`
		UDP       []connectionRecord `json:"udp"`
	}
	query := url.Values{"limit": {strconv.Itoa(fullPage)}}
	if err := c.get(ctx, settings, "/api/v1/connections", query, &connections); err != nil {
		return Batch{}, err
	}
	closed, reachedKnown, expired, err := c.walkFlows(ctx, settings, known)
	if err != nil {
		return Batch{}, err
	}
	batch := Batch{
		ActiveTotal:     connections.TotalTCP + connections.TotalUDP,
		ActiveTruncated: connections.Truncated,
	}
	if !reachedKnown {
		batch.CoveredSince = c.coveredSince(ctx, settings, closed, expired)
	}

	c.resolveNodes(ctx, settings, connections.TCP, connections.UDP, closed)
	c.mu.Lock()
	defer c.mu.Unlock()
	for network, records := range map[string][]connectionRecord{"tcp": connections.TCP, "udp": connections.UDP} {
		for _, record := range records {
			if event, ok := c.activeEvent(network, record); ok {
				batch.Active = append(batch.Active, event)
			}
		}
	}
	for _, record := range closed {
		if event, ok := c.closedEvent(record); ok {
			batch.Closed = append(batch.Closed, event)
		}
	}
	return batch, nil
}

// readFlows 读取一页已结束的连接，遇到 known 就停下。
func (c *Client) readFlows(ctx context.Context, settings daeconfig.APISettings, known func(string) bool, limit int, cursor string) (flows []flowRecord, reachedKnown bool, next string, err error) {
	query := url.Values{"limit": {strconv.Itoa(limit)}}
	if cursor != "" {
		query.Set("cursor", cursor)
	}
	var page struct {
		Flows      []flowRecord `json:"flows"`
		NextCursor *string      `json:"next_cursor"`
	}
	if err := c.get(ctx, settings, "/api/v1/flows", query, &page); err != nil {
		return nil, false, "", err
	}
	for _, flow := range page.Flows {
		if known(flow.ID) {
			return flows, true, "", nil
		}
		flows = append(flows, flow)
	}
	if page.NextCursor != nil {
		next = *page.NextCursor
	}
	return flows, false, next, nil
}

// walkFlows 从最新往旧读取已结束的连接，遇到认识的记录就停。先取小页，正常流量
// 一次请求就够；接不上时改取最大页，避免繁忙历史环里游标刚拿到就失效；仍接不上
// 才继续翻页。翻页失效时保留已读部分并报告缺口，不能当成完整历史。
func (c *Client) walkFlows(ctx context.Context, settings daeconfig.APISettings, known func(string) bool) (flows []flowRecord, reachedKnown, expired bool, err error) {
	flows, reachedKnown, next, err := c.readFlows(ctx, settings, known, shortPage, "")
	if err != nil || reachedKnown {
		return flows, reachedKnown, false, err
	}
	if next != "" {
		flows, reachedKnown, next, err = c.readFlows(ctx, settings, known, fullPage, "")
		if err != nil || reachedKnown {
			return flows, reachedKnown, false, err
		}
	}
	for next != "" {
		page, hitKnown, cursor, err := c.readFlows(ctx, settings, known, fullPage, next)
		if err != nil {
			var failure *statusError
			if errors.As(err, &failure) && failure.status == http.StatusGone {
				return flows, false, true, nil
			}
			return nil, false, false, err
		}
		flows = append(flows, page...)
		if hitKnown {
			return flows, true, false, nil
		}
		// 历史环最多 2048 条，翻过这个数仍有下一页说明对方行为异常。
		if len(page) == 0 || len(flows) > 2*defaultHistoryCapacity {
			return flows, false, false, nil
		}
		next = cursor
	}
	return flows, false, false, nil
}

// coveredSince 计算本次读取能保证从何时起没有遗漏：历史按时间和条数两头受限。
// partial 表示翻页因游标失效只拿到了最新一段，只能保证到最旧一条的结束时间。
func (c *Client) coveredSince(ctx context.Context, settings daeconfig.APISettings, flows []flowRecord, partial bool) time.Time {
	capacity, retention := defaultHistoryCapacity, defaultHistoryRetention
	var limits struct {
		Flows struct {
			MaxFlows         int `json:"max_flows"`
			RetentionSeconds int `json:"retention_seconds"`
		} `json:"flows"`
	}
	// 读不到就按默认值算：两者都是上限，用户只能往小了调。
	if err := c.get(ctx, settings, "/api/v1/runtime/settings", nil, &limits); err == nil {
		if limits.Flows.MaxFlows > 0 {
			capacity = limits.Flows.MaxFlows
		}
		if limits.Flows.RetentionSeconds > 0 {
			retention = time.Duration(limits.Flows.RetentionSeconds) * time.Second
		}
	}
	since := c.now().Add(-retention)
	if partial {
		oldest := c.now()
		if len(flows) > 0 {
			if ended := parseTime(flows[len(flows)-1].EndedAt); ended != nil {
				oldest = *ended
			}
		}
		if oldest.Before(since) {
			oldest = since
		}
		return oldest.UTC()
	}
	if len(flows) >= capacity {
		if oldest := parseTime(flows[len(flows)-1].EndedAt); oldest != nil && oldest.After(since) {
			since = *oldest
		}
	}
	return since.UTC()
}

// resolveNodes 保证 chain 里的节点编号都有名字。取不到时照常返回连接，只是少一个节点名。
func (c *Client) resolveNodes(ctx context.Context, settings daeconfig.APISettings, tcp, udp []connectionRecord, flows []flowRecord) {
	c.mu.Lock()
	unknown := false
	check := func(chain []string) {
		if id := nodeID(chain); id != "" {
			if _, ok := c.nodes[id]; !ok {
				unknown = true
			}
		}
	}
	for _, record := range tcp {
		check(record.Chain)
	}
	for _, record := range udp {
		check(record.Chain)
	}
	for _, record := range flows {
		check(record.Chain)
	}
	due := c.now().Sub(c.nodesFetchedAt) >= nodeRefreshInterval
	if unknown && due {
		c.nodesFetchedAt = c.now()
	}
	c.mu.Unlock()
	if !unknown || !due {
		return
	}

	names := make(map[string]string)
	_ = c.walkNodes(ctx, settings, func(node daeNode) {
		names[node.ID] = node.Name
	})
	if len(names) == 0 {
		return
	}
	c.mu.Lock()
	c.nodes = names
	c.mu.Unlock()
}

// nodeID 取出站链里的节点编号。链的第一项是组，直连等内置出站没有节点。
func nodeID(chain []string) string {
	if len(chain) < 2 {
		return ""
	}
	return chain[len(chain)-1]
}

func (c *Client) activeEvent(network string, record connectionRecord) (daeconn.Event, bool) {
	event, ok := c.event(network, value(record.FlowID), record.Src, record.Dst, value(record.Domain), record.StartedAt)
	if !ok {
		return daeconn.Event{}, false
	}
	event.State = daeconn.StateActive
	event.Outbound, event.Dialer, event.Pname = value(record.Outbound), c.nodes[nodeID(record.Chain)], value(record.Pname)
	event.UploadBytes, event.DownloadBytes = parseBytes(record.UploadBytes), parseBytes(record.DownloadBytes)
	return event, true
}

func (c *Client) closedEvent(record flowRecord) (daeconn.Event, bool) {
	if record.Input == nil {
		return daeconn.Event{}, false
	}
	event, ok := c.event(record.Network, record.ID, value(record.Input.Src), value(record.Input.Dst), value(record.Input.Domain), record.StartedAt)
	if !ok {
		return daeconn.Event{}, false
	}
	event.State = daeconn.StateClosed
	event.EndedAt = parseTime(record.EndedAt)
	event.Outbound, event.Dialer, event.Pname = value(record.Outbound), c.nodes[nodeID(record.Chain)], value(record.Pname)
	return event, true
}

// event 填充两种记录共有的部分。
func (c *Client) event(network, id, src, dst, domain string, startedAt *string) (daeconn.Event, bool) {
	started := parseTime(startedAt)
	source, err := netip.ParseAddrPort(src)
	if id == "" || err != nil || started == nil || (network != "tcp" && network != "udp") {
		return daeconn.Event{}, false
	}
	// QUIC 以外的 UDP 按来源建会话，没有单一目标，dae 给的是空或 "invalid AddrPort"。
	destination, _ := netip.ParseAddrPort(dst)
	event := daeconn.Event{ID: id, Timestamp: *started, Network: network}
	event.SetEndpoints(source, destination, domain)
	return event, true
}

func value(pointer *string) string {
	if pointer == nil {
		return ""
	}
	return *pointer
}

func parseTime(value *string) *time.Time {
	if value == nil {
		return nil
	}
	parsed, err := time.Parse(time.RFC3339, *value)
	if err != nil {
		return nil
	}
	parsed = parsed.UTC()
	return &parsed
}

// parseBytes 解析十进制字符串形式的字节数；UDP 等没有计数的连接为空。
func parseBytes(value *string) *uint64 {
	if value == nil {
		return nil
	}
	parsed, err := strconv.ParseUint(*value, 10, 64)
	if err != nil {
		return nil
	}
	return &parsed
}
