package app

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

const probeMembersLimit = 8

type nodeGroupsClient interface {
	Groups(context.Context, daeconfig.APISettings) (daeapi.GroupsResponse, error)
	SetSelection(context.Context, daeconfig.APISettings, string, string) error
	ClearSelection(context.Context, daeconfig.APISettings, string) error
	ProbeGroup(context.Context, daeconfig.APISettings, string, []string) ([]daeapi.ProbeResult, error)
}

func mapDaeError(err error) error {
	if errors.Is(err, context.Canceled) {
		return context.Canceled
	}
	if errors.Is(err, daeapi.ErrResolveTimeout) {
		return daeTimeoutError()
	}
	status, code := daeapi.StatusOf(err)
	if status == 0 {
		if errors.Is(err, daeapi.ErrUnreachable) {
			return &apiError{http.StatusServiceUnavailable, "dae_api_unreachable", "连不上 dae API；请确认 dae 正在运行，且 api.listen 可从面板访问"}
		}
		return &apiError{http.StatusBadGateway, "dae_api_error", "dae API 返回错误，请稍后重试"}
	}
	if code == "authentication_required" {
		return &apiError{http.StatusBadGateway, "dae_api_unauthorized", err.Error()}
	}
	switch status {
	case http.StatusNotFound:
		return &apiError{http.StatusBadGateway, "dae_api_unsupported", "当前 dae 不支持这个功能，请升级"}
	case http.StatusTooManyRequests:
		return &apiError{http.StatusTooManyRequests, "rate_limited", "测试太频繁，请稍后再试"}
	case http.StatusUnprocessableEntity:
		return &apiError{http.StatusUnprocessableEntity, "upstream_not_loaded", "dae 还没有用上这个上游，重载后再试"}
	}
	return &apiError{http.StatusBadGateway, "dae_api_error", "dae API 返回错误，请稍后重试"}
}

func daeTimeoutError() error {
	return &apiError{http.StatusGatewayTimeout, "dae_api_timeout", "dae 没有在规定时间内完成，可能是 DNS 上游没有回应"}
}

// mapGroupDaeError 保留节点分组接口自己的错误码和文案，其余交给通用映射。
func mapGroupDaeError(err error) error {
	if errors.Is(err, context.Canceled) {
		return context.Canceled
	}
	if errors.Is(err, daeapi.ErrProbeQueueFull) {
		return &apiError{http.StatusServiceUnavailable, "probe_busy", "测速任务排队已满，请稍后再试"}
	}
	status, code := daeapi.StatusOf(err)
	if code == "groups_unsupported" {
		return &apiError{http.StatusBadGateway, "dae_api_unsupported", "当前 dae 不支持节点分组，请升级内核"}
	}
	switch status {
	case http.StatusNotFound:
		return &apiError{http.StatusNotFound, "group_changed", "分组或节点已变化，请重新选择"}
	case http.StatusConflict:
		return &apiError{http.StatusConflict, "group_changed", "当前分组状态不允许这个操作，请重新选择"}
	case http.StatusUnprocessableEntity:
		return &apiError{http.StatusUnprocessableEntity, "group_changed", "节点已不在这个分组里，或这个分组固定使用一个节点，请重新选择"}
	case http.StatusTooManyRequests:
		return &apiError{http.StatusTooManyRequests, "probe_busy", "测速太频繁，请稍后再试"}
	}
	return mapDaeError(err)
}

func writeDaeRouteError(writer http.ResponseWriter, err error) {
	var known *apiError
	if errors.As(err, &known) {
		writeAPIError(writer, known.status, known.code, known.message)
		return
	}
	if !errors.Is(err, context.Canceled) {
		writeAPIError(writer, http.StatusInternalServerError, "dae_api_error", "dae API 请求失败，请稍后重试")
	}
}

// daeRouteHandler 供需要 dae API 的接口共用：读出 api 段再执行，错误统一转成面板的错误码。
func daeRouteHandler(configuration configReader, run func(http.ResponseWriter, *http.Request, daeconfig.APISettings) error) http.HandlerFunc {
	return daeRouteHandlerWith(configuration, mapDaeError, run)
}

func daeRouteHandlerWith(configuration configReader, mapError func(error) error, run func(http.ResponseWriter, *http.Request, daeconfig.APISettings) error) http.HandlerFunc {
	return func(writer http.ResponseWriter, request *http.Request) {
		_, location, err := readDaeAPIConfig(request.Context(), configuration)
		if err != nil {
			writeDaeRouteError(writer, &apiError{http.StatusServiceUnavailable, "dae_api_error", "读取 dae 配置失败，请稍后重试"})
			return
		}
		if !location.Settings.Enabled {
			writeDaeRouteError(writer, &apiError{http.StatusConflict, "dae_api_disabled", "dae API 没有开启；请先开启原生 API 并重启 dae"})
			return
		}
		if err := run(writer, request, location.Settings); err != nil {
			var known *apiError
			if errors.As(err, &known) {
				writeDaeRouteError(writer, err)
			} else {
				writeDaeRouteError(writer, mapError(err))
			}
		}
	}
}

func groupRouteHandler(configuration configReader, run func(http.ResponseWriter, *http.Request, daeconfig.APISettings) error) http.HandlerFunc {
	return daeRouteHandlerWith(configuration, mapGroupDaeError, run)
}

func registerNodeGroupRoutes(router *http.ServeMux, client nodeGroupsClient, configuration configReader) {
	router.HandleFunc("GET /api/v1/dae/groups", groupRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		result, err := client.Groups(request.Context(), settings)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, result)
		return nil
	}))

	router.HandleFunc("PUT /api/v1/dae/groups/{id}/selection", groupRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		var payload struct {
			Member string `json:"member"`
		}
		if !decodeSmallJSONBody(writer, request, &payload) {
			return nil
		}
		if payload.Member == "" {
			writeAPIError(writer, http.StatusBadRequest, "invalid_request", "请指定要切换到的节点")
			return nil
		}
		if err := client.SetSelection(request.Context(), settings, request.PathValue("id"), payload.Member); err != nil {
			return err
		}
		writer.WriteHeader(http.StatusNoContent)
		return nil
	}))

	router.HandleFunc("DELETE /api/v1/dae/groups/{id}/selection", groupRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		if err := client.ClearSelection(request.Context(), settings, request.PathValue("id")); err != nil {
			return err
		}
		writer.WriteHeader(http.StatusNoContent)
		return nil
	}))

	router.HandleFunc("POST /api/v1/dae/groups/{id}/probe", groupRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		var payload struct {
			Members []string `json:"members"`
		}
		if !decodeSmallJSONBody(writer, request, &payload) {
			return nil
		}
		if len(payload.Members) == 0 {
			writeAPIError(writer, http.StatusBadRequest, "invalid_request", "请指定要测速的节点")
			return nil
		}
		if len(payload.Members) > probeMembersLimit {
			writeAPIError(writer, http.StatusBadRequest, "invalid_request", fmt.Sprintf("一次最多测速 %d 个节点，请分批提交", probeMembersLimit))
			return nil
		}
		results, err := client.ProbeGroup(request.Context(), settings, request.PathValue("id"), payload.Members)
		if err != nil {
			return err
		}
		writeJSON(writer, http.StatusOK, struct {
			Results []daeapi.ProbeResult `json:"results"`
		}{Results: results})
		return nil
	}))
}
