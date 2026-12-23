package daeapi

import (
	"context"
	"net/http"
	"strconv"
	"strings"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

// TraceRequest 是面板规则测试的输入。Address 非空时按 IP 直接匹配，否则按域名实时解析。
type TraceRequest struct {
	Network    string `json:"network"`
	Domain     string `json:"domain"`
	Address    string `json:"address"`
	Port       int    `json:"port"`
	Client     string `json:"client"`
	ClientPort int    `json:"clientPort"`
	Process    string `json:"process"`
}

// TraceRule 是裁剪后的一条规则；Index 为 -1 表示其余流量。
type TraceRule struct {
	Index   int    `json:"index"`
	Text    string `json:"text"`
	Matched bool   `json:"matched"`
}

// TraceResult 是一个目标地址的去向和判断过程。
type TraceResult struct {
	Address  string      `json:"address"`
	Outbound string      `json:"outbound"`
	Missing  []string    `json:"missing"`
	Rules    []TraceRule `json:"rules"`
}

// TraceLookup 是 live 解析时 dae 做的一次 DNS 查询。
type TraceLookup struct {
	Type      string   `json:"type"`
	Status    string   `json:"status"`
	Upstream  string   `json:"upstream"`
	Addresses []string `json:"addresses"`
}

type TraceResponse struct {
	Results []TraceResult `json:"results"`
	Lookups []TraceLookup `json:"lookups"`
}

type daeTraceRequest struct {
	Input   daeTraceInput `json:"input"`
	Resolve string        `json:"resolve"`
}

type daeTraceInput struct {
	Network string `json:"network"`
	Domain  string `json:"domain"`
	DstIP   string `json:"dst_ip,omitempty"`
	DstPort int    `json:"dst_port"`
	SrcIP   string `json:"src_ip,omitempty"`
	SrcPort int    `json:"src_port"`
	// 局域网设备没有进程名；不传 pname 会让常见规则无法判断，所以空字符串也要发出去。
	Pname string `json:"pname"`
	DSCP  int    `json:"dscp"`
}

type daeTraceResponse struct {
	Evaluations []struct {
		DstIP         string   `json:"dst_ip"`
		Outbound      *string  `json:"outbound"`
		MissingInputs []string `json:"missing_inputs"`
		Rules         []struct {
			RuleID     string `json:"rule_id"`
			Expression string `json:"expression"`
			Result     string `json:"result"`
		} `json:"rules"`
	} `json:"evaluations"`
	DNS []struct {
		QType     string   `json:"qtype"`
		Status    string   `json:"status"`
		Upstream  *string  `json:"upstream"`
		Addresses []string `json:"addresses"`
	} `json:"dns"`
}

func (c *Client) Trace(ctx context.Context, settings daeconfig.APISettings, input TraceRequest) (TraceResponse, error) {
	payload := daeTraceRequest{
		Resolve: "live",
		Input: daeTraceInput{
			Network: input.Network,
			Domain:  input.Domain,
			DstPort: input.Port,
			SrcIP:   input.Client,
			SrcPort: input.ClientPort,
			Pname:   input.Process,
			DSCP:    0,
		},
	}
	if payload.Input.SrcPort == 0 {
		payload.Input.SrcPort = 50000
	}
	if input.Address != "" {
		payload.Resolve = "none"
		payload.Input.DstIP = input.Address
	}
	// 只有 IP 时把 IP 文字当域名传：域名规则不会命中，!domain(…) 也能正常判断。
	if payload.Input.Domain == "" {
		payload.Input.Domain = input.Address
	}

	var raw daeTraceResponse
	if err := c.do(ctx, settings, http.MethodPost, "/api/v1/routing/trace", nil, payload, &raw); err != nil {
		return TraceResponse{}, err
	}
	response := TraceResponse{
		Results: make([]TraceResult, 0, len(raw.Evaluations)),
		Lookups: make([]TraceLookup, 0, len(raw.DNS)),
	}
	for _, evaluation := range raw.Evaluations {
		result := TraceResult{
			Address:  evaluation.DstIP,
			Outbound: value(evaluation.Outbound),
			Missing:  append([]string{}, evaluation.MissingInputs...),
			Rules:    make([]TraceRule, 0, len(evaluation.Rules)),
		}
		for _, rule := range evaluation.Rules {
			index, ok := traceRuleIndex(rule.RuleID)
			if !ok || (index >= 0 && rule.Result != "matched" && rule.Result != "indeterminate") {
				continue
			}
			result.Rules = append(result.Rules, TraceRule{
				Index: index, Text: rule.Expression, Matched: rule.Result == "matched",
			})
		}
		response.Results = append(response.Results, result)
	}
	for _, lookup := range raw.DNS {
		response.Lookups = append(response.Lookups, TraceLookup{
			Type: lookup.QType, Status: lookup.Status, Upstream: value(lookup.Upstream),
			Addresses: append([]string{}, lookup.Addresses...),
		})
	}
	return response, nil
}

func traceRuleIndex(id string) (int, bool) {
	if id == "traffic:fallback" {
		return -1, true
	}
	number, ok := strings.CutPrefix(id, "traffic:")
	if !ok {
		return 0, false
	}
	index, err := strconv.Atoi(number)
	return index, err == nil
}
