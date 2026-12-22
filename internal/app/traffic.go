package app

import (
	"cmp"
	"context"
	"net/http"
	"slices"
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
	"github.com/tuoro/kdae-panel/internal/daeconfig"
)

const (
	trafficBucketSeconds = 150
	trafficBucketCount   = 24
	// 采集每 10 秒一次；两次相隔超过这么多秒，中间发生过什么就不知道了。
	trafficMaxGapSeconds = 30
)

// trafficBucket 是一段时间里传输的字节。Seconds 是其中真正观测到的秒数，零表示不知道。
type trafficBucket struct {
	At int64 `json:"at"`
	daeapi.Bytes
	Seconds int64 `json:"seconds"`
}

// trafficRecorder 用 dae 的累计字节算出最近一小时的流量，内存固定。
type trafficRecorder struct {
	mu      sync.Mutex
	buckets [trafficBucketCount]trafficBucket
	last    daeapi.Traffic
	lastAt  int64
}

// observe 把与上一次读数的差值记进当前的桶。首次读取、dae 重启、中断太久和系统时间倒退
// 时差值不可信，只留作下一次的起点。
func (recorder *trafficRecorder) observe(now time.Time, current daeapi.Traffic) {
	recorder.mu.Lock()
	defer recorder.mu.Unlock()
	at, last := now.Unix(), recorder.last
	elapsed := at - recorder.lastAt
	if elapsed == 0 {
		return
	}
	recorder.last, recorder.lastAt = current, at
	if elapsed < 0 || elapsed > trafficMaxGapSeconds || current.Since != last.Since ||
		current.Total.Upload < last.Total.Upload || current.Total.Download < last.Total.Download {
		return
	}
	bucket := recorder.slot(at)
	if start := at - at%trafficBucketSeconds; bucket.At != start {
		*bucket = trafficBucket{At: start}
	}
	bucket.Upload += current.Total.Upload - last.Total.Upload
	bucket.Download += current.Total.Download - last.Total.Download
	bucket.Seconds += elapsed
}

func (recorder *trafficRecorder) slot(at int64) *trafficBucket {
	return &recorder.buckets[at/trafficBucketSeconds%trafficBucketCount]
}

// snapshot 从旧到新返回最近的桶，最后一个包含 now。
func (recorder *trafficRecorder) snapshot(now time.Time) []trafficBucket {
	recorder.mu.Lock()
	defer recorder.mu.Unlock()
	at := now.Unix() - now.Unix()%trafficBucketSeconds
	buckets := make([]trafficBucket, trafficBucketCount)
	for i := range slices.Backward(buckets) {
		if buckets[i].At = at; recorder.slot(at).At == at {
			buckets[i] = *recorder.slot(at)
		}
		at -= trafficBucketSeconds
	}
	return buckets
}

type trafficClient interface {
	Runtime(context.Context, daeconfig.APISettings) (daeapi.Runtime, error)
	Outbounds(context.Context, daeconfig.APISettings) ([]daeapi.Outbound, error)
}

type trafficResponse struct {
	BucketSeconds int               `json:"bucketSeconds"`
	Buckets       []trafficBucket   `json:"buckets"`
	Rate          *daeapi.Bytes     `json:"rate"`
	Outbounds     []daeapi.Outbound `json:"outbounds"`
}

func registerTrafficRoutes(router *http.ServeMux, client trafficClient, recorder *trafficRecorder, configuration configReader) {
	router.HandleFunc("GET /api/v1/dae/traffic", daeRouteHandler(configuration, func(writer http.ResponseWriter, request *http.Request, settings daeconfig.APISettings) error {
		runtime, err := client.Runtime(request.Context(), settings)
		if err != nil {
			return err
		}
		outbounds, err := client.Outbounds(request.Context(), settings)
		if err != nil {
			return err
		}
		slices.SortStableFunc(outbounds, func(a, b daeapi.Outbound) int {
			return cmp.Compare(b.Upload+b.Download, a.Upload+a.Download)
		})
		response := trafficResponse{
			BucketSeconds: trafficBucketSeconds,
			Buckets:       recorder.snapshot(time.Now()),
			Outbounds:     outbounds,
		}
		if runtime.Traffic != nil {
			response.Rate = &runtime.Traffic.Rate
		}
		writeJSON(writer, http.StatusOK, response)
		return nil
	}))
}
