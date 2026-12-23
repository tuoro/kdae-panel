package daeapi

import (
	"context"
	"fmt"
	"net/http"
	"net/netip"
	"net/url"
	"strconv"
	"strings"

	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

type DNSAnswer struct {
	Type string `json:"type"`
	TTL  int    `json:"ttl"`
	Data string `json:"data"`
}

type DNSLogRecord struct {
	ID        string      `json:"id"`
	At        string      `json:"at"`
	Name      string      `json:"name"`
	Type      string      `json:"type"`
	Client    string      `json:"client"`
	Status    string      `json:"status"`
	Cached    bool        `json:"cached"`
	Upstream  string      `json:"upstream"`
	ElapsedMS float64     `json:"elapsedMs"`
	Answers   []DNSAnswer `json:"answers"`
}

type DNSLogResponse struct {
	Reset   bool           `json:"reset"`
	Records []DNSLogRecord `json:"records"`
}

type DNSQueryResult struct {
	Type      string      `json:"type"`
	Status    string      `json:"status"`
	Upstream  string      `json:"upstream"`
	ElapsedMS float64     `json:"elapsedMs"`
	Answers   []DNSAnswer `json:"answers"`
}

type DNSQueryResponse struct {
	Results []DNSQueryResult `json:"results"`
}

type DNSCacheResponse struct {
	Entries int `json:"entries"`
}

type DNSCacheFlushResponse struct {
	Deleted int `json:"deleted"`
}

type daeDNSAnswer struct {
	Name string `json:"name"`
	Type string `json:"type"`
	TTL  int    `json:"ttl"`
	Data string `json:"data"`
}

type daeDNSRecord struct {
	ID         string  `json:"id"`
	ObservedAt string  `json:"observed_at"`
	Src        *string `json:"src"`
	Question   struct {
		Name string `json:"name"`
		Type string `json:"type"`
	} `json:"question"`
	Status    string         `json:"status"`
	Cached    bool           `json:"cached"`
	Upstream  *string        `json:"upstream"`
	ElapsedMS float64        `json:"elapsed_ms"`
	Answers   []daeDNSAnswer `json:"answers"`
}

func dnsAnswers(answers []daeDNSAnswer) []DNSAnswer {
	result := make([]DNSAnswer, 0, len(answers))
	for _, answer := range answers {
		result = append(result, DNSAnswer{Type: answer.Type, TTL: answer.TTL, Data: answer.Data})
	}
	return result
}

func dnsLogID(record daeDNSRecord) string {
	return record.ObservedAt + ":" + record.ID
}

func (c *Client) readDNSLog(ctx context.Context, settings daeconfig.APISettings, limit int) ([]daeDNSRecord, int, error) {
	var page struct {
		Total   int            `json:"total"`
		Records []daeDNSRecord `json:"records"`
	}
	query := url.Values{"limit": {strconv.Itoa(limit)}}
	if err := c.get(ctx, settings, "/api/v1/dns/log", query, &page); err != nil {
		return nil, 0, err
	}
	return page.Records, page.Total, nil
}

func mapDNSLog(records []daeDNSRecord) []DNSLogRecord {
	result := make([]DNSLogRecord, 0, len(records))
	for _, record := range records {
		result = append(result, DNSLogRecord{
			ID:        dnsLogID(record),
			At:        record.ObservedAt,
			Name:      strings.TrimSuffix(record.Question.Name, "."),
			Type:      record.Question.Type,
			Client:    dnsLogClient(record.Src),
			Status:    record.Status,
			Cached:    record.Cached,
			Upstream:  value(record.Upstream),
			ElapsedMS: record.ElapsedMS,
			Answers:   dnsAnswers(record.Answers),
		})
	}
	return result
}

func dnsLogClient(src *string) string {
	if src == nil {
		return ""
	}
	if address, err := netip.ParseAddrPort(*src); err == nil {
		return address.Addr().Unmap().String()
	}
	if address, err := netip.ParseAddr(*src); err == nil {
		return address.Unmap().String()
	}
	return ""
}

func dnsLogCursorIndex(records []daeDNSRecord, after string) int {
	for index, record := range records {
		if dnsLogID(record) == after {
			return index
		}
	}
	return -1
}

// DNSLog 读取查询日志。dae 的历史环满后游标很快失效，所以只读一页，不翻页。
func (c *Client) DNSLog(ctx context.Context, settings daeconfig.APISettings, after string) (DNSLogResponse, error) {
	if after == "" {
		records, _, err := c.readDNSLog(ctx, settings, fullPage)
		if err != nil {
			return DNSLogResponse{}, err
		}
		return DNSLogResponse{Reset: true, Records: mapDNSLog(records)}, nil
	}

	records, total, err := c.readDNSLog(ctx, settings, shortPage)
	if err != nil {
		return DNSLogResponse{}, err
	}
	if index := dnsLogCursorIndex(records, after); index >= 0 {
		return DNSLogResponse{Reset: false, Records: mapDNSLog(records[:index])}, nil
	}
	if total > len(records) {
		records, _, err = c.readDNSLog(ctx, settings, fullPage)
		if err != nil {
			return DNSLogResponse{}, err
		}
		if index := dnsLogCursorIndex(records, after); index >= 0 {
			return DNSLogResponse{Reset: false, Records: mapDNSLog(records[:index])}, nil
		}
	}
	return DNSLogResponse{Reset: true, Records: mapDNSLog(records)}, nil
}

func (c *Client) DNSQuery(ctx context.Context, settings daeconfig.APISettings, domain, upstream string) (DNSQueryResponse, error) {
	payload := struct {
		Domain    string   `json:"domain"`
		Type      []string `json:"type"`
		CacheMode string   `json:"cache_mode"`
		Upstream  string   `json:"upstream,omitempty"`
	}{
		Domain: domain, Type: []string{"A", "AAAA"}, CacheMode: "bypass", Upstream: upstream,
	}
	var raw struct {
		Results []struct {
			Type      string         `json:"type"`
			Status    string         `json:"status"`
			Upstream  *string        `json:"upstream"`
			ElapsedMS float64        `json:"elapsed_ms"`
			Answers   []daeDNSAnswer `json:"answers"`
		} `json:"results"`
	}
	if err := c.do(ctx, settings, http.MethodPost, "/api/v1/dns/query", nil, payload, &raw); err != nil {
		return DNSQueryResponse{}, err
	}
	response := DNSQueryResponse{Results: make([]DNSQueryResult, 0, len(raw.Results))}
	for _, result := range raw.Results {
		response.Results = append(response.Results, DNSQueryResult{
			Type: result.Type, Status: result.Status, Upstream: value(result.Upstream),
			ElapsedMS: result.ElapsedMS, Answers: dnsAnswers(result.Answers),
		})
	}
	return response, nil
}

func (c *Client) DNSCache(ctx context.Context, settings daeconfig.APISettings) (DNSCacheResponse, error) {
	var raw struct {
		Usage struct {
			Entries string `json:"entries"`
		} `json:"usage"`
	}
	query := url.Values{"limit": {"1"}}
	if err := c.get(ctx, settings, "/api/v1/dns/cache", query, &raw); err != nil {
		return DNSCacheResponse{}, err
	}
	entries, err := strconv.Atoi(raw.Usage.Entries)
	if err != nil {
		return DNSCacheResponse{}, fmt.Errorf("解析 dae DNS 缓存条数: %w", err)
	}
	return DNSCacheResponse{Entries: entries}, nil
}

func (c *Client) FlushDNSCache(ctx context.Context, settings daeconfig.APISettings) (DNSCacheFlushResponse, error) {
	var raw struct {
		Deleted int `json:"deleted"`
	}
	if err := c.do(ctx, settings, http.MethodPost, "/api/v1/dns/cache/flush", nil, struct{}{}, &raw); err != nil {
		return DNSCacheFlushResponse{}, err
	}
	return DNSCacheFlushResponse{Deleted: raw.Deleted}, nil
}
