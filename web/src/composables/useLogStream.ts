import { ref, shallowRef } from 'vue'
import { APIError, getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { LogEntry } from '../types/api'
import { toLogRow, type LogRow } from '../utils/logs'
import { useVisiblePolling } from './useVisiblePolling'

export const LOG_FETCH_LIMIT = 500
const POLL_INTERVAL_MS = 5000

export function useLogStream(isAtTop: () => boolean) {
  const rows = shallowRef<LogRow[]>([])
  const waiting = shallowRef<LogRow[]>([])
  const loaded = ref(false)
  const error = ref('')

  async function read(signal: AbortSignal, after?: string): Promise<LogRow[]> {
    const query = `limit=${LOG_FETCH_LIMIT}${after ? `&after=${encodeURIComponent(after)}` : ''}`
    const entries = await getJSON<LogEntry[]>(`/api/v1/logs?${query}`, { signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
    // 数组是刚解析出来的；后端已把上限夹到 500，直接倒序成最新在前。
    return entries.reverse().map((entry) => toLogRow(entry))
  }

  function applyWaiting(): void {
    if (!waiting.value.length) return
    rows.value = [...waiting.value, ...rows.value].slice(0, LOG_FETCH_LIMIT)
    waiting.value = []
  }

  async function refresh(signal: AbortSignal): Promise<void> {
    try {
      const cursor = (waiting.value[0] ?? rows.value[0])?.cursor
      let fresh: LogRow[] | null = null
      if (cursor) {
        try {
          fresh = await read(signal, cursor)
        } catch (caught) {
          if (signal.aborted) return
          // 只有面板答了错误才可能是游标失效；网络超时直接报错，不再多打一次接口。
          if (!(caught instanceof APIError)) throw caught
          fresh = null
        }
      }
      if (signal.aborted) return
      if (!fresh) {
        const recent = await read(signal)
        if (signal.aborted) return
        rows.value = recent
        waiting.value = []
      } else if (fresh.length === LOG_FETCH_LIMIT) {
        const recent = await read(signal)
        if (signal.aborted) return
        // 落后太多：最近 500 条先放进 waiting，别把正在往下看的人带走。
        waiting.value = recent
      } else if (fresh.length) {
        waiting.value = [...fresh, ...waiting.value].slice(0, LOG_FETCH_LIMIT)
      }
      if (signal.aborted) return
      if (isAtTop()) applyWaiting()
      error.value = ''
    } catch (caught) {
      if (signal.aborted) return
      error.value = caught instanceof Error ? caught.message : '读取日志失败'
    } finally {
      if (!signal.aborted) loaded.value = true
    }
  }

  const { start, stop, poll } = useVisiblePolling({ refresh, intervalMs: POLL_INTERVAL_MS })

  return { rows, waiting, loaded, error, start, stop, poll, applyWaiting }
}
