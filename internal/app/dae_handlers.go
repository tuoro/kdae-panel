package app

import (
	"context"
	"net/http"
	"net/netip"
	"strings"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

type daeFeatureClient interface {
	Trace(context.Context, daeconfig.APISettings, daeapi.TraceRequest) (daeapi.TraceResponse, error)
	DNSLog(context.Context, daeconfig.APISettings, string) (daeapi.DNSLogResponse, error)
	DNSQuery(context.Context, daeconfig.APISettings, string, string) (daeapi.DNSQueryResponse, error)
	DNSCache(context.Context, daeconfig.APISettings) (daeapi.DNSCacheResponse, error)
	FlushDNSCache(context.Context, daeconfig.APISettings) (daeapi.DNSCacheFlushResponse, error)
}

func validateTraceRequest(input daeapi.TraceRequest) string {
	if input.Network != "tcp" && input.Network != "udp" {
		return "网络协议只能是 tcp 或 udp"
	}
	if input.Domain == "" && input.Address == "" {
		return "请输入域名或 IP"
	}
	if strings.ContainsAny(input.Domain, " \t\r\n") {
		return "域名里不能有空格"
	}
	if input.Address != "" {
		if _, err := netip.ParseAddr(input.Address); err != nil {
			return "目标 IP 无效"
		}
	}
	if input.Port < 1 || input.Port > 65535 {
		return "目标端口要在 1 到 65535 之间"
	}
	if input.Client != "" {
		if _, err := netip.ParseAddr(input.Client); err != nil {
			return "客户端 IP 无效"
		}
	}
	if input.ClientPort < 0 || input.ClientPort > 65535 {
		return "客户端端口要在 0 到 65535 之间"
	}
	return ""
}

func registerDaeFeatureRoutes(router *http.ServeMux, client daeFeatureClient, configuration configReader) {
	router.HandleFunc("POST /api/v1/dae/trace", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		var payload daeapi.TraceRequest
		if !decodeSmallJSONBody(writer, request, &payload) {
			return nil
		}
		if reason := validateTraceRequest(payload); reason != "" {
			writeAPIError(writer, http.StatusBadRequest, "invalid_request", reason)
			return nil
		}
		result, err := client.Trace(request.Context(), settings, payload)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))

	router.HandleFunc("GET /api/v1/dae/dns/log", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		result, err := client.DNSLog(request.Context(), settings, request.URL.Query().Get("after"))
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))

	router.HandleFunc("POST /api/v1/dae/dns/query", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		var payload struct {
			Domain   string `json:"domain"`
			Upstream string `json:"upstream"`
		}
		if !decodeSmallJSONBody(writer, request, &payload) {
			return nil
		}
		if strings.TrimSpace(payload.Domain) == "" || strings.ContainsAny(payload.Domain, " \t\r\n") {
			writeAPIError(writer, http.StatusBadRequest, "invalid_request", "请输入域名")
			return nil
		}
		result, err := client.DNSQuery(request.Context(), settings, payload.Domain, payload.Upstream)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))

	router.HandleFunc("GET /api/v1/dae/dns/cache", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		result, err := client.DNSCache(request.Context(), settings)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))

	router.HandleFunc("DELETE /api/v1/dae/dns/cache", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		result, err := client.FlushDNSCache(request.Context(), settings)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))
}
