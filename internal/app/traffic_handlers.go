package app

import (
	"context"
	"net/http"
	"sort"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

type trafficClient interface {
	Runtime(context.Context, daeconfig.APISettings) (daeapi.Runtime, error)
	Outbounds(context.Context, daeconfig.APISettings) ([]daeapi.Outbound, error)
}

type trafficRate struct {
	Upload   *uint64 `json:"upload"`
	Download *uint64 `json:"download"`
}

type trafficResponse struct {
	BucketSeconds int               `json:"bucketSeconds"`
	Buckets       []trafficBucket   `json:"buckets"`
	Rate          trafficRate       `json:"rate"`
	Since         *string           `json:"since"`
	Outbounds     []daeapi.Outbound `json:"outbounds"`
}

func outboundOrder(left, right daeapi.Outbound) bool {
	leftTotal := valueOrZero(left.Upload) + valueOrZero(left.Download)
	rightTotal := valueOrZero(right.Upload) + valueOrZero(right.Download)
	if leftTotal != rightTotal {
		return leftTotal > rightTotal
	}
	return left.Name < right.Name
}

func valueOrZero(value *uint64) uint64 {
	if value == nil {
		return 0
	}
	return *value
}

// registerTrafficRoutes 注册概览流量接口；refresh 由连接采集器提供，页面请求也借此顺手采样。
func registerTrafficRoutes(
	router *http.ServeMux,
	client trafficClient,
	recorder *trafficRecorder,
	refresh func(context.Context),
	configuration configReader,
) {
	if recorder == nil {
		recorder = newTrafficRecorder()
	}
	readSettings := enabledDaeAPISettings(configuration)
	handle := daeRouteHandler(readSettings, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		if refresh != nil {
			refresh(request.Context())
		}
		current, err := client.Runtime(request.Context(), settings)
		if err != nil {
			return err
		}
		outbounds, err := client.Outbounds(request.Context(), settings)
		if err != nil {
			return err
		}
		if outbounds == nil {
			outbounds = []daeapi.Outbound{}
		}
		sort.SliceStable(outbounds, func(left, right int) bool {
			return outboundOrder(outbounds[left], outbounds[right])
		})
		writeJSON(writer, http.StatusOK, trafficResponse{
			BucketSeconds: trafficBucketSeconds,
			Buckets:       recorder.snapshot(time.Now()),
			Rate: trafficRate{
				Upload:   current.UploadRate,
				Download: current.DownloadRate,
			},
			Since:     current.CounterSince,
			Outbounds: outbounds,
		})
		return nil
	})
	router.HandleFunc("GET /api/v1/dae/traffic", handle)
}
