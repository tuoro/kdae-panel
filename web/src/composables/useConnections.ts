import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { SLOW_POLL_TIMEOUT_MS, deleteJSON, getJSON } from '../api/client'
import type { ConnectionEntry, ConnectionsResponse } from '../types/api'
import { connectionsPath, holdRows, latestDetail, type ConnectionConditions } from '../utils/connections'
import { useVisiblePolling } from './useVisiblePolling'

const PAGE = 200
const MAX = 2000

/**
 * 连接页的数据层：唯一请求地址 /api/v1/connections，3 秒可见轮询。
 * cancel() 会中止旧请求，refresh 只认自己没有中止的响应。
 */
export function useConnections() {
  const conditions = reactive<ConnectionConditions>({ state: 'active', q: '', group: '', client: '', target: '', sort: '' })
  const data = shallowRef<ConnectionsResponse>()
  const rows = shallowRef<ConnectionEntry[]>([])
  const selected = shallowRef<ConnectionEntry>()
  const error = ref('')
  const atTop = ref(true)
  const now = ref(Date.now())
  let limit = PAGE
  let searchTimer: ReturnType<typeof setTimeout> | undefined

  const hasNew = computed(() => rows.value.some((row, index) => row.id !== data.value?.entries?.[index]?.id))

  const polling = useVisiblePolling({
    intervalMs: 3000,
    refresh: async (signal) => {
      const id = selected.value?.id
      try {
        const response = await getJSON<ConnectionsResponse>(connectionsPath(conditions, { limit, id }), {
          signal, timeoutMs: SLOW_POLL_TIMEOUT_MS,
        })
        if (signal.aborted) return
        data.value = response
        error.value = ''
        now.value = Date.now()
        const latest = response.entries ?? []
        rows.value = atTop.value ? latest : holdRows(rows.value, latest)
        if (id && selected.value?.id === id) selected.value = latestDetail(selected.value, response.selected)
      } catch (reason) {
        if (!signal.aborted) error.value = reason instanceof Error ? reason.message : '读取连接失败'
      }
    },
  })

  /** 马上重读；fromTop 表示从头看起。失败原因在 error 里，不会抛出。 */
  function load(fromTop = false): Promise<void> {
    if (fromTop) {
      limit = PAGE
      atTop.value = true
    }
    polling.cancel()
    return polling.poll()
  }

  watch(() => [conditions.state, conditions.group, conditions.client, conditions.target, conditions.sort], () => load(true))
  watch(() => conditions.q, () => {
    globalThis.clearTimeout(searchTimer)
    searchTimer = globalThis.setTimeout(() => load(true), 250)
  })
  onMounted(polling.start)
  onBeforeUnmount(() => globalThis.clearTimeout(searchTimer))

  function loadMore(): void {
    // 上一次还没读满，说明正在读，或者已经到底了。
    if (limit >= MAX || limit > (data.value?.entries?.length ?? 0)) return
    limit += PAGE
    void load()
  }

  function select(row: ConnectionEntry): void {
    selected.value = row
    void load()
  }

  function closeDetail(): void {
    selected.value = undefined
  }

  function showLatest(): void {
    rows.value = data.value?.entries ?? []
    atTop.value = true
  }

  /** 断开一条，或所有符合当前条件的。失败时抛出，由触发的地方显示；后端可能已断开一部分，所以照样重读。 */
  async function disconnect(id?: string): Promise<void> {
    try {
      await deleteJSON(id ? `/api/v1/connections/${encodeURIComponent(id)}` : connectionsPath(conditions))
    } finally {
      await load(!id)
    }
  }

  return {
    conditions, data, rows, selected, error, atTop, now, hasNew, load, loadMore, disconnect, select, closeDetail, showLatest,
  }
}
