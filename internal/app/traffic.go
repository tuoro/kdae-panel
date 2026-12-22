package app

import (
	"sync"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
)

const (
	trafficBucketSeconds = 150
	trafficBucketCount   = 24
	trafficMaxGap        = 30 * time.Second
)

type trafficBucket struct {
	At       int64   `json:"at"`
	Upload   uint64  `json:"upload"`
	Download uint64  `json:"download"`
	Seconds  float64 `json:"seconds"`
}

// trafficRecorder 只保存最近的固定 24 个桶；基线单独记录，采样由采集器驱动。
type trafficRecorder struct {
	mu           sync.Mutex
	buckets      [trafficBucketCount]trafficBucket
	hasBaseline  bool
	lastAt       time.Time
	counterSince string
	upload       uint64
	download     uint64
}

func newTrafficRecorder() *trafficRecorder {
	return &trafficRecorder{}
}

func trafficBucketStart(unix int64) int64 {
	remainder := unix % trafficBucketSeconds
	if remainder < 0 {
		remainder += trafficBucketSeconds
	}
	return unix - remainder
}

func trafficBucketSlot(start int64) int {
	index := start / trafficBucketSeconds
	slot := index % trafficBucketCount
	if slot < 0 {
		slot += trafficBucketCount
	}
	return int(slot)
}

func (recorder *trafficRecorder) setBaseline(now time.Time, runtime daeapi.Runtime) {
	recorder.hasBaseline = true
	recorder.lastAt = now
	recorder.counterSince = *runtime.CounterSince
	recorder.upload = *runtime.UploadBytes
	recorder.download = *runtime.DownloadBytes
}

// observe 把一次 /runtime 读数并入 24 个固定桶。缺少累计值或计数起点时忽略该次采样；
// 首次、时间倒退/同秒重复、重置（counter_since 变化或累计值变小）和超过 30 秒的中断
// 都只重建基线，不跨这些边界制造一个差值。
func (recorder *trafficRecorder) observe(now time.Time, runtime daeapi.Runtime) {
	if runtime.CounterSince == nil || *runtime.CounterSince == "" ||
		runtime.UploadBytes == nil || runtime.DownloadBytes == nil {
		return
	}
	recorder.mu.Lock()
	defer recorder.mu.Unlock()

	if !recorder.hasBaseline {
		recorder.setBaseline(now, runtime)
		return
	}
	if now.Unix() < recorder.lastAt.Unix() {
		recorder.setBaseline(now, runtime)
		return
	}
	if now.Unix() == recorder.lastAt.Unix() {
		// 同一秒内的重复触发只忽略这一次，不更新基线；下一次采样仍包含这期间的全部差值。
		return
	}
	elapsedSeconds := now.Unix() - recorder.lastAt.Unix()
	if elapsedSeconds > int64(trafficMaxGap/time.Second) ||
		*runtime.CounterSince != recorder.counterSince ||
		*runtime.UploadBytes < recorder.upload ||
		*runtime.DownloadBytes < recorder.download {
		recorder.setBaseline(now, runtime)
		return
	}

	start := trafficBucketStart(now.Unix())
	slot := &recorder.buckets[trafficBucketSlot(start)]
	if slot.At != start {
		*slot = trafficBucket{At: start}
	}
	slot.Upload += *runtime.UploadBytes - recorder.upload
	slot.Download += *runtime.DownloadBytes - recorder.download
	slot.Seconds += float64(elapsedSeconds)
	recorder.setBaseline(now, runtime)
}

// snapshot 返回固定 24 个桶，从旧到新，最右桶包含 now；超出窗口的数据自然被忽略。
func (recorder *trafficRecorder) snapshot(now time.Time) []trafficBucket {
	recorder.mu.Lock()
	defer recorder.mu.Unlock()
	end := trafficBucketStart(now.Unix())
	buckets := make([]trafficBucket, 0, trafficBucketCount)
	for index := trafficBucketCount - 1; index >= 0; index-- {
		at := end - int64(index)*trafficBucketSeconds
		bucket := trafficBucket{At: at}
		slot := recorder.buckets[trafficBucketSlot(at)]
		if slot.At == at {
			bucket.Upload = slot.Upload
			bucket.Download = slot.Download
			bucket.Seconds = slot.Seconds
		}
		buckets = append(buckets, bucket)
	}
	return buckets
}
