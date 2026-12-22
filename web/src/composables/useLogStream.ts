import { getCurrentInstance, onBeforeUnmount, ref, shallowRef } from 'vue'
import { getJSON } from '../api/client'
import type { LogEntry } from '../types/api'
import { prepareLogRow, type LogRow } from '../utils/logs'

export const LOG_FETCH_LIMIT = 500

export interface LogStreamOptions {
  fetchLogs?: (after: string | undefined, limit: number, signal: AbortSignal) => Promise<LogEntry[]>
  intervalMs?: number
  prepare?: (entry: LogEntry, now?: Date) => LogRow
  isAtTop?: () => boolean
  visibility?: { isVisible: () => boolean; subscribe: (listener: () => void) => () => void }
}

function defaultVisibility(): { isVisible: () => boolean; subscribe: (listener: () => void) => () => void } {
  if (typeof document === 'undefined') return { isVisible: () => true, subscribe: () => () => {} }
  return {
    isVisible: () => document.visibilityState === 'visible',
    subscribe: (listener) => {
      document.addEventListener('visibilitychange', listener)
      return () => document.removeEventListener('visibilitychange', listener)
    },
  }
}

export function useLogStream(options: LogStreamOptions = {}) {
  const limit = LOG_FETCH_LIMIT
  const intervalMs = options.intervalMs ?? 5000
  const prepare = options.prepare ?? ((entry: LogEntry, now?: Date) => prepareLogRow(entry, now))
  const isAtTop = options.isAtTop ?? (() => true)
  const visibility = options.visibility ?? defaultVisibility()
  const fetchLogs = options.fetchLogs ?? ((after: string | undefined, count: number, signal: AbortSignal) =>
    getJSON<LogEntry[]>(`/api/v1/logs?limit=${count}${after ? `&after=${encodeURIComponent(after)}` : ''}`, { signal }))

  const entries = shallowRef<LogRow[]>([])
  const waiting = shallowRef<LogRow[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const errorMessage = ref('')
  let cursor = ''
  let timer: ReturnType<typeof setInterval> | undefined
  let unsubscribe: (() => void) | undefined
  let controller: AbortController | undefined
  let requestSeq = 0
  let inFlight = false

  function toNewestRows(raw: LogEntry[]): LogRow[] {
    return [...raw].reverse().map((entry) => prepare(entry))
  }

  function newestCursor(raw: LogEntry[]): string {
    return raw.length ? raw[raw.length - 1]!.cursor : cursor
  }

  function applyRecent(raw: LogEntry[]): void {
    entries.value = toNewestRows(raw).slice(0, limit)
    waiting.value = []
    cursor = newestCursor(raw)
  }

  function appendNew(raw: LogEntry[]): void {
    if (!raw.length) return
    const rows = toNewestRows(raw)
    cursor = newestCursor(raw)
    if (isAtTop()) {
      entries.value = [...rows, ...entries.value].slice(0, limit)
      return
    }
    const room = Math.max(0, limit - entries.value.length)
    waiting.value = [...rows, ...waiting.value].slice(0, room)
  }

  async function fetchPage(after: string | undefined, signal: AbortSignal): Promise<LogEntry[]> {
    return fetchLogs(after, limit, signal)
  }

  async function poll(options: { abort?: boolean } = {}): Promise<void> {
    if (inFlight) {
      if (!options.abort) return
      controller?.abort()
    }
    const seq = ++requestSeq
    const ac = new AbortController()
    controller = ac
    inFlight = true
    // 只有首屏显示 loading；后续轮询不改任何会影响列表渲染的状态。
    if (!loaded.value) loading.value = true
    try {
      let raw: LogEntry[]
      if (!cursor) {
        raw = await fetchPage(undefined, ac.signal)
        if (seq !== requestSeq) return
        applyRecent(raw)
      } else {
        try {
          raw = await fetchPage(cursor, ac.signal)
        } catch (error) {
          if (ac.signal.aborted || seq !== requestSeq) return
          const fallback = await fetchPage(undefined, ac.signal)
          if (seq !== requestSeq) return
          applyRecent(fallback)
          loaded.value = true
          errorMessage.value = ''
          return
        }
        if (seq !== requestSeq) return
        if (raw.length >= limit) {
          const recent = await fetchPage(undefined, ac.signal)
          if (seq !== requestSeq) return
          applyRecent(recent)
        } else {
          appendNew(raw)
        }
      }
      loaded.value = true
      errorMessage.value = ''
    } catch (error) {
      if (seq !== requestSeq || ac.signal.aborted) return
      loaded.value = true
      errorMessage.value = error instanceof Error ? error.message : '读取日志失败'
    } finally {
      if (seq === requestSeq) {
        inFlight = false
        controller = undefined
        loading.value = false
      }
    }
  }

  function applyWaiting(): void {
    if (!waiting.value.length) return
    entries.value = [...waiting.value, ...entries.value].slice(0, limit)
    waiting.value = []
  }

  function start(): void {
    if (timer) return
    timer = globalThis.setInterval(() => {
      if (!visibility.isVisible() || inFlight) return
      void poll()
    }, intervalMs)
    unsubscribe = visibility.subscribe(() => {
      if (visibility.isVisible()) void poll({ abort: true })
    })
    void poll()
  }

  function stop(): void {
    globalThis.clearInterval(timer)
    timer = undefined
    unsubscribe?.()
    unsubscribe = undefined
    requestSeq++
    controller?.abort()
    controller = undefined
    inFlight = false
    loading.value = false
  }

  if (getCurrentInstance()) onBeforeUnmount(stop)
  return { entries, waiting, loading, loaded, errorMessage, start, stop, poll, applyWaiting }
}
