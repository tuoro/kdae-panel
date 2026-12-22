package app

import (
	"testing"
	"time"

	"github.com/tuoro/kdae-panel/internal/daeapi"
)

func uintPointer(value uint64) *uint64 {
	return &value
}

func stringPointer(value string) *string {
	return &value
}

func runtimeSample(since string, upload, download uint64) daeapi.Runtime {
	return daeapi.Runtime{
		CounterSince:  stringPointer(since),
		UploadBytes:   uintPointer(upload),
		DownloadBytes: uintPointer(download),
	}
}

func bucketByAt(buckets []trafficBucket, at int64) trafficBucket {
	for _, bucket := range buckets {
		if bucket.At == at {
			return bucket
		}
	}
	return trafficBucket{}
}

func TestTrafficRecorderFirstSampleOnlySetsBaseline(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 100, 200))
	buckets := recorder.snapshot(start)
	if len(buckets) != trafficBucketCount {
		t.Fatalf("bucket count = %d", len(buckets))
	}
	for index, bucket := range buckets {
		if bucket.Upload != 0 || bucket.Download != 0 || bucket.Seconds != 0 {
			t.Fatalf("first sample must not record bytes: %+v", bucket)
		}
		if index > 0 && bucket.At-buckets[index-1].At != trafficBucketSeconds {
			t.Fatalf("buckets not contiguous/aligned: %+v", buckets)
		}
	}
	last := buckets[len(buckets)-1]
	if last.At != trafficBucketStart(start.Unix()) {
		t.Fatalf("last bucket at = %d, want %d", last.At, trafficBucketStart(start.Unix()))
	}
}

func TestTrafficRecorderNormalAndAverageSpeed(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 100, 200))
	recorder.observe(start.Add(10*time.Second), runtimeSample("since-a", 300, 600))
	buckets := recorder.snapshot(start.Add(10 * time.Second))
	last := buckets[len(buckets)-1]
	if last.Upload != 200 || last.Download != 400 || last.Seconds != 10 {
		t.Fatalf("normal sample = %+v", last)
	}
	if average := float64(last.Upload) / last.Seconds; average != 20 {
		t.Fatalf("upload average = %v, want 20 B/s", average)
	}
}

func TestTrafficRecorderCrossBucketUsesSampleBucket(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000140, 0) // 10s before the next 150s boundary
	recorder.observe(start, runtimeSample("since-a", 0, 0))
	later := start.Add(10 * time.Second)
	recorder.observe(later, runtimeSample("since-a", 80, 160))
	buckets := recorder.snapshot(later)
	old := bucketByAt(buckets, trafficBucketStart(start.Unix()))
	next := bucketByAt(buckets, trafficBucketStart(later.Unix()))
	if old.Upload != 0 || old.Download != 0 || old.Seconds != 0 {
		t.Fatalf("cross-bucket delta was split into old bucket: %+v", old)
	}
	if next.Upload != 80 || next.Download != 160 || next.Seconds != 10 {
		t.Fatalf("cross-bucket delta = %+v", next)
	}
}

func TestTrafficRecorderCounterResetAndCounterSinceChangeOnlyRebaseline(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 100, 200))
	// 累计值变小：重置，不记差值。
	reset := start.Add(10 * time.Second)
	recorder.observe(reset, runtimeSample("since-b", 20, 30))
	if got := bucketByAt(recorder.snapshot(reset), trafficBucketStart(reset.Unix())); got.Seconds != 0 || got.Upload != 0 || got.Download != 0 {
		t.Fatalf("counter reset recorded delta: %+v", got)
	}
	// counter_since 变化但累计值更大：同样只重建基线。
	changed := reset.Add(10 * time.Second)
	recorder.observe(changed, runtimeSample("since-c", 500, 600))
	if got := bucketByAt(recorder.snapshot(changed), trafficBucketStart(changed.Unix())); got.Seconds != 0 || got.Upload != 0 || got.Download != 0 {
		t.Fatalf("counter_since change recorded delta: %+v", got)
	}
	recorder.observe(changed.Add(10*time.Second), runtimeSample("since-c", 540, 680))
	got := bucketByAt(recorder.snapshot(changed.Add(10*time.Second)), trafficBucketStart(changed.Unix()))
	if got.Upload != 40 || got.Download != 80 || got.Seconds != 10 {
		t.Fatalf("after reset normal sample = %+v", got)
	}
}

func TestTrafficRecorderGapOver30SecondsDropsOnlyBaseline(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 0, 0))
	// 正好 30 秒仍算正常。
	recorder.observe(start.Add(30*time.Second), runtimeSample("since-a", 30, 60))
	got := bucketByAt(recorder.snapshot(start.Add(30*time.Second)), trafficBucketStart(start.Add(30*time.Second).Unix()))
	if got.Upload != 30 || got.Seconds != 30 {
		t.Fatalf("30s sample = %+v", got)
	}
	// 超过 30 秒：不把这段差值记进桶，但已有的桶数据保持不动。
	gap := time.Unix(1800000140, 0)
	recorder.observe(gap, runtimeSample("since-a", 1000, 2000))
	if got := bucketByAt(recorder.snapshot(gap), trafficBucketStart(start.Unix())); got.Upload != 30 || got.Download != 60 || got.Seconds != 30 {
		t.Fatalf("long gap changed earlier bucket: %+v", got)
	}
	next := gap.Add(10 * time.Second)
	recorder.observe(next, runtimeSample("since-a", 1040, 2080))
	got = bucketByAt(recorder.snapshot(next), trafficBucketStart(next.Unix()))
	if got.Upload != 40 || got.Download != 80 || got.Seconds != 10 {
		t.Fatalf("sample after gap = %+v", got)
	}
}

func TestTrafficRecorderMoreThanHourDropsOldBuckets(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 0, 0))
	recorder.observe(start.Add(10*time.Second), runtimeSample("since-a", 10, 20))
	later := start.Add(2 * time.Hour)
	buckets := recorder.snapshot(later)
	if len(buckets) != trafficBucketCount {
		t.Fatalf("bucket count = %d", len(buckets))
	}
	for _, bucket := range buckets {
		if bucket.Upload != 0 || bucket.Download != 0 || bucket.Seconds != 0 {
			t.Fatalf("old bucket survived beyond one hour: %+v", bucket)
		}
	}
	recorder.observe(later, runtimeSample("since-a", 100, 200))
	if got := bucketByAt(recorder.snapshot(later), trafficBucketStart(later.Unix())); got.Seconds != 0 || got.Upload != 0 {
		t.Fatalf("first sample after long idle recorded delta: %+v", got)
	}
}

func TestTrafficRecorderTimeBackwardRebaselines(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 100, 200))
	backward := start.Add(-10 * time.Second)
	recorder.observe(backward, runtimeSample("since-a", 500, 700))
	if got := bucketByAt(recorder.snapshot(backward), trafficBucketStart(backward.Unix())); got.Seconds != 0 || got.Upload != 0 || got.Download != 0 {
		t.Fatalf("backward sample recorded delta: %+v", got)
	}
	recorder.observe(start, runtimeSample("since-a", 520, 740))
	got := bucketByAt(recorder.snapshot(start), trafficBucketStart(start.Unix()))
	if got.Upload != 20 || got.Download != 40 || got.Seconds != 10 {
		t.Fatalf("sample after backward rebaseline = %+v", got)
	}
}

func TestTrafficRecorderSameSecondTwiceDoesNotDoubleCount(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, runtimeSample("since-a", 100, 200))
	recorder.observe(start.Add(500*time.Millisecond), runtimeSample("since-a", 300, 400))
	buckets := recorder.snapshot(start.Add(500 * time.Millisecond))
	for _, bucket := range buckets {
		if bucket.Upload != 0 || bucket.Download != 0 || bucket.Seconds != 0 {
			t.Fatalf("same-second second sample recorded: %+v", bucket)
		}
	}
	recorder.observe(start.Add(10*time.Second), runtimeSample("since-a", 350, 460))
	got := bucketByAt(recorder.snapshot(start.Add(10*time.Second)), trafficBucketStart(start.Add(10*time.Second).Unix()))
	if got.Upload != 250 || got.Download != 260 || got.Seconds != 10 {
		t.Fatalf("sample after same-second duplicate = %+v", got)
	}
}

func TestTrafficRecorderMissingValuesAreIgnored(t *testing.T) {
	recorder := newTrafficRecorder()
	start := time.Unix(1800000010, 0)
	recorder.observe(start, daeapi.Runtime{CounterSince: stringPointer("since-a")})
	recorder.observe(start.Add(10*time.Second), runtimeSample("since-a", 100, 200))
	buckets := recorder.snapshot(start.Add(10 * time.Second))
	for _, bucket := range buckets {
		if bucket.Upload != 0 || bucket.Download != 0 || bucket.Seconds != 0 {
			t.Fatalf("missing sample should not establish baseline: %+v", bucket)
		}
	}
}
