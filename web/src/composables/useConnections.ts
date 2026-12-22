import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { SLOW_POLL_TIMEOUT_MS, deleteJSON, getJSON } from '../api/client'
import type { ConnectionEntry, ConnectionsResponse } from '../types/api'
import { connectionsPath, holdRows, markConnectionEnded, type ConnectionConditions } from '../utils/connections'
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
  let started = false
  let qTimer: ReturnType<typeof setTimeout> | undefined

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
        rows.value = atTop.value ? [...latest] : holdRows(rows.value, latest)
        if (id && selected.value?.id === id) {
          selected.value = response.selected ?? markConnectionEnded(selected.value)
        }
      } catch (reason) {
        if (!signal.aborted) error.value = reason instanceof Error ? reason.message : '读取连接失败'
      }
    },
  })

  function clearQTimer(): void {
    if (qTimer !== undefined) {
      globalThis.clearTimeout(qTimer)
      qTimer = undefined
    }
  }

  function load(fromTop = false): Promise<void> {
    if (fromTop) atTop.value = true
    polling.cancel()
    return polling.poll()
  }

  function resetAndLoad(): Promise<void> {
    limit = PAGE
    atTop.value = true
    return load()
  }

  watch(() => conditions.q, () => {
    if (!started) return
    clearQTimer()
    polling.cancel()
    qTimer = globalThis.setTimeout(() => {
      qTimer = undefined
      if (started) void resetAndLoad().catch(() => {})
    }, 250)
  })

  watch(() => [conditions.state, conditions.group, conditions.client, conditions.target, conditions.sort], () => {
    if (!started) return
    clearQTimer()
    void resetAndLoad().catch(() => {})
  })

  onMounted(() => {
    started = true
    polling.start()
  })
  onBeforeUnmount(() => {
    started = false
    clearQTimer()
  })

  function loadMore(): void {
    const total = data.value?.matched ?? 0
    const fetched = data.value?.entries?.length ?? 0
    if (limit >= MAX || rows.value.length >= total || limit > fetched) return
    limit = Math.min(MAX, limit + PAGE)
    void load().catch(() => {})
  }

  function select(row: ConnectionEntry): void {
    selected.value = row
    void load().catch(() => {})
  }

  function closeDetail(): void {
    selected.value = undefined
  }

  function showLatest(): void {
    rows.value = [...(data.value?.entries ?? [])]
    atTop.value = true
  }

  async function disconnect(id?: string): Promise<void> {
    try {
      await deleteJSON(id ? connectionsPath(conditions, { id, single: true }) : connectionsPath(conditions))
    } finally {
      await load(!id)
    }
  }

  return {
    conditions, data, rows, selected, error, atTop, now, hasNew, load, loadMore, disconnect, select, closeDetail, showLatest,
  }
}
