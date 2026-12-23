import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError } from '../api/client'
import type { DNSCacheFlushResponse, DNSCacheResponse, DNSLogResponse, DNSRecord } from '../types/api'

const { getJSON, deleteJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), deleteJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON, deleteJSON }
})

import { DNS_LOG_LIMIT, DNS_LOG_PAGE, useDNSLog } from './useDNSLog'
import { POLL_TIMEOUT_MS } from '../api/client'

const make = (id: number, overrides: Partial<DNSRecord> = {}): DNSRecord => ({
  id: `2026-12-23T23:15:56Z:dl_${id}`,
  at: '2026-12-23T23:15:56Z',
  name: `example-${id}.com`,
  type: 'A',
  client: '192.0.2.10',
  status: 'NOERROR',
  cached: false,
  upstream: 'udp://192.0.2.53:53',
  elapsedMs: 10,
  answers: [{ type: 'A', ttl: 60, data: '192.0.2.1' }],
  ...overrides,
})
const page = (reset: boolean, records: DNSRecord[]): DNSLogResponse => ({ reset, records })
const ids = (records: readonly DNSRecord[]) => records.map((record) => record.id)
const logPath = (after?: string) => `/api/v1/dae/dns/log${after ? `?after=${encodeURIComponent(after)}` : ''}`
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

describe('useDNSLog', () => {
  beforeEach(() => {
    getJSON.mockReset()
    deleteJSON.mockReset()
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('第一次读取不带 after，reset 后整份替换并标成已加载', async () => {
    getJSON.mockResolvedValueOnce(page(true, [make(3), make(2), make(1)]))
    const log = useDNSLog()
    expect(log.records.value).toEqual([])
    expect(log.waiting.value).toEqual([])
    expect(log.loaded.value).toBe(false)
    expect(log.error.value).toBe('')
    expect(log.failure.value).toBeNull()
    expect(log.hasNew.value).toBe(false)
    expect(DNS_LOG_LIMIT).toBe(1000)
    expect(DNS_LOG_PAGE).toBe(200)

    await log.poll()

    expect(getJSON).toHaveBeenCalledTimes(1)
    expect(getJSON).toHaveBeenCalledWith('/api/v1/dae/dns/log', { signal: expect.any(AbortSignal), timeoutMs: POLL_TIMEOUT_MS })
    expect(ids(log.records.value)).toEqual(ids([make(3), make(2), make(1)]))
    expect(log.waiting.value).toEqual([])
    expect(log.loaded.value).toBe(true)
    expect(log.error.value).toBe('')
  })

  it('之后用最新一条的 id 接上，新记录在前并去重', async () => {
    getJSON
      .mockResolvedValueOnce(page(true, [make(3), make(2)]))
      .mockResolvedValueOnce(page(false, [make(5), make(4), make(3)]))
    const log = useDNSLog()
    await log.poll()
    await log.poll()

    expect(getJSON.mock.calls[1]?.[0]).toBe('/api/v1/dae/dns/log?after=2026-12-23T23%3A15%3A56Z%3Adl_3')
    expect(ids(log.records.value)).toEqual(ids([make(5), make(4), make(3), make(2)]))
    expect(log.waiting.value).toEqual([])
    expect(log.hasNew.value).toBe(false)
  })

  it('不在顶部时新记录进 waiting，不打断正在看的列表；后续 after 用 waiting[0]', async () => {
    getJSON
      .mockResolvedValueOnce(page(true, [make(3), make(2), make(1)]))
      .mockResolvedValueOnce(page(false, [make(5), make(4)]))
      .mockResolvedValueOnce(page(false, [make(6)]))
    const log = useDNSLog()
    await log.poll()
    log.atTop.value = false
    await log.poll()

    expect(ids(log.records.value)).toEqual(ids([make(3), make(2), make(1)]))
    expect(ids(log.waiting.value)).toEqual(ids([make(5), make(4)]))
    expect(log.hasNew.value).toBe(true)

    await log.poll()
    expect(getJSON.mock.calls[2]?.[0]).toBe(logPath(make(5).id))
    expect(ids(log.records.value)).toEqual(ids([make(3), make(2), make(1)]))
    expect(ids(log.waiting.value)).toEqual(ids([make(6), make(5), make(4)]))

    log.applyWaiting()
    expect(ids(log.records.value)).toEqual(ids([make(6), make(5), make(4), make(3), make(2), make(1)]))
    expect(log.waiting.value).toEqual([])
    expect(log.hasNew.value).toBe(false)
    expect(log.atTop.value).toBe(true)
  })

  it('reset 为真时即使正在往下看也整份替换并清空 waiting', async () => {
    getJSON
      .mockResolvedValueOnce(page(true, [make(3), make(2)]))
      .mockResolvedValueOnce(page(false, [make(4)]))
      .mockResolvedValueOnce(page(true, [make(9), make(8)]))
    const log = useDNSLog()
    await log.poll()
    log.atTop.value = false
    await log.poll()
    expect(log.hasNew.value).toBe(true)

    await log.poll()

    expect(ids(log.records.value)).toEqual(ids([make(9), make(8)]))
    expect(log.waiting.value).toEqual([])
    expect(log.hasNew.value).toBe(false)
    expect(log.atTop.value).toBe(false)
  })

  it('接上后超过 1000 条只留最新的 1000 条', async () => {
    const initial = Array.from({ length: DNS_LOG_LIMIT }, (_, index) => make(DNS_LOG_LIMIT - index))
    getJSON
      .mockResolvedValueOnce(page(true, initial))
      .mockResolvedValueOnce(page(false, [make(DNS_LOG_LIMIT + 2), make(DNS_LOG_LIMIT + 1)]))
    const log = useDNSLog()
    await log.poll()
    await log.poll()

    expect(log.records.value).toHaveLength(DNS_LOG_LIMIT)
    expect(log.records.value[0]?.id).toBe(make(DNS_LOG_LIMIT + 2).id)
    expect(log.records.value[1]?.id).toBe(make(DNS_LOG_LIMIT + 1).id)
    expect(log.records.value.at(-1)?.id).toBe(make(3).id)
  })

  it('waiting 也最多攒 1000 条，最新的在前', async () => {
    const initial = Array.from({ length: DNS_LOG_LIMIT }, (_, index) => make(DNS_LOG_LIMIT - index))
    const newer = Array.from({ length: 5 }, (_, index) => make(DNS_LOG_LIMIT + 5 - index))
    getJSON
      .mockResolvedValueOnce(page(true, [make(1)]))
      .mockResolvedValueOnce(page(false, initial))
      .mockResolvedValueOnce(page(false, newer))
    const log = useDNSLog()
    await log.poll()
    log.atTop.value = false
    await log.poll()
    expect(log.waiting.value).toHaveLength(DNS_LOG_LIMIT)

    await log.poll()
    expect(log.waiting.value).toHaveLength(DNS_LOG_LIMIT)
    expect(log.waiting.value[0]?.id).toBe(make(DNS_LOG_LIMIT + 5).id)
    expect(log.waiting.value.at(-1)?.id).toBe(make(6).id)
  })

  it('reset 返回超过 1000 条时也截断', async () => {
    const many = Array.from({ length: DNS_LOG_LIMIT + 5 }, (_, index) => make(DNS_LOG_LIMIT + 5 - index))
    getJSON.mockResolvedValueOnce(page(true, many))
    const log = useDNSLog()
    await log.poll()

    expect(log.records.value).toHaveLength(DNS_LOG_LIMIT)
    expect(log.records.value[0]?.id).toBe(make(DNS_LOG_LIMIT + 5).id)
    expect(log.records.value.at(-1)?.id).toBe(make(6).id)
  })

  it('读取失败保留旧数据，记下 failure 的 code/message，成功后清空', async () => {
    getJSON
      .mockResolvedValueOnce(page(true, [make(2), make(1)]))
      .mockRejectedValueOnce(new APIError(503, { error: { code: 'dae_api_disabled', message: 'dae API 没有开启' } }))
      .mockResolvedValueOnce(page(false, []))
    const log = useDNSLog()
    await log.poll()
    await log.poll()

    expect(ids(log.records.value)).toEqual(ids([make(2), make(1)]))
    expect(log.waiting.value).toEqual([])
    expect(log.error.value).toBe('dae API 没有开启')
    expect(log.failure.value).toEqual({ code: 'dae_api_disabled', message: 'dae API 没有开启' })
    expect(log.loaded.value).toBe(true)

    await log.poll()
    expect(log.error.value).toBe('')
    expect(log.failure.value).toBeNull()
    expect(ids(log.records.value)).toEqual(ids([make(2), make(1)]))
  })

  it('第一次读取失败也标成已加载；非 API 错误给中文兜底', async () => {
    getJSON.mockRejectedValueOnce('boom')
    const log = useDNSLog()
    await log.poll()

    expect(log.loaded.value).toBe(true)
    expect(log.error.value).toBe('读取 DNS 查询日志失败')
    expect(log.failure.value).toEqual({ code: '', message: '读取 DNS 查询日志失败' })
    expect(log.records.value).toEqual([])
  })

  it('start 立即读取，之后每 3 秒读一次；stop 后不再读', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    getJSON.mockResolvedValue(page(true, [make(1)]))
    const log = useDNSLog()
    log.start()
    expect(getJSON).toHaveBeenCalledTimes(1)
    await flush()
    expect(log.loaded.value).toBe(true)

    await vi.advanceTimersByTimeAsync(2999)
    expect(getJSON).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    await flush()
    expect(getJSON).toHaveBeenCalledTimes(2)

    log.stop()
    await vi.advanceTimersByTimeAsync(9000)
    expect(getJSON).toHaveBeenCalledTimes(2)
  })

  it('loadCache 读缓存条数，失败置 null 不抛', async () => {
    getJSON
      .mockResolvedValueOnce({ entries: 342 } satisfies DNSCacheResponse)
      .mockRejectedValueOnce(new Error('dae unavailable'))
    const log = useDNSLog()
    expect(log.cacheEntries.value).toBeNull()

    await log.loadCache()
    expect(getJSON).toHaveBeenCalledWith('/api/v1/dae/dns/cache')
    expect(log.cacheEntries.value).toBe(342)

    await expect(log.loadCache()).resolves.toBeUndefined()
    expect(log.cacheEntries.value).toBeNull()
  })

  it('flushCache 删除成功后重读缓存条数并返回 deleted', async () => {
    getJSON.mockResolvedValueOnce({ entries: 0 } satisfies DNSCacheResponse)
    deleteJSON.mockResolvedValueOnce({ deleted: 342 } satisfies DNSCacheFlushResponse)
    const log = useDNSLog()

    await expect(log.flushCache()).resolves.toBe(342)
    expect(deleteJSON).toHaveBeenCalledWith('/api/v1/dae/dns/cache')
    expect(getJSON).toHaveBeenCalledWith('/api/v1/dae/dns/cache')
    expect(log.cacheEntries.value).toBe(0)
  })

  it('flushCache 失败时抛出，不重读缓存', async () => {
    deleteJSON.mockRejectedValueOnce(new Error('flush denied'))
    const log = useDNSLog()

    await expect(log.flushCache()).rejects.toThrow('flush denied')
    expect(getJSON).not.toHaveBeenCalled()
    expect(log.cacheEntries.value).toBeNull()
  })
})
