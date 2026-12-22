package daeconn

import (
	"sync"
	"testing"
	"time"
)

func TestStoreMergesDeduplicatesAndSortsEvents(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.now = func() time.Time { return now }
	older := testEvent(now.Add(-time.Minute), "192.0.2.1:1")
	newer := testEvent(now, "192.0.2.1:2")
	result, truncated := store.Merge([]Event{older, newer, older})
	if truncated || len(result) != 2 || result[0].Src != newer.Src || result[1].Src != older.Src {
		t.Fatalf("合并结果异常: %+v, truncated=%v", result, truncated)
	}
}

func TestStoreUsesObservationTimeAndExpiresOldEvents(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.ttl = time.Hour
	store.now = func() time.Time { return now }
	withoutTime := testEvent(time.Time{}, "192.0.2.1:1")
	result, _ := store.Merge([]Event{withoutTime})
	if len(result) != 1 || !result[0].Timestamp.Equal(now) {
		t.Fatalf("缺失时间未使用观测时刻: %+v", result)
	}
	now = now.Add(time.Hour + time.Second)
	result, _ = store.Merge(nil)
	if len(result) != 0 {
		t.Fatalf("过期记录未清理: %+v", result)
	}
}

func TestStoreCapacityIsHardLimit(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.capacity = 2
	store.now = func() time.Time { return now }
	events := []Event{
		testEvent(now.Add(-3*time.Minute), "192.0.2.1:1"),
		testEvent(now.Add(-2*time.Minute), "192.0.2.1:2"),
		testEvent(now.Add(-time.Minute), "192.0.2.1:3"),
	}
	result, truncated := store.Merge(events)
	if len(result) != 2 || !truncated || result[1].Src != "192.0.2.1:2" {
		t.Fatalf("容量上限异常: %+v, truncated=%v", result, truncated)
	}
}

func TestStoreUpdateExpiresOldEventsButKeepsActive(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.ttl = time.Hour
	store.now = func() time.Time { return now }
	closed := testEvent(now, "192.0.2.1:1")
	active := testEvent(now, "192.0.2.1:2")
	active.ID, active.State = "active", StateActive
	store.Update([]Event{closed, active})

	now = now.Add(time.Hour + time.Second)
	fresh := testEvent(now, "192.0.2.1:3")
	store.Update([]Event{fresh})
	result, _ := store.Merge(nil)
	if len(result) != 2 || result[0].Src != fresh.Src {
		t.Fatalf("Update 后过期清理异常: %+v", result)
	}
	keptActive := false
	for _, event := range result {
		if event.Src == closed.Src {
			t.Fatalf("过期记录未清理: %+v", result)
		}
		if event.ID == "active" && event.State == StateActive {
			keptActive = true
		}
	}
	if !keptActive {
		t.Fatalf("进行中的连接不应过期: %+v", result)
	}
}

func TestStoreUpdateEvictsOldestClosedAtCapacity(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.capacity = 2
	store.now = func() time.Time { return now }
	active := testEvent(now.Add(-2*time.Minute), "192.0.2.1:1")
	active.ID, active.State = "active", StateActive
	middle := testEvent(now.Add(-time.Minute), "192.0.2.1:2")
	newest := testEvent(now, "192.0.2.1:3")
	store.Update([]Event{middle, active, newest})
	result, _ := store.Merge(nil)
	if len(result) != 2 {
		t.Fatalf("Update 后容量上限异常: %+v", result)
	}
	for _, event := range result {
		if event.Src == middle.Src {
			t.Fatalf("应先淘汰最旧的已结束连接: %+v", result)
		}
	}
	if got := store.EvictedThrough(); !got.Equal(middle.Timestamp) {
		t.Fatalf("evictedThrough = %v，期望 %v", got, middle.Timestamp)
	}
}

func TestStoreConcurrentMerge(t *testing.T) {
	store := NewStore()
	event := testEvent(time.Now().UTC(), "192.0.2.1:1")
	var wait sync.WaitGroup
	for index := 0; index < 32; index++ {
		wait.Add(1)
		go func() {
			defer wait.Done()
			store.Merge([]Event{event})
		}()
	}
	wait.Wait()
	result, _ := store.Merge(nil)
	if len(result) != 1 {
		t.Fatalf("并发去重后记录数 = %d", len(result))
	}
}

func TestStoreCloseMissingRecordsEndTimeAndKeepsRecentClosed(t *testing.T) {
	now := time.Date(2026, 8, 2, 12, 0, 0, 0, time.UTC)
	store := NewStore()
	store.now = func() time.Time { return now }
	active := testEvent(now.Add(-2*time.Hour), "192.0.2.1:1")
	active.ID, active.State = "c_a", StateActive
	store.Update([]Event{active})
	store.CloseMissing(nil)
	result, _ := store.Merge(nil)
	if len(result) != 1 || result[0].State != StateClosed || result[0].EndedAt == nil || !result[0].EndedAt.Equal(now) {
		t.Fatalf("CloseMissing 应写 EndedAt: %+v", result)
	}
	now = now.Add(14 * time.Minute)
	if result, _ := store.Merge(nil); len(result) != 1 {
		t.Fatalf("结束未满 15 分钟不应过期: %+v", result)
	}
	now = now.Add(2 * time.Minute)
	if result, _ := store.Merge(nil); len(result) != 0 {
		t.Fatalf("结束后超过 15 分钟应过期: %+v", result)
	}
}

func TestEventKey(t *testing.T) {
	for _, test := range []struct {
		name string
		a, b Event
		same bool
	}{
		{"API 直接用 dae 编号，不加 id: 前缀", Event{ID: "c_1"}, Event{ID: "c_1"}, true},
		{"日志按内容区分", testEvent(time.Now().UTC(), "192.0.2.1:1"), testEvent(time.Now().UTC(), "192.0.2.1:2"), false},
	} {
		t.Run(test.name, func(t *testing.T) {
			if test.a.ID == "c_1" && test.a.Key() != "c_1" {
				t.Fatalf("Key = %q", test.a.Key())
			}
			if (test.a.Key() == test.b.Key()) != test.same {
				t.Fatalf("Key 比较结果不对: %q vs %q", test.a.Key(), test.b.Key())
			}
		})
	}
}

func testEvent(timestamp time.Time, source string) Event {
	return Event{
		Timestamp: timestamp,
		Network:   "tcp",
		Src:       source,
		Target:    "example.com:443",
		Outbound:  "proxy",
		Dialer:    "tokyo",
	}
}
