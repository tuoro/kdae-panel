package daeconn

import (
	"sort"
	"sync"
	"time"
)

// Store 在面板进程内累积连接建立事件，把可视窗口从系统日志缓冲区延长到
// 面板运行期。容量和 TTL 都有硬上限，面板重启后重新开始积累。
type Store struct {
	mu       sync.Mutex
	events   map[string]*Event
	capacity int
	ttl      time.Duration
	now      func() time.Time
	// evictedThrough 是因容量上限被挤掉的最新一条事件的时间。所选时间窗若晚于
	// 它，窗口内的明细就是完整的；否则明细与分布只覆盖了窗口的一部分。
	evictedThrough time.Time
}

const (
	defaultCapacity = 2000
	defaultTTL      = 15 * time.Minute
)

func NewStore() *Store {
	return &Store{
		events:   make(map[string]*Event),
		capacity: defaultCapacity,
		ttl:      defaultTTL,
		now:      time.Now,
	}
}

// Merge 合并新解析的事件并返回按建立时间倒序的完整窗口。journald 的同一行
// 会被多次轮询到，Key 保证它只进入一次。
func (store *Store) Merge(events []Event) (result []Event, truncated bool) {
	store.mu.Lock()
	defer store.mu.Unlock()
	now := store.now().UTC()

	for _, event := range events {
		key := event.Key()
		if _, exists := store.events[key]; exists {
			continue
		}
		stored := event
		if stored.Timestamp.IsZero() {
			stored.Timestamp = now
		}
		store.events[key] = &stored
	}

	truncated = store.pruneLocked(now)

	result = make([]Event, 0, len(store.events))
	for _, event := range store.events {
		result = append(result, *event)
	}
	sort.Slice(result, func(left, right int) bool {
		if !result[left].Timestamp.Equal(result[right].Timestamp) {
			return result[left].Timestamp.After(result[right].Timestamp)
		}
		return result[left].Src < result[right].Src
	})
	return result, truncated
}

// Update 写入带 ID 的事件：同一条连接再次出现时就地更新状态与流量，不新增一行。
// 日志和 API 两种来源都走同一套 TTL 与容量清理，没人打开页面时记录也不会无限增长。
func (store *Store) Update(events []Event) {
	store.mu.Lock()
	defer store.mu.Unlock()
	for _, event := range events {
		stored := event
		store.events[event.Key()] = &stored
	}
	store.pruneLocked(store.now().UTC())
}

// pruneLocked 清理过期和超出容量的已结束记录；调用方必须持有 store.mu。
func (store *Store) pruneLocked(now time.Time) bool {
	for key, event := range store.events {
		// 还在进行的连接不论建立多久都要留着，它是当前状态而不是历史。
		if event.State == StateActive {
			continue
		}
		endedAt := event.Timestamp
		if event.State == StateClosed && event.EndedAt != nil {
			endedAt = *event.EndedAt
		}
		if now.Sub(endedAt) > store.ttl {
			delete(store.events, key)
		}
	}
	if len(store.events) <= store.capacity {
		return false
	}
	store.evictOldest(len(store.events) - store.capacity)
	return true
}

// CloseMissing 把不在 active 里的进行中连接标成已结束。dae 重启，或结束记录在两次
// 读取之间就被挤掉时，它们不会再有结束记录，不能一直显示为进行中。
func (store *Store) CloseMissing(active map[string]bool) {
	store.mu.Lock()
	defer store.mu.Unlock()
	now := store.now().UTC()
	for _, event := range store.events {
		if event.State == StateActive && !active[event.ID] {
			event.State = StateClosed
			ended := now
			event.EndedAt = &ended
			event.UploadBytes, event.DownloadBytes = nil, nil
			event.UploadRate, event.DownloadRate = nil, nil
		}
	}
}

func (store *Store) evictOldest(count int) {
	type candidate struct {
		key       string
		timestamp time.Time
		active    bool
	}
	candidates := make([]candidate, 0, len(store.events))
	for key, event := range store.events {
		candidates = append(candidates, candidate{key: key, timestamp: event.Timestamp, active: event.State == StateActive})
	}
	// 进行中的连接最后才淘汰：它们往往建立得最早，按时间排会最先被挤掉。
	sort.Slice(candidates, func(left, right int) bool {
		if candidates[left].active != candidates[right].active {
			return candidates[right].active
		}
		return candidates[left].timestamp.Before(candidates[right].timestamp)
	})
	for _, candidate := range candidates[:count] {
		delete(store.events, candidate.key)
		if candidate.timestamp.After(store.evictedThrough) {
			store.evictedThrough = candidate.timestamp
		}
	}
}

// EvictedThrough 返回因容量上限被挤掉的最新事件时间；从未挤掉过时为零值。
func (store *Store) EvictedThrough() time.Time {
	store.mu.Lock()
	defer store.mu.Unlock()
	return store.evictedThrough
}
