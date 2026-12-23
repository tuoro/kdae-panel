import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { ConnectionEntry, TraceRequest, TraceResponse, TraceResult, TraceRule } from '../types/api'

const { postJSON } = vi.hoisted(() => ({ postJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, postJSON }
})

import { APIError, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import { connectionRuleHit, useConnectionRule } from './useConnectionRule'

const rule = (index: number, text: string, matched = false): TraceRule => ({ index, text, matched })
const result = (rules: TraceRule[], address = '192.0.2.1'): TraceResult => ({ address, outbound: 'media', missing: [], rules })
const trace = (...results: TraceResult[]): TraceResponse => ({ results, lookups: [] })
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

const MEDIA = 'domain(geosite:youtube, geosite:netflix, geosite:spotify) -> media'
const mediaResponse = trace(result([rule(4, MEDIA, true), rule(-1, 'fallback: direct')]))

const makeEntry = (overrides: Partial<ConnectionEntry> = {}): ConnectionEntry => ({
  id: 'c1',
  at: '2026-12-23T23:15:56Z',
  network: 'tcp',
  client: '192.0.2.10',
  host: 'example.com',
  port: 443,
  address: '192.0.2.1:443',
  group: 'media',
  process: '',
  ...overrides,
})

describe('connectionRuleHit', () => {
  it('去向相同的候选正好一条才算命中', () => {
    const hit = connectionRuleHit(mediaResponse.results, 'media')
    expect(hit).toEqual({ index: 4, text: MEDIA, outbound: 'media' })
  })

  it('fallback 也可以命中', () => {
    const results = trace(result([rule(0, 'domain(example.com) -> proxy'), rule(-1, 'fallback: direct', true)])).results
    expect(connectionRuleHit(results, 'direct')).toEqual({ index: -1, text: 'fallback: direct', outbound: 'direct' })
  })

  it('同一条规则和 fallback 去向相同时不算命中', () => {
    const results = trace(result([rule(0, 'domain(example.com) -> media'), rule(-1, 'fallback: media', true)])).results
    expect(connectionRuleHit(results, 'media')).toBeNull()
  })

  it('不同地址分别命中同一个去向也不算命中', () => {
    const results = trace(
      result([rule(1, 'domain(a.example.com) -> media', true), rule(-1, 'fallback: direct')], '192.0.2.1'),
      result([rule(2, 'domain(b.example.com) -> media', true), rule(-1, 'fallback: direct')], '192.0.2.2'),
    ).results
    expect(connectionRuleHit(results, 'media')).toBeNull()
  })

  it('不同地址得出完全相同的候选只算一条', () => {
    const results = trace(
      result([rule(4, MEDIA, true), rule(-1, 'fallback: direct')], '192.0.2.1'),
      result([rule(4, MEDIA, true), rule(-1, 'fallback: direct')], '192.0.2.2'),
    ).results
    expect(connectionRuleHit(results, 'media')).toMatchObject({ index: 4 })
  })

  it('候选的去向都对不上或者 results 为空时不命中', () => {
    expect(connectionRuleHit(mediaResponse.results, 'proxy')).toBeNull()
    expect(connectionRuleHit([], 'media')).toBeNull()
    expect(connectionRuleHit(mediaResponse.results, undefined)).toBeNull()
  })
})

describe('useConnectionRule', () => {
  const disposers: (() => void)[] = []

  beforeEach(() => {
    vi.useFakeTimers()
    postJSON.mockReset()
    disposers.length = 0
  })
  afterEach(() => {
    for (const dispose of disposers) dispose()
    vi.useRealTimers()
  })

  function setup(overrides: Partial<ConnectionEntry> = {}, api = true) {
    const entry = ref<ConnectionEntry>(makeEntry(overrides))
    const enabled = ref(api)
    const scope = effectScope()
    const rule = scope.run(() => useConnectionRule(() => entry.value, () => enabled.value))!
    disposers.push(() => scope.stop())
    return { entry, enabled, rule, stop: () => scope.stop() }
  }

  it('打开后等 300ms 才请求，域名带上解析出的地址和端口', async () => {
    postJSON.mockResolvedValueOnce(mediaResponse)
    const { rule: state } = setup()
    expect(state.visible.value).toBe(true)
    expect(state.value.value).toBe('…')
    expect(state.detail.value).toBe('')

    await vi.advanceTimersByTimeAsync(299)
    expect(postJSON).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(postJSON).toHaveBeenCalledTimes(1)
    expect(postJSON).toHaveBeenCalledWith('/api/v1/dae/trace', {
      network: 'tcp',
      domain: 'example.com',
      address: '192.0.2.1',
      port: 443,
      client: '192.0.2.10',
      clientPort: 0,
      process: '',
    } satisfies TraceRequest, { signal: expect.any(AbortSignal), timeoutMs: SLOW_POLL_TIMEOUT_MS })
    const options = postJSON.mock.calls[0]?.[2] as { signal: AbortSignal; timeoutMs: number }
    expect(options.signal.aborted).toBe(false)

    await flush()
    expect(state.value.value).toBe('第 5 条')
    expect(state.detail.value).toBe('域名 geosite:youtube、geosite:netflix、geosite:spotify')
    expect(state.rule.value).toBe(MEDIA)
    expect(state.link.value).toBe(`/rules?rule=${encodeURIComponent(MEDIA)}`)
  })

  it('host 是 IP 时 domain 为空、address 用 host，端口从地址里取', async () => {
    postJSON.mockResolvedValueOnce(trace())
    setup({ host: '2001:db8::7', address: '[2001:db8::7]:8443', port: undefined, process: undefined, group: 'direct' })
    await vi.advanceTimersByTimeAsync(300)
    expect(postJSON.mock.calls[0]?.[1]).toEqual({
      network: 'tcp', domain: '', address: '2001:db8::7', port: 8443,
      client: '192.0.2.10', clientPort: 0, process: '',
    })
  })

  it('域名连接从 entry.address 取 IP 并去掉方括号，端口优先用 entry.port', async () => {
    postJSON.mockResolvedValueOnce(trace())
    setup({ host: 'api.example.com', address: '[2001:db8::9]:8443', port: 443, process: 'curl' })
    await vi.advanceTimersByTimeAsync(300)
    expect(postJSON.mock.calls[0]?.[1]).toEqual({
      network: 'tcp', domain: 'api.example.com', address: '2001:db8::9', port: 443,
      client: '192.0.2.10', clientPort: 0, process: 'curl',
    })
  })

  it('同一条连接被轮询刷新不重测，等待中的刷新也不重置 300ms', async () => {
    postJSON.mockResolvedValueOnce(mediaResponse)
    const { entry, rule: state } = setup()
    await vi.advanceTimersByTimeAsync(100)
    entry.value = { ...entry.value, download: 1, downloadRate: 2 }
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    expect(postJSON).toHaveBeenCalledTimes(1)
    await flush()
    expect(state.value.value).toBe('第 5 条')

    entry.value = { ...entry.value, download: 3, upload: 4 }
    await nextTick()
    await vi.advanceTimersByTimeAsync(3000)
    expect(postJSON).toHaveBeenCalledTimes(1)
    expect(state.value.value).toBe('第 5 条')
  })

  it('换一条连接时中止旧请求，旧响应不写到新连接上', async () => {
    let resolveFirst!: (value: TraceResponse) => void
    let resolveSecond!: (value: TraceResponse) => void
    postJSON
      .mockImplementationOnce(() => new Promise<TraceResponse>((done) => { resolveFirst = done }))
      .mockImplementationOnce(() => new Promise<TraceResponse>((done) => { resolveSecond = done }))
    const { entry, rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    const firstSignal = postJSON.mock.calls[0]?.[2].signal as AbortSignal
    expect(firstSignal.aborted).toBe(false)

    entry.value = makeEntry({ id: 'c2', host: 'api.example.com', address: '192.0.2.9:443', group: 'proxy' })
    await nextTick()
    expect(firstSignal.aborted).toBe(true)
    expect(state.value.value).toBe('…')

    await vi.advanceTimersByTimeAsync(300)
    expect(postJSON).toHaveBeenCalledTimes(2)
    const secondSignal = postJSON.mock.calls[1]?.[2].signal as AbortSignal
    expect(secondSignal.aborted).toBe(false)

    // 旧请求这时才回来，即使它的结果和新的去向相同也不能写回来。
    resolveFirst(trace(result([rule(0, 'domain(api.example.com) -> proxy', true), rule(-1, 'fallback: direct')])))
    await flush()
    expect(state.value.value).toBe('…')
    expect(state.rule.value).toBe('')

    resolveSecond(trace(result([rule(2, 'domain(api.example.com) -> proxy', true), rule(-1, 'fallback: direct')])))
    await flush()
    expect(state.value.value).toBe('第 3 条')
    expect(state.detail.value).toBe('域名 api.example.com')
  })

  it('300ms 内换一条连接，旧计时器取消，只为新的请求一次', async () => {
    postJSON.mockResolvedValue(trace())
    const { entry } = setup()
    await vi.advanceTimersByTimeAsync(200)
    expect(postJSON).not.toHaveBeenCalled()

    entry.value = makeEntry({ id: 'c2', host: 'api.example.com', address: '192.0.2.9:443' })
    await nextTick()
    await vi.advanceTimersByTimeAsync(200)
    expect(postJSON).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(postJSON).toHaveBeenCalledTimes(1)
    expect((postJSON.mock.calls[0]?.[1] as TraceRequest).domain).toBe('api.example.com')
  })

  it('关闭详情时取消计时器，在途请求被中止且旧响应不写回', async () => {
    let resolve!: (value: TraceResponse) => void
    postJSON.mockImplementationOnce(() => new Promise<TraceResponse>((done) => { resolve = done }))
    const { rule: state, stop } = setup()
    await vi.advanceTimersByTimeAsync(300)
    const signal = postJSON.mock.calls[0]?.[2].signal as AbortSignal
    expect(signal.aborted).toBe(false)

    stop()
    expect(signal.aborted).toBe(true)
    resolve(mediaResponse)
    await flush()
    expect(state.value.value).toBe('…')
    expect(state.rule.value).toBe('')
    expect(state.link.value).toBe('')
  })

  it('api 关掉时整格隐藏并取消在途请求', async () => {
    let resolve!: (value: TraceResponse) => void
    postJSON.mockImplementationOnce(() => new Promise<TraceResponse>((done) => { resolve = done }))
    const { enabled, rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    const signal = postJSON.mock.calls[0]?.[2].signal as AbortSignal

    enabled.value = false
    await nextTick()
    expect(signal.aborted).toBe(true)
    expect(state.visible.value).toBe(false)
    resolve(mediaResponse)
    await flush()
    expect(state.visible.value).toBe(false)
    expect(state.value.value).toBe('—')
  })

  it('关闭详情时还没发出的请求不再发出', async () => {
    const { rule: state, stop } = setup()
    await vi.advanceTimersByTimeAsync(100)
    stop()
    await vi.advanceTimersByTimeAsync(1000)
    expect(postJSON).not.toHaveBeenCalled()
  })

  it('dae_api_unsupported 时整格隐藏', async () => {
    postJSON.mockRejectedValueOnce(new APIError(502, { error: { code: 'dae_api_unsupported', message: '当前 dae 不支持这个功能，请升级' } }))
    const { rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(state.visible.value).toBe(false)
    expect(state.rule.value).toBe('')
    expect(state.link.value).toBe('')
  })

  it('请求失败写「—」，小字用接口返回的说明', async () => {
    postJSON.mockRejectedValueOnce(new APIError(429, { error: { code: 'rate_limited', message: '测试太频繁，请稍后再试' } }))
    const { rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(state.visible.value).toBe(true)
    expect(state.value.value).toBe('—')
    expect(state.detail.value).toBe('测试太频繁，请稍后再试')
    expect(state.rule.value).toBe('')
    expect(state.link.value).toBe('')
  })

  it.each([
    ['results 为空', trace()],
    ['候选去向对不上', trace(result([rule(0, 'domain(a.example.com) -> proxy', true), rule(-1, 'fallback: direct')]))],
    ['同一个去向有多条候选', trace(result([rule(0, 'domain(a.example.com) -> media'), rule(-1, 'fallback: media', true)]))],
  ])('%s 时写「—」和「现在的规则得不出这个去向」', async (_name, response) => {
    postJSON.mockResolvedValueOnce(response)
    const { rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(state.visible.value).toBe(true)
    expect(state.value.value).toBe('—')
    expect(state.detail.value).toBe('现在的规则得不出这个去向')
    expect(state.rule.value).toBe('')
    expect(state.link.value).toBe('')
  })

  it('命中其余流量时显示「其余流量」和「前面的规则都不符合」，没有查看规则', async () => {
    postJSON.mockResolvedValueOnce(trace(result([rule(0, 'domain(a.example.com) -> media'), rule(-1, 'fallback: direct', true)])))
    const { rule: state } = setup({ group: 'direct' })
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(state.visible.value).toBe(true)
    expect(state.value.value).toBe('其余流量')
    expect(state.detail.value).toBe('前面的规则都不符合')
    expect(state.rule.value).toBe('')
    expect(state.link.value).toBe('')
  })

  it('多行的规则也能读成中文条件', async () => {
    const multiline = 'domain(\n  geosite:netflix\n) -> media'
    postJSON.mockResolvedValueOnce(trace(result([rule(1, multiline, true), rule(-1, 'fallback: direct')])))
    const { rule: state } = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(state.value.value).toBe('第 2 条')
    expect(state.detail.value).toBe('域名 geosite:netflix')
    expect(state.rule.value).toBe(multiline)
  })

  it('多个条件用中文写出来，表单读不懂的规则写原文', async () => {
    const conditions = 'domain(example.com) && dport(443) -> media'
    postJSON.mockResolvedValueOnce(trace(result([rule(0, conditions, true), rule(-1, 'fallback: direct')])))
    const first = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(first.rule.value.value).toBe('第 1 条')
    expect(first.rule.detail.value).toBe('域名 example.com 且 目标端口 443')
    first.stop()

    const raw = 'future(whatever) -> media'
    postJSON.mockResolvedValueOnce(trace(result([rule(0, raw, true), rule(-1, 'fallback: direct')])))
    const second = setup()
    await vi.advanceTimersByTimeAsync(300)
    await flush()
    expect(second.rule.value.value).toBe('第 1 条')
    expect(second.rule.detail.value).toBe(raw)
    expect(second.rule.link.value).toBe(`/rules?rule=${encodeURIComponent(raw)}`)
  })

  it.each([
    ['没有 API', false, {}],
    ['host 为空', true, { host: undefined }],
    ['address 为空', true, { address: undefined }],
  ])('%s 时不显示也不请求', async (_name, api, overrides) => {
    const { rule: state } = setup(overrides, api)
    expect(state.visible.value).toBe(false)
    await vi.advanceTimersByTimeAsync(1000)
    expect(postJSON).not.toHaveBeenCalled()
  })
})
