import { ref, shallowRef } from 'vue'
import { APIError, deleteJSON, getJSON, POLL_TIMEOUT_MS } from '../api/client'
import type { DNSCacheFlushResponse, DNSCacheResponse, DNSLogResponse, DNSRecord } from '../types/api'
import { useVisiblePolling } from './useVisiblePolling'

export const DNS_LOG_LIMIT = 1000
export const DNS_LOG_PAGE = 200
const POLL_INTERVAL_MS = 3000

export interface DNSLogFailure {
  code: string
  message: string
}

function failureOf(caught: unknown): DNSLogFailure {
  const message = caught instanceof Error && caught.message ? caught.message : '读取 DNS 查询日志失败'
  return { code: caught instanceof APIError ? caught.code : '', message }
}

/** 新记录在前，拼起来只留最近 1000 条。游标不会读到重复记录。 */
function mergeRecords(...lists: readonly (readonly DNSRecord[])[]): DNSRecord[] {
  return lists.flat().slice(0, DNS_LOG_LIMIT)
}

/** DNS 查询日志的数据层：3 秒可见轮询，最多留 1000 条。 */
export function useDNSLog() {
  const records = shallowRef<DNSRecord[]>([])
  const waiting = shallowRef<DNSRecord[]>([])
  const loaded = ref(false)
  const failure = ref<DNSLogFailure | null>(null)
  const atTop = ref(true)
  const cacheEntries = ref<number | null>(null)
  let cacheRead = 0

  function applyWaiting(): void {
    atTop.value = true
    if (!waiting.value.length) return
    records.value = mergeRecords(waiting.value, records.value)
    waiting.value = []
  }

  async function refresh(signal: AbortSignal): Promise<void> {
    try {
      const after = waiting.value[0]?.id ?? records.value[0]?.id
      const page = await getJSON<DNSLogResponse>(
        `/api/v1/dae/dns/log${after ? `?after=${encodeURIComponent(after)}` : ''}`,
        { signal, timeoutMs: POLL_TIMEOUT_MS },
      )
      if (signal.aborted) return
      if (page.reset) {
        records.value = page.records.slice(0, DNS_LOG_LIMIT)
        waiting.value = []
      } else if (page.records.length) {
        if (atTop.value) {
          records.value = mergeRecords(page.records, waiting.value, records.value)
          waiting.value = []
        } else {
          waiting.value = mergeRecords(page.records, waiting.value)
        }
      }
      // 已经回到顶部时，之前攒着的也一起放出来。
      if (atTop.value && waiting.value.length) applyWaiting()
      failure.value = null
    } catch (caught) {
      if (signal.aborted) return
      failure.value = failureOf(caught)
    } finally {
      if (!signal.aborted) loaded.value = true
    }
  }

  const { start, stop, poll } = useVisiblePolling({ refresh, intervalMs: POLL_INTERVAL_MS })

  /** 打开日志页和清空后调用；失败就藏起来，不抛。 */
  async function loadCache(): Promise<void> {
    const own = ++cacheRead
    try {
      const response = await getJSON<DNSCacheResponse>('/api/v1/dae/dns/cache')
      if (own === cacheRead) cacheEntries.value = response.entries
    } catch {
      if (own === cacheRead) cacheEntries.value = null
    }
  }

  /** 失败抛出，由触发的地方显示；成功后重读条数。 */
  async function flushCache(): Promise<number> {
    const response = await deleteJSON<DNSCacheFlushResponse>('/api/v1/dae/dns/cache')
    await loadCache()
    return response.deleted
  }

  return { records, waiting, loaded, failure, atTop, cacheEntries, start, stop, poll, applyWaiting, loadCache, flushCache }
}
