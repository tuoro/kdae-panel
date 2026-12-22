import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError } from '../api/client'
import type { LogEntry } from '../types/api'

const { getJSON } = vi.hoisted(() => ({ getJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON }
})

import { LOG_FETCH_LIMIT, useLogStream } from './useLogStream'
import { SLOW_POLL_TIMEOUT_MS } from '../api/client'

const make = (index: number, offset = 0): LogEntry => ({
  timestamp: new Date(Date.UTC(2026, 9, 13, 7, 0, 0) + (index + offset) * 1000).toISOString(),
  priority: 6, level: 'info', message: `line-${index + offset}`, unit: 'dae.service', pid: '100', cursor: `c${index + offset}`,
})
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

describe('useLogStream', () => {
  let atTop = true
  let visibility: DocumentVisibilityState = 'visible'
  let listener: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    atTop = true
    visibility = 'visible'
    listener = undefined
    getJSON.mockReset()
    vi.stubGlobal('document', {
      get visibilityState() { return visibility },
      addEventListener: (_name: string, fn: () => void) => { listener = fn },
      removeEventListener: (_name: string, fn: () => void) => { if (listener === fn) listener = undefined },
    })
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('慢接口不被轮询中止；下一轮用最新游标继续', async () => {
    let resolve!: (value: LogEntry[]) => void
    getJSON
      .mockImplementationOnce(() => new Promise<LogEntry[]>((done) => { resolve = done }))
      .mockResolvedValueOnce([])
    const stream = useLogStream(() => atTop)
    stream.start()
    await vi.advanceTimersByTimeAsync(16000)
    expect(getJSON).toHaveBeenCalledTimes(1)
    const options = getJSON.mock.calls[0]?.[1] as { signal: AbortSignal; timeoutMs: number }
    expect(options.signal.aborted).toBe(false)
    expect(options.timeoutMs).toBe(SLOW_POLL_TIMEOUT_MS)
    resolve([make(1), make(2)])
    await flush()
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c2', 'c1'])
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(getJSON).toHaveBeenCalledTimes(2)
    expect(getJSON.mock.calls[1]?.[0]).toBe('/api/v1/logs?limit=500&after=c2')
    stream.stop()
  })

  it('列表满 500 时往下看，新日志一条不丢且顺序正确', async () => {
    atTop = false
    const initial = Array.from({ length: LOG_FETCH_LIMIT }, (_, index) => make(index + 1))
    getJSON
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce([make(501), make(502)])
      .mockResolvedValueOnce([])
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    expect(stream.rows.value).toHaveLength(LOG_FETCH_LIMIT)
    expect(stream.rows.value[0]?.cursor).toBe('c500')
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.rows.value[0]?.cursor).toBe('c500')
    expect(stream.waiting.value.map((row) => row.cursor)).toEqual(['c502', 'c501'])
    expect(getJSON.mock.calls[1]?.[0]).toBe('/api/v1/logs?limit=500&after=c500')
    stream.applyWaiting()
    expect(stream.rows.value).toHaveLength(LOG_FETCH_LIMIT)
    expect(stream.rows.value.slice(0, 3).map((row) => row.cursor)).toEqual(['c502', 'c501', 'c500'])
    expect(stream.rows.value.at(-1)?.cursor).toBe('c3')
    stream.stop()
  })

  it('一批读满 500 时不动正在看的列表', async () => {
    atTop = false
    const full = Array.from({ length: LOG_FETCH_LIMIT }, (_, index) => make(index + 1001))
    const recent = Array.from({ length: LOG_FETCH_LIMIT }, (_, index) => make(index + 2001))
    getJSON
      .mockResolvedValueOnce([make(1)])
      .mockResolvedValueOnce(full)
      .mockResolvedValueOnce(recent)
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    const before = stream.rows.value
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.rows.value).toBe(before)
    expect(stream.waiting.value).toHaveLength(LOG_FETCH_LIMIT)
    expect(getJSON).toHaveBeenCalledTimes(3)
    expect(getJSON.mock.calls[2]?.[0]).toBe('/api/v1/logs?limit=500')
    stream.applyWaiting()
    expect(stream.rows.value[0]?.cursor).toBe('c2500')
    stream.stop()
  })

  it('筛选为空导致列表不在页面时，新批次仍按时间顺序接上 waiting', async () => {
    atTop = false
    getJSON
      .mockResolvedValueOnce([make(1)])
      .mockResolvedValueOnce([make(2)])
      .mockResolvedValueOnce([make(3)])
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.waiting.value.map((row) => row.cursor)).toEqual(['c2'])
    atTop = true
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.waiting.value).toEqual([])
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c3', 'c2', 'c1'])
    stream.stop()
  })

  it('超时失败后下一轮继续读取，不永久卡在请求中', async () => {
    getJSON
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce([make(1)])
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    expect(stream.error.value).toBe('timeout')
    expect(stream.loaded.value).toBe(true)
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(getJSON).toHaveBeenCalledTimes(2)
    expect(stream.error.value).toBe('')
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c1'])
    stream.stop()
  })

  it('游标失效回退首读；首读也错才保留旧行并报错', async () => {
    getJSON
      .mockResolvedValueOnce([make(1)])
      .mockRejectedValueOnce(new APIError(400, { error: { message: 'cursor expired', code: 'invalid_cursor' } }))
      .mockResolvedValueOnce([make(2)])
      .mockRejectedValueOnce(new APIError(400, { error: { message: 'still expired', code: 'invalid_cursor' } }))
      .mockRejectedValueOnce(new APIError(503, { error: { message: 'second', code: 'logs_unavailable' } }))
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(getJSON.mock.calls[2]?.[0]).toBe('/api/v1/logs?limit=500')
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c2'])
    expect(stream.error.value).toBe('')
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c2'])
    expect(stream.error.value).toBe('second')
    stream.stop()
  })

  it('网络错误不额外回退首读', async () => {
    getJSON
      .mockResolvedValueOnce([make(1)])
      .mockRejectedValueOnce(new Error('network down'))
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(getJSON).toHaveBeenCalledTimes(2)
    expect(stream.error.value).toBe('network down')
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c1'])
    stream.stop()
  })

  it('后台回来时中止旧请求并立刻再读一次', async () => {
    let resolve!: (value: LogEntry[]) => void
    getJSON
      .mockImplementationOnce(() => new Promise<LogEntry[]>((done) => { resolve = done }))
      .mockResolvedValueOnce([make(1)])
    const stream = useLogStream(() => atTop)
    stream.start()
    const firstSignal = getJSON.mock.calls[0]?.[1].signal as AbortSignal
    visibility = 'visible'
    listener?.()
    expect(firstSignal.aborted).toBe(true)
    expect(getJSON).toHaveBeenCalledTimes(2)
    resolve([])
    await flush()
    expect(stream.rows.value.map((row) => row.cursor)).toEqual(['c1'])
    stream.stop()
  })

  it('没有新日志时保持数组引用不变', async () => {
    getJSON
      .mockResolvedValueOnce([make(1)])
      .mockResolvedValueOnce([])
    const stream = useLogStream(() => atTop)
    stream.start()
    await flush()
    const before = stream.rows.value
    await vi.advanceTimersByTimeAsync(5000)
    await flush()
    expect(stream.rows.value).toBe(before)
    stream.stop()
  })
})
