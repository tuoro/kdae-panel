package daeapi

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

const GroupKindSelect, GroupKindPin, GroupKindNone = "select", "pin", "none"

var groupKinds = map[string]string{"selector": GroupKindSelect, "urltest": GroupKindPin, "random": GroupKindPin}

// ErrProbeQueueFull 表示测速提交时 dae 的队列已满。
var ErrProbeQueueFull = errors.New("dae 测速队列已满")

type Group struct {
	ID      string   `json:"id"`
	Name    string   `json:"name"`
	Policy  string   `json:"policy"`
	Kind    string   `json:"kind"`
	TCP     *string  `json:"tcp"`
	UDP     *string  `json:"udp"`
	Pinned  bool     `json:"pinned"`
	Members []string `json:"members"`
}

type NodeHealth struct {
	State     string   `json:"state"`
	LatencyMS *float64 `json:"latencyMs"`
	At        *int64   `json:"at"`
}

type Node struct {
	ID           string      `json:"id"`
	Name         string      `json:"name"`
	Protocol     string      `json:"protocol"`
	Subscription string      `json:"subscription"`
	TCP          *NodeHealth `json:"tcp"`
	UDP          *NodeHealth `json:"udp"`
}

type Subscription struct {
	Tag       string `json:"tag"`
	Nodes     int    `json:"nodes"`
	UpdatedAt *int64 `json:"updatedAt"`
	Error     string `json:"error"`
}

type GroupsResponse struct {
	Groups        []Group        `json:"groups"`
	Nodes         []Node         `json:"nodes"`
	Subscriptions []Subscription `json:"subscriptions"`
}

type ProbeResult struct {
	ID        string   `json:"id"`
	State     string   `json:"state"`
	LatencyMS *float64 `json:"latencyMs"`
	At        *int64   `json:"at"`
	Error     string   `json:"error"`
}

type daeNode struct {
	ID              string      `json:"id"`
	Name            string      `json:"name"`
	Protocol        string      `json:"protocol"`
	SubscriptionTag string      `json:"subscription_tag"`
	GroupIDs        []string    `json:"group_ids"`
	Health          []daeHealth `json:"health"`
}

type daeHealth struct {
	Transport  string   `json:"transport"`
	Purpose    string   `json:"purpose"`
	State      string   `json:"state"`
	LatencyMS  *float64 `json:"latency_ms"`
	ObservedAt string   `json:"observed_at"`
}

type daeGroupSummary struct {
	ID     string `json:"id"`
	Name   string `json:"name"`
	Policy struct {
		Kind   string `json:"kind"`
		Native string `json:"native"`
	} `json:"policy"`
	Selection struct {
		TCPMemberID string `json:"tcp_member_id"`
		UDPMemberID string `json:"udp_member_id"`
	} `json:"selection"`
}

type daeGroupDetail struct {
	Runtime struct {
		Selection struct {
			TCP struct {
				Source string `json:"source"`
			} `json:"tcp"`
			UDP struct {
				Source string `json:"source"`
			} `json:"udp"`
		} `json:"selection"`
	} `json:"runtime"`
}

type daeProbeResult struct {
	MemberID   string   `json:"member_id"`
	State      string   `json:"state"`
	LatencyMS  *float64 `json:"latency_ms"`
	ObservedAt string   `json:"observed_at"`
	Error      string   `json:"error"`
}

// walkNodes 翻页读取 /nodes；连接名称解析和分组共用这一份翻页循环。
func (c *Client) walkNodes(ctx context.Context, settings daeconfig.APISettings, visit func(daeNode)) error {
	query := url.Values{"limit": {strconv.Itoa(fullPage)}}
	for round := 0; round < 20; round++ {
		var page struct {
			Nodes      []daeNode `json:"nodes"`
			NextCursor *string   `json:"next_cursor"`
		}
		if err := c.get(ctx, settings, "/api/v1/nodes", query, &page); err != nil {
			return err
		}
		for _, node := range page.Nodes {
			visit(node)
		}
		if page.NextCursor == nil || *page.NextCursor == "" {
			return nil
		}
		query.Set("cursor", *page.NextCursor)
	}
	return nil
}

func observedUnix(value string) *int64 {
	if value == "" {
		return nil
	}
	parsed, err := time.Parse(time.RFC3339Nano, value)
	if err != nil {
		return nil
	}
	seconds := parsed.Unix()
	return &seconds
}

func mergeHealth(records []daeHealth, transport string) *NodeHealth {
	health, checked := NodeHealth{State: "unavailable"}, 0
	for _, record := range records {
		if record.Purpose != "data" || record.Transport != transport {
			continue
		}
		checked++
		if observed := observedUnix(record.ObservedAt); observed != nil && (health.At == nil || *observed > *health.At) {
			health.At = observed
		}
		if record.State == "healthy" {
			health.State = "healthy"
			if record.LatencyMS != nil && (health.LatencyMS == nil || *record.LatencyMS < *health.LatencyMS) {
				health.LatencyMS = record.LatencyMS
			}
		}
	}
	// dae 对 IPv4、IPv6 各记一条。没有 IPv6 的网络里它会先失败，这时 IPv4 还在测，不能下“不可用”的结论。
	if health.State != "healthy" && checked < 2 {
		return nil
	}
	return &health
}

func (c *Client) Groups(ctx context.Context, settings daeconfig.APISettings) (GroupsResponse, error) {
	var summaries []daeGroupSummary
	if err := c.get(ctx, settings, "/api/v1/groups", nil, &summaries); err != nil {
		if status, _ := StatusOf(err); status == http.StatusNotFound {
			return GroupsResponse{}, &statusError{status: status, detail: "groups_unsupported"}
		}
		return GroupsResponse{}, err
	}

	nodes := make([]Node, 0)
	members := make(map[string][]string)
	if err := c.walkNodes(ctx, settings, func(raw daeNode) {
		nodes = append(nodes, Node{
			ID: raw.ID, Name: raw.Name, Protocol: raw.Protocol, Subscription: raw.SubscriptionTag,
			TCP: mergeHealth(raw.Health, "tcp"), UDP: mergeHealth(raw.Health, "udp"),
		})
		for _, groupID := range raw.GroupIDs {
			members[groupID] = append(members[groupID], raw.ID)
		}
	}); err != nil {
		return GroupsResponse{}, err
	}

	groups := make([]Group, 0, len(summaries))
	for _, summary := range summaries {
		kind := groupKinds[summary.Policy.Kind]
		if kind == "" {
			kind = GroupKindNone
		}
		group := Group{
			ID: summary.ID, Name: summary.Name, Policy: summary.Policy.Native, Kind: kind,
			Members: append([]string{}, members[summary.ID]...),
		}
		if summary.Selection.TCPMemberID != "" {
			group.TCP = &summary.Selection.TCPMemberID
		}
		if summary.Selection.UDPMemberID != "" {
			group.UDP = &summary.Selection.UDPMemberID
		}
		if kind == GroupKindPin {
			var detail daeGroupDetail
			if err := c.get(ctx, settings, "/api/v1/groups/"+url.PathEscape(summary.ID), nil, &detail); err != nil {
				return GroupsResponse{}, err
			}
			group.Pinned = detail.Runtime.Selection.TCP.Source == "override" ||
				detail.Runtime.Selection.UDP.Source == "override"
		}
		groups = append(groups, group)
	}
	return GroupsResponse{Groups: groups, Nodes: nodes, Subscriptions: c.subscriptions(ctx, settings)}, nil
}

// subscriptions 读不到就是空的，不耽误看节点。/providers 里的 url_redacted 在 kdae 上是带密钥的完整地址，不能往外传。
func (c *Client) subscriptions(ctx context.Context, settings daeconfig.APISettings) []Subscription {
	var page struct {
		Providers []struct {
			Name      string `json:"name"`
			Kind      string `json:"kind"`
			NodeCount int    `json:"node_count"`
			UpdatedAt string `json:"updated_at"`
			LastError struct {
				Code    string `json:"code"`
				Message string `json:"message"`
			} `json:"last_error"`
		} `json:"providers"`
	}
	subscriptions := make([]Subscription, 0)
	if err := c.get(ctx, settings, "/api/v1/providers", nil, &page); err != nil {
		return subscriptions
	}
	for _, provider := range page.Providers {
		if provider.Kind != "inline" {
			subscriptions = append(subscriptions, Subscription{
				Tag: provider.Name, Nodes: provider.NodeCount, UpdatedAt: observedUnix(provider.UpdatedAt),
				Error: sanitizeSubscriptionError(cmp.Or(provider.LastError.Message, provider.LastError.Code)),
			})
		}
	}
	return subscriptions
}

var (
	getErrorPrefix = regexp.MustCompile(`^Get "(?:[^"\\]|\\.)*":\s*`)
	urlInError     = regexp.MustCompile(`(?i)https?://[^\s"'<>]+`)
)

const urlTrailingPunctuation = ".,;:!?)]}，。；：！？）】》」』"

// sanitizeSubscriptionError 清掉订阅错误里的 URL 细节：去掉 Go 的 Get "…": 前缀，
// 其他位置只留主机名，路径、查询、端口和凭据都不能外传。
func sanitizeSubscriptionError(message string) string {
	message = getErrorPrefix.ReplaceAllString(message, "")
	return urlInError.ReplaceAllStringFunc(message, urlHostname)
}

// urlHostname 把匹配到的 URL 换成主机名，句读标点原样保留。
func urlHostname(raw string) string {
	host := hostnameFromURL(raw)
	if host == "" {
		// 标点可能让 URL 解析失败：从末尾逐个剥掉再试，但返回时补回去。
		candidate := raw
		for len(candidate) > 0 {
			last, size := utf8.DecodeLastRuneInString(candidate)
			if !strings.ContainsRune(urlTrailingPunctuation, last) {
				break
			}
			candidate = candidate[:len(candidate)-size]
			if host = hostnameFromURL(candidate); host != "" {
				return host + raw[len(candidate):]
			}
		}
		// 连主机名都解析不出来就整段丢掉，宁可不留说明也不能把凭据带出去。
		return ""
	}
	suffix := ""
	for len(raw) > 0 {
		last, size := utf8.DecodeLastRuneInString(raw)
		if !strings.ContainsRune(urlTrailingPunctuation, last) {
			break
		}
		trimmed := raw[:len(raw)-size]
		if hostnameFromURL(trimmed) != host {
			break
		}
		suffix = string(last) + suffix
		raw = trimmed
	}
	return host + suffix
}

// hostnameFromURL 优先用 net/url 取主机名；坏端口等让它报错时再从 authority 里拆。
func hostnameFromURL(raw string) string {
	if parsed, err := url.Parse(raw); err == nil {
		if host := parsed.Hostname(); host != "" {
			return host
		}
	}
	colon := strings.Index(raw, "://")
	if colon < 0 {
		return ""
	}
	authority := raw[colon+3:]
	if end := strings.IndexAny(authority, "/?#"); end >= 0 {
		authority = authority[:end]
	}
	if at := strings.LastIndexByte(authority, '@'); at >= 0 {
		authority = authority[at+1:]
	}
	if strings.HasPrefix(authority, "[") {
		if end := strings.IndexByte(authority, ']'); end > 1 {
			return authority[1:end]
		}
		return ""
	}
	if port := strings.LastIndexByte(authority, ':'); port >= 0 {
		authority = authority[:port]
	}
	return authority
}

func (c *Client) SetSelection(ctx context.Context, settings daeconfig.APISettings, groupID, memberID string) error {
	path := "/api/v1/groups/" + url.PathEscape(groupID) + "/selection"
	return c.do(ctx, settings, http.MethodPut, path, nil, map[string]string{"member_id": memberID, "network": "both"}, nil)
}

func (c *Client) ClearSelection(ctx context.Context, settings daeconfig.APISettings, groupID string) error {
	path := "/api/v1/groups/" + url.PathEscape(groupID) + "/selection"
	return c.do(ctx, settings, http.MethodDelete, path, nil, nil, nil)
}

func (c *Client) ProbeGroup(ctx context.Context, settings daeconfig.APISettings, groupID string, members []string) ([]ProbeResult, error) {
	payload := map[string]any{
		"target":     map[string]string{"type": "group", "group_id": groupID},
		"members":    members,
		"kind":       "http",
		"transport":  []string{"tcp"},
		"ip_version": "ipv4",
		"warmth":     "cold",
	}
	var ticket struct {
		OperationID string `json:"operation_id"`
	}
	if err := c.do(ctx, settings, http.MethodPost, "/api/v1/probes", nil, payload, &ticket); err != nil {
		if status, _ := StatusOf(err); status == http.StatusServiceUnavailable {
			return nil, fmt.Errorf("%w: %w", ErrProbeQueueFull, err)
		}
		return nil, err
	}

	interval := c.ProbePollInterval
	for {
		var operation struct {
			Status string `json:"status"`
			Result struct {
				Results []daeProbeResult `json:"results"`
			} `json:"result"`
		}
		if err := c.get(ctx, settings, "/api/v1/operations/"+ticket.OperationID, nil, &operation); err != nil {
			return nil, err
		}
		if operation.Status == "succeeded" {
			results := make([]ProbeResult, len(operation.Result.Results))
			for index, result := range operation.Result.Results {
				results[index] = ProbeResult{
					ID: result.MemberID, State: result.State, LatencyMS: result.LatencyMS,
					At: observedUnix(result.ObservedAt), Error: result.Error,
				}
			}
			return results, nil
		}
		if operation.Status == "failed" {
			return nil, &statusError{status: http.StatusBadGateway, detail: "probe_failed"}
		}
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(interval):
		}
	}
}
