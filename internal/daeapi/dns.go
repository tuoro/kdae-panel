package daeapi

import (
	"context"
	"net/http"
	"net/netip"
	"net/url"
	"slices"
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

type daeDNSRecord struct {
	ID         string `json:"id"`
	ObservedAt string `json:"observed_at"`
	Src        string `json:"src"`
	Question   struct {
		Name string `json:"name"`
		Type string `json:"type"`
	} `json:"question"`
	Status    string      `json:"status"`
	Cached    bool        `json:"cached"`
	Upstream  string      `json:"upstream"`
	ElapsedMS float64     `json:"elapsed_ms"`
	Answers   []DNSAnswer `json:"answers"`
}

type daeDNSQueryResult struct {
	Type      string      `json:"type"`
	Status    string      `json:"status"`
	Upstream  string      `json:"upstream"`
	ElapsedMS float64     `json:"elapsed_ms"`
	Answers   []DNSAnswer `json:"answers"`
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
			Upstream:  record.Upstream,
			ElapsedMS: record.ElapsedMS,
			Answers:   record.Answers,
		})
	}
	return result
}

func dnsLogClient(src string) string {
	if src == "" {
		return ""
	}
	if address, err := netip.ParseAddrPort(src); err == nil {
		return address.Addr().Unmap().String()
	}
	if address, err := netip.ParseAddr(src); err == nil {
		return address.Unmap().String()
	}
	return ""
}

// DNSLog 读取查询日志。dae 的历史环满后游标很快失效，所以只读一页，不翻页。
func (c *Client) DNSLog(ctx context.Context, settings daeconfig.APISettings, after string) (DNSLogResponse, error) {
	limits := []int{shortPage, fullPage}
	if after == "" {
		limits = limits[1:]
	}
	var records []daeDNSRecord
	for _, limit := range limits {
		page, total, err := c.readDNSLog(ctx, settings, limit)
		if err != nil {
			return DNSLogResponse{}, err
		}
		records = page
		if after == "" {
			return DNSLogResponse{Reset: true, Records: mapDNSLog(records)}, nil
		}
		if index := slices.IndexFunc(records, func(record daeDNSRecord) bool { return dnsLogID(record) == after }); index >= 0 {
			return DNSLogResponse{Reset: false, Records: mapDNSLog(records[:index])}, nil
		}
		if total <= len(records) {
			break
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
		Results []daeDNSQueryResult `json:"results"`
	}
	if err := c.resolve(ctx, settings, dnsQueryTimeout, "/api/v1/dns/query", payload, &raw); err != nil {
		return DNSQueryResponse{}, err
	}
	response := DNSQueryResponse{Results: make([]DNSQueryResult, len(raw.Results))}
	for index, result := range raw.Results {
		response.Results[index] = DNSQueryResult(result)
	}
	return response, nil
}

func (c *Client) DNSCache(ctx context.Context, settings daeconfig.APISettings) (DNSCacheResponse, error) {
	var raw struct {
		Usage struct {
			Entries int `json:"entries,string"`
		} `json:"usage"`
	}
	query := url.Values{"limit": {"1"}}
	if err := c.get(ctx, settings, "/api/v1/dns/cache", query, &raw); err != nil {
		return DNSCacheResponse{}, err
	}
	return DNSCacheResponse{Entries: raw.Usage.Entries}, nil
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
