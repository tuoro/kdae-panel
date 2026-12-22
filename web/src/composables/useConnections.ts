import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { SLOW_POLL_TIMEOUT_MS, deleteJSON, getJSON } from '../api/client'
import type { ConnectionEntry, ConnectionsResponse } from '../types/api'
import {
  connectionConditionKey,
  connectionFilterQuery,
  connectionQuery,
  defaultConnectionConditions,
  markConnectionEnded,
  mergeConnectionRows,
  type ConnectionConditions,
  type ConnectionRowMode,
  type ConnectionSort,
  type ConnectionState,
} from '../utils/connections'
import { useVisiblePolling } from './useVisiblePolling'

export interface ConnectionScrollState {
  atTop: boolean
  nearBottom: boolean
}

/**
 * 连接页的数据层：唯一请求地址 /api/v1/connections，3 秒可见轮询。
 * 条件变化取消旧请求再发；搜索停顿 250ms；旧响应用请求代次和条件 key 双重拦截。
 */
export function useConnections() {
  const conditions = reactive<ConnectionConditions>(defaultConnectionConditions())
  const data = ref<ConnectionsResponse | null>(null)
  const rows = ref<ConnectionEntry[]>([])
  const limit = ref(200)
  const matched = ref(0)
  const loading = ref(true)
  const loadError = ref('')
  const actionError = ref('')
  const detailError = ref('')
  const hasNew = ref(false)
  const selectedId = ref<string | null>(null)
  const selectedRow = ref<ConnectionEntry | null>(null)
  const detailOpen = computed(() => selectedId.value !== null)
  const atTop = ref(true)
  const resetTick = ref(0)
  const disconnecting = ref(false)
  const detailDisconnecting = ref(false)

  let started = false
  let requestTicket = 0
  let pendingMode: ConnectionRowMode = 'poll'
  let qTimer: ReturnType<typeof setTimeout> | undefined
  let forcedEndedId: string | null = null
  let loadingMore = false

  function clearQTimer(): void {
    if (qTimer !== undefined) {
      globalThis.clearTimeout(qTimer)
      qTimer = undefined
    }
  }

  function applyResponse(response: ConnectionsResponse, mode: ConnectionRowMode, requestedSelected: string | null): void {
    data.value = response
    loadError.value = ''
    loading.value = false
    matched.value = response.matched ?? 0
    const effective: ConnectionRowMode = (mode === 'replace' || atTop.value) ? 'replace' : mode
    const update = mergeConnectionRows(rows.value, response.entries ?? [], effective)
    rows.value = update.rows
    hasNew.value = effective !== 'replace' && update.banner
    if (requestedSelected !== null && requestedSelected === selectedId.value) {
      if (response.selected) {
        selectedRow.value = forcedEndedId === response.selected.id ? markConnectionEnded(response.selected) : response.selected
      } else if (selectedRow.value) {
        selectedRow.value = markConnectionEnded(selectedRow.value)
      }
    }
  }

  async function fetchConnections(signal: AbortSignal): Promise<void> {
    const ticket = ++requestTicket
    const key = connectionConditionKey(conditions)
    const requestedSelected = selectedId.value
    const mode = pendingMode
    pendingMode = 'poll'
    const query = connectionQuery(conditions, limit.value, requestedSelected)
    try {
      const response = await getJSON<ConnectionsResponse>(query, { signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
      if (signal.aborted || ticket !== requestTicket || key !== connectionConditionKey(conditions)) return
      applyResponse(response, mode, requestedSelected)
    } catch (error) {
      if (signal.aborted || ticket !== requestTicket || key !== connectionConditionKey(conditions)) return
      loading.value = false
      loadError.value = error instanceof Error ? error.message : '读取连接失败'
    }
  }

  const polling = useVisiblePolling({ refresh: fetchConnections, intervalMs: 3000 })

  function nextRequest(mode: ConnectionRowMode): void {
    pendingMode = mode
    polling.cancel()
    void polling.poll().catch(() => {})
  }

  function resetAndPoll(): void {
    hasNew.value = false
    limit.value = 200
    resetTick.value += 1
    nextRequest('replace')
  }

  watch(() => conditions.q, () => {
    if (!started) return
    clearQTimer()
    polling.cancel()
    qTimer = globalThis.setTimeout(() => {
      qTimer = undefined
      if (started) resetAndPoll()
    }, 250)
  })

  watch(() => [conditions.state, conditions.group, conditions.client, conditions.target, conditions.sort], () => {
    if (!started) return
    clearQTimer()
    resetAndPoll()
  })

  onMounted(() => {
    started = true
    polling.start()
  })
  onBeforeUnmount(() => {
    started = false
    clearQTimer()
  })

  async function reload(): Promise<void> {
    clearQTimer()
    hasNew.value = false
    limit.value = 200
    resetTick.value += 1
    pendingMode = 'replace'
    polling.cancel()
    await polling.poll().catch(() => {})
  }

  async function refreshNow(mode: ConnectionRowMode = 'poll'): Promise<void> {
    pendingMode = mode
    polling.cancel()
    await polling.poll().catch(() => {})
  }

  async function loadMore(): Promise<void> {
    if (loadingMore || loading.value || limit.value >= 2000 || matched.value <= rows.value.length) return
    loadingMore = true
    limit.value = Math.min(2000, limit.value + 200)
    try {
      await refreshNow('append')
    } finally {
      loadingMore = false
    }
  }

  function updateScroll(state: ConnectionScrollState): void {
    atTop.value = state.atTop
  }

  function showLatest(): void {
    const response = data.value
    if (!response) return
    rows.value = [...(response.entries ?? [])]
    matched.value = response.matched ?? matched.value
    hasNew.value = false
  }

  function selectRow(row: ConnectionEntry): void {
    forcedEndedId = null
    detailError.value = ''
    selectedId.value = row.id
    selectedRow.value = row
    nextRequest('poll')
  }

  function closeDetail(): void {
    selectedId.value = null
    detailError.value = ''
    forcedEndedId = null
  }

  function filterByClient(client: string): void {
    conditions.client = client
    closeDetail()
  }

  function filterByTarget(target: string): void {
    conditions.target = target
    closeDetail()
  }

  function clearFilters(): void {
    conditions.q = ''
    conditions.group = ''
    conditions.client = ''
    conditions.target = ''
  }

  async function disconnectBatch(): Promise<boolean> {
    if (disconnecting.value || conditions.state !== 'active') return false
    disconnecting.value = true
    actionError.value = ''
    try {
      await deleteJSON(`/api/v1/connections?${connectionFilterQuery(conditions)}`)
      await refreshNow('poll')
      return true
    } catch (error) {
      actionError.value = error instanceof Error ? error.message : '断开连接失败'
      return false
    } finally {
      disconnecting.value = false
    }
  }

  async function disconnectOne(id: string): Promise<boolean> {
    if (detailDisconnecting.value) return false
    detailDisconnecting.value = true
    detailError.value = ''
    try {
      await deleteJSON(`/api/v1/connections/${encodeURIComponent(id)}`)
      forcedEndedId = id
      if (selectedRow.value?.id === id) selectedRow.value = markConnectionEnded(selectedRow.value)
      await refreshNow('poll')
      return true
    } catch (error) {
      detailError.value = error instanceof Error ? error.message : '断开连接失败'
      return false
    } finally {
      detailDisconnecting.value = false
    }
  }

  return {
    conditions,
    data,
    rows,
    limit,
    matched,
    loading,
    loadError,
    actionError,
    detailError,
    hasNew,
    selectedId,
    selectedRow,
    detailOpen,
    resetTick,
    disconnecting,
    detailDisconnecting,
    reload,
    refreshNow,
    loadMore,
    updateScroll,
    showLatest,
    selectRow,
    closeDetail,
    filterByClient,
    filterByTarget,
    clearFilters,
    disconnectBatch,
    disconnectOne,
    setState(value: ConnectionState) { conditions.state = value },
    setSort(value: ConnectionSort) { conditions.sort = value },
  }
}
