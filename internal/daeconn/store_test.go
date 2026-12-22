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
	if len(result) != 1 || !result[0].ApproxTime || !result[0].Timestamp.Equal(now) {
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

func testEvent(timestamp time.Time, source string) Event {
	return Event{
		Timestamp: timestamp,
		Network:   "tcp4",
		Src:       source,
		Target:    "example.com:443",
		Outbound:  "proxy",
		Dialer:    "tokyo",
	}
}
