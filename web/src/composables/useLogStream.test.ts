import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LogEntry } from '../types/api'
import { useLogStream } from './useLogStream'

const make = (name: string, cursor: string, timestamp: string): LogEntry => ({ timestamp, priority: 6, level: 'info', message: name, unit: 'dae.service', pid: '100', cursor })
const flush = async () => { await Promise.resolve(); await Promise.resolve() }
type FetchLogs = (after: string | undefined, limit: number, signal: AbortSignal) => Promise<LogEntry[]>

describe('useLogStream', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('慢接口不被轮询中止', async () => {
    let resolve!: (value: LogEntry[]) => void
    const fetchLogs = vi.fn<FetchLogs>(() => new Promise<LogEntry[]>((done) => { resolve = done }))
    const stream = useLogStream({ fetchLogs, intervalMs: 5000 })
    stream.start()
    await vi.advanceTimersByTimeAsync(16000)
    expect(fetchLogs).toHaveBeenCalledTimes(1)
    expect((fetchLogs.mock.calls[0] as unknown[])[2] instanceof AbortSignal).toBe(true)
    const signal = (fetchLogs.mock.calls[0] as unknown[])[2] as AbortSignal
    expect(signal.aborted).toBe(false)
    resolve([make('a', 'c1', '2026-10-13T07:00:00Z'), make('b', 'c2', '2026-10-13T07:01:00Z')])
    await flush()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['b', 'a'])
    expect(stream.loading.value).toBe(false)
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(fetchLogs).toHaveBeenCalledTimes(2)
    expect(fetchLogs.mock.calls[1]?.[0]).toBe('c2')
    stream.stop()
  })

  it('不在顶端时接到 waiting 前面，应用后接到列表前面', async () => {
    let atTop = false
    const fetchLogs = vi.fn<FetchLogs>()
      .mockResolvedValueOnce([make('old', 'c1', '2026-10-13T07:00:00Z')])
      .mockResolvedValueOnce([make('new', 'c2', '2026-10-13T07:01:00Z')])
    const stream = useLogStream({ fetchLogs, intervalMs: 5000, isAtTop: () => atTop })
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['old'])
    expect(stream.waiting.value.map((row) => row.message)).toEqual(['new'])
    stream.applyWaiting()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['new', 'old'])
    expect(stream.waiting.value).toEqual([])
    atTop = true
    fetchLogs.mockResolvedValueOnce([make('newer', 'c3', '2026-10-13T07:02:00Z')])
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['newer', 'new', 'old'])
    stream.stop()
  })

  it('一批读满 500 时重新读最近 500 条', async () => {
    const full = Array.from({ length: 500 }, (_, index) => make(`line-${index}`, `c${index}`, new Date(1770000000000 + index * 1000).toISOString()))
    const fetchLogs = vi.fn<FetchLogs>()
      .mockResolvedValueOnce([make('old', 'c0', '2026-10-13T07:00:00Z')])
      .mockResolvedValueOnce(full)
      .mockResolvedValueOnce(full)
    const stream = useLogStream({ fetchLogs, intervalMs: 5000 })
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(fetchLogs).toHaveBeenCalledTimes(3)
    expect(fetchLogs.mock.calls[2]?.[0]).toBeUndefined()
    expect(stream.entries.value).toHaveLength(500)
    expect(stream.waiting.value).toEqual([])
    stream.stop()
  })

  it('游标失效后退回首次读取', async () => {
    const fetchLogs = vi.fn<FetchLogs>()
      .mockResolvedValueOnce([make('old', 'c1', '2026-10-13T07:00:00Z')])
      .mockRejectedValueOnce(new Error('cursor expired'))
      .mockResolvedValueOnce([make('fresh', 'c2', '2026-10-13T07:01:00Z')])
    const stream = useLogStream({ fetchLogs, intervalMs: 5000 })
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(fetchLogs.mock.calls[2]?.[0]).toBeUndefined()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['fresh'])
    expect(stream.errorMessage.value).toBe('')
    stream.stop()
  })

  it('后台回来时中止旧请求并立刻再读一次', async () => {
    let listener: (() => void) | undefined
    let visible = true
    let resolveFirst!: (value: LogEntry[]) => void
    const fetchLogs = vi.fn<FetchLogs>()
      .mockImplementationOnce(() => new Promise<LogEntry[]>((done) => { resolveFirst = done }))
      .mockResolvedValueOnce([make('back', 'c2', '2026-10-13T07:01:00Z')])
    const stream = useLogStream({
      fetchLogs, intervalMs: 5000,
      visibility: { isVisible: () => visible, subscribe: (fn) => { listener = fn; return () => { listener = undefined } } },
    })
    stream.start()
    expect(fetchLogs).toHaveBeenCalledTimes(1)
    const firstSignal = fetchLogs.mock.calls[0]?.[2] as AbortSignal
    visible = true
    listener?.()
    expect(firstSignal.aborted).toBe(true)
    expect(fetchLogs).toHaveBeenCalledTimes(2)
    resolveFirst([])
    await flush()
    expect(stream.entries.value.map((row) => row.message)).toEqual(['back'])
    stream.stop()
  })

  it('两次都失败才显示错误，并保留已有行', async () => {
    const fetchLogs = vi.fn<FetchLogs>()
      .mockResolvedValueOnce([make('keep', 'c1', '2026-10-13T07:00:00Z')])
      .mockRejectedValueOnce(new Error('first'))
      .mockRejectedValueOnce(new Error('second'))
    const stream = useLogStream({ fetchLogs, intervalMs: 5000 })
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.errorMessage.value).toBe('second')
    expect(stream.entries.value.map((row) => row.message)).toEqual(['keep'])
    stream.stop()
  })

  it('没有新日志时保持数组引用不变', async () => {
    const fetchLogs = vi.fn<FetchLogs>()
      .mockResolvedValueOnce([make('only', 'c1', '2026-10-13T07:00:00Z')])
      .mockResolvedValueOnce([])
    const stream = useLogStream({ fetchLogs, intervalMs: 5000 })
    stream.start()
    await flush()
    const before = stream.entries.value
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.entries.value).toBe(before)
    stream.stop()
  })
})
