import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DNSAnswer, DNSQueryResponse, DNSQueryResult } from '../types/api'

const { postJSON } = vi.hoisted(() => ({ postJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, postJSON }
})

import { APIError, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import { parseTarget } from '../utils/trace'
import { useDNSResolve } from './useDNSResolve'

const PATH = '/api/v1/dae/dns/query'
const GOOGLE = 'udp://192.0.2.53:53'
const ALI = 'udp://192.0.2.54:53'
const NAMES = new Map([[GOOGLE, 'googledns'], [ALI, 'alidns']])

const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

const answer = (type: string, data: string): DNSAnswer => ({ type, ttl: 60, data })

const result = (overrides: Partial<DNSQueryResult> = {}): DNSQueryResult => ({
  type: 'A',
  status: 'NOERROR',
  upstream: GOOGLE,
  elapsedMs: 10,
  answers: [],
  ...overrides,
})

const query = (...results: DNSQueryResult[]): DNSQueryResponse => ({ results })

interface PendingCall {
  upstream: string
  resolve: (value: DNSQueryResponse) => void
  reject: (reason: unknown) => void
}

/** postJSON 先全部挂起，按调用顺序记下每个请求的 resolver。 */
function defer(): PendingCall[] {
  const calls: PendingCall[] = []
  postJSON.mockImplementation((_path: string, payload: { domain: string; upstream?: string }) =>
    new Promise<DNSQueryResponse>((resolve, reject) => {
      calls.push({ upstream: payload.upstream ?? '', resolve, reject })
    }))
  return calls
}

function callOf(calls: PendingCall[], upstream: string, occurrence = 0): PendingCall {
  const call = calls.filter((item) => item.upstream === upstream)[occurrence]
  if (!call) throw new Error(`没有第 ${occurrence + 1} 个 ${upstream || '规则'} 请求`)
  return call
}

/** 直接按 payload 返回：不指定上游用 rule，指定上游用 direct 里对应的响应。 */
function reply(rule: DNSQueryResponse, direct: Record<string, DNSQueryResponse> = {}): void {
  postJSON.mockImplementation((_path: string, payload: { domain: string; upstream?: string }) => {
    if (!payload.upstream) return Promise.resolve(rule)
    return Promise.resolve(direct[payload.upstream] ?? query())
  })
}

function use(map: ReadonlyMap<string, string> = NAMES) {
  return useDNSResolve(() => map)
}

const REJECTED: DNSQueryResult[] = [
  result({ type: 'A', status: 'REJECT', upstream: '', answers: [] }),
  result({ type: 'AAAA', status: 'REJECT', upstream: '', answers: [] }),
]

beforeEach(() => {
  postJSON.mockReset()
})

describe('useDNSResolve 输入', () => {
  it.each(['', '   ', '192.0.2.1', '2001:db8::1', 'http://', 'not a domain'])('%j 不是域名时不发请求', async (input) => {
    const test = use()
    test.domain.value = input
    await test.run()
    expect(test.invalid.value).toBe('请输入域名')
    expect(test.rows.value).toEqual([])
    expect(postJSON).not.toHaveBeenCalled()
  })

  it.each([
    ['  https://example.com:8443/path  ', 'example.com'],
    ['example.com:8443', 'example.com'],
  ])('%j 按 parseTarget 只取域名', async (input, domain) => {
    reply(query())
    const test = use()
    test.domain.value = input
    await test.run()
    expect(test.invalid.value).toBe('')
    expect(postJSON).toHaveBeenCalledWith(PATH, { domain, upstream: 'googledns' },
      expect.objectContaining({ timeoutMs: SLOW_POLL_TIMEOUT_MS }))
    expect(postJSON).toHaveBeenCalledWith(PATH, { domain, upstream: 'alidns' },
      expect.objectContaining({ timeoutMs: SLOW_POLL_TIMEOUT_MS }))
    expect(postJSON).toHaveBeenCalledWith(PATH, { domain },
      expect.objectContaining({ timeoutMs: SLOW_POLL_TIMEOUT_MS }))
  })

  it('中文域名按 parseTarget 转成 ASCII 再请求', async () => {
    reply(query())
    const test = use()
    test.domain.value = '  例子.测试  '
    await test.run()
    const domain = parseTarget('例子.测试')?.domain
    expect(domain).toBeTruthy()
    expect(postJSON).toHaveBeenCalledWith(PATH, { domain, upstream: 'googledns' },
      expect.objectContaining({ timeoutMs: SLOW_POLL_TIMEOUT_MS }))
  })

  it('改了输入就不再显示「请输入域名」', async () => {
    const test = use()
    test.domain.value = '192.0.2.1'
    await test.run()
    expect(test.invalid.value).toBe('请输入域名')
    test.domain.value = 'example.com'
    expect(test.invalid.value).toBe('')
  })

  it('没有已保存的上游时校验域名后不发请求', async () => {
    const test = use(new Map())
    test.domain.value = 'example.com'
    await test.run()
    expect(test.invalid.value).toBe('')
    expect(test.rows.value).toEqual([])
    expect(test.banner.value).toBe('')
    expect(postJSON).not.toHaveBeenCalled()

    test.domain.value = '192.0.2.1'
    await test.run()
    expect(test.invalid.value).toBe('请输入域名')
    expect(postJSON).not.toHaveBeenCalled()
  })
})

describe('useDNSResolve 请求', () => {
  it('上游名称去重并保持 Map 顺序，每个名称只请求一次', async () => {
    reply(query())
    const map = new Map([
      ['udp://192.0.2.51:53', 'googledns'],
      ['udp://192.0.2.52:53', 'googledns'],
      [ALI, 'alidns'],
    ])
    const test = use(map)
    test.domain.value = 'example.com'
    await test.run()
    expect(test.rows.value.map((row) => row.name)).toEqual(['googledns', 'alidns'])
    expect(postJSON.mock.calls.map(([, payload]) => payload.upstream)).toEqual(['googledns', 'alidns', undefined])
  })

  it('同时发每个上游和不指定上游的请求，行先是 pending', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending' },
      { name: 'alidns', state: 'pending' },
    ])
    expect(postJSON).toHaveBeenCalledTimes(3)
    expect(postJSON).toHaveBeenNthCalledWith(1, PATH, { domain: 'example.com', upstream: 'googledns' },
      { signal: expect.any(AbortSignal), timeoutMs: SLOW_POLL_TIMEOUT_MS })
    expect(postJSON).toHaveBeenNthCalledWith(2, PATH, { domain: 'example.com', upstream: 'alidns' },
      { signal: expect.any(AbortSignal), timeoutMs: SLOW_POLL_TIMEOUT_MS })
    expect(postJSON).toHaveBeenNthCalledWith(3, PATH, { domain: 'example.com' },
      { signal: expect.any(AbortSignal), timeoutMs: SLOW_POLL_TIMEOUT_MS })

    const google = query(result({ answers: [answer('A', '192.0.2.1')] }))
    const ali = query(result({ answers: [answer('A', '192.0.2.2')] }))
    callOf(calls, 'googledns').resolve(google)
    callOf(calls, 'alidns').resolve(ali)
    callOf(calls, '').resolve(query(result({ upstream: 'udp://192.0.2.99:53' })))
    await pending
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'done', response: google },
      { name: 'alidns', state: 'done', response: ali },
    ])
    expect(test.banner.value).toBe('')
  })

  it('先回来的上游先显示，其他行还在查询中', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    const ali = query(result({ answers: [answer('A', '192.0.2.2')] }))
    callOf(calls, 'alidns').resolve(ali)
    await flush()
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending' },
      { name: 'alidns', state: 'done', response: ali },
    ])
    const google = query(result({ answers: [answer('A', '192.0.2.1')] }))
    callOf(calls, 'googledns').resolve(google)
    await flush()
    expect(test.rows.value[0]).toEqual({ name: 'googledns', state: 'done', response: google })
    callOf(calls, '').resolve(query())
    await pending
  })

  it('再点一次测试先取消旧请求，旧响应不写回', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const first = test.run()
    const firstSignals = postJSON.mock.calls.map(([, , options]) => options.signal as AbortSignal)
    expect(firstSignals.every((signal) => !signal.aborted)).toBe(true)

    const second = test.run()
    expect(postJSON).toHaveBeenCalledTimes(6)
    expect(firstSignals.every((signal) => signal.aborted)).toBe(true)
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending' },
      { name: 'alidns', state: 'pending' },
    ])

    callOf(calls, 'googledns', 0).resolve(query(result({ answers: [answer('A', '192.0.2.1')] })))
    callOf(calls, 'alidns', 0).resolve(query(result({ answers: [answer('A', '192.0.2.1')] })))
    callOf(calls, '', 0).resolve(query(...REJECTED))
    await first
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending' },
      { name: 'alidns', state: 'pending' },
    ])
    expect(test.banner.value).toBe('')

    const google = query(result({ answers: [answer('A', '198.51.100.1')] }))
    const ali = query(result({ answers: [answer('A', '198.51.100.2')] }))
    callOf(calls, 'googledns', 1).resolve(google)
    callOf(calls, 'alidns', 1).resolve(ali)
    callOf(calls, '', 1).resolve(query(result({ upstream: 'udp://192.0.2.99:53' })))
    await second
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'done', response: google },
      { name: 'alidns', state: 'done', response: ali },
    ])
  })

  it('取消后旧响应不写回，domain 和 rows 保留', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    test.cancel()
    expect(postJSON.mock.calls.every(([, , options]) => (options.signal as AbortSignal).aborted)).toBe(true)
    callOf(calls, 'googledns').resolve(query(result({ answers: [answer('A', '192.0.2.1')] })))
    callOf(calls, 'alidns').resolve(query(result({ answers: [answer('A', '192.0.2.2')] })))
    callOf(calls, '').resolve(query(...REJECTED))
    await pending
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending' },
      { name: 'alidns', state: 'pending' },
    ])
    expect(test.banner.value).toBe('')
    expect(test.domain.value).toBe('example.com')
  })

  it('改成不合法输入再测试会取消旧请求并清掉旧结果', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    test.domain.value = '192.0.2.1'
    await test.run()
    expect(test.invalid.value).toBe('请输入域名')
    expect(test.rows.value).toEqual([])
    expect(postJSON.mock.calls.every(([, , options]) => (options.signal as AbortSignal).aborted)).toBe(true)
    callOf(calls, 'googledns').resolve(query())
    callOf(calls, 'alidns').resolve(query())
    callOf(calls, '').resolve(query(...REJECTED))
    await pending
    expect(test.rows.value).toEqual([])
    expect(test.banner.value).toBe('')
  })
})

describe('useDNSResolve 失败', () => {
  it('单个上游失败只把那一行置 error，其他行照常', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    callOf(calls, 'googledns').reject(new APIError(429, { error: { code: 'rate_limited', message: '测试太频繁，请稍后再试' } }))
    const ali = query(result({ answers: [answer('A', '192.0.2.2')] }))
    callOf(calls, 'alidns').resolve(ali)
    callOf(calls, '').resolve(query(result({ upstream: 'udp://192.0.2.99:53' })))
    await pending
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'error', error: '测试太频繁，请稍后再试' },
      { name: 'alidns', state: 'done', response: ali },
    ])
    expect(test.banner.value).toBe('')
  })

  it('请求失败没有说明时用兜底文案', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    callOf(calls, 'googledns').reject('boom')
    callOf(calls, 'alidns').resolve(query())
    callOf(calls, '').resolve(query())
    await pending
    expect(test.rows.value[0]).toEqual({ name: 'googledns', state: 'error', error: '解析测试失败' })
  })

  it('规则查询失败不影响各上游自己的结果', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    const google = query(result({ answers: [answer('A', '192.0.2.1')] }))
    const ali = query(result({ answers: [answer('A', '192.0.2.2')] }))
    callOf(calls, 'googledns').resolve(google)
    callOf(calls, 'alidns').resolve(ali)
    callOf(calls, '').reject(new Error('rule down'))
    await pending
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'done', response: google },
      { name: 'alidns', state: 'done', response: ali },
    ])
    expect(test.banner.value).toBe('')
  })
})

describe('useDNSResolve 关闭', () => {
  it('清掉结果但保留域名', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    callOf(calls, 'googledns').resolve(query())
    callOf(calls, 'alidns').resolve(query())
    callOf(calls, '').resolve(query())
    await pending
    test.clear()
    expect(test.domain.value).toBe('example.com')
    expect(test.rows.value).toEqual([])
    expect(test.banner.value).toBe('')
    expect(test.invalid.value).toBe('')
  })
})

describe('useDNSResolve 规则', () => {
  it('A、AAAA 都交给同一上游时标「按规则使用」，直连结果晚到会覆盖响应但保留标注', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    const rule = query(
      result({ type: 'A', upstream: GOOGLE, answers: [answer('A', '192.0.2.1')] }),
      result({ type: 'AAAA', upstream: GOOGLE, answers: [answer('AAAA', '2001:db8::1')] }),
    )
    callOf(calls, '').resolve(rule)
    await flush()
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending', rule: ['A', 'AAAA'] },
      { name: 'alidns', state: 'pending' },
    ])
    const direct = query(result({ type: 'A', answers: [answer('A', '192.0.2.9')] }))
    callOf(calls, 'googledns').resolve(direct)
    callOf(calls, 'alidns').resolve(query())
    await pending
    expect(test.rows.value[0]).toEqual({ name: 'googledns', state: 'done', response: direct, rule: ['A', 'AAAA'] })
  })

  it('规则只标上游，不把规则请求的结果填进还在查的行；A 和 AAAA 不同上游分别标', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    const rule = query(
      result({ type: 'A', upstream: GOOGLE, answers: [answer('A', '192.0.2.1')] }),
      result({ type: 'AAAA', upstream: ALI, answers: [answer('AAAA', '2001:db8::1')] }),
    )
    callOf(calls, '').resolve(rule)
    await flush()
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending', rule: ['A'] },
      { name: 'alidns', state: 'pending', rule: ['AAAA'] },
    ])
    expect(test.rows.value[0].response).toBeUndefined()
    callOf(calls, 'googledns').resolve(query(result({ type: 'A', answers: [answer('A', '192.0.2.9')] })))
    callOf(calls, 'alidns').resolve(query(result({ type: 'AAAA', answers: [answer('AAAA', '2001:db8::9')] })))
    await pending
    expect(test.rows.value[0].response?.results[0].answers[0].data).toBe('192.0.2.9')
    expect(test.rows.value[1].response?.results[0].answers[0].data).toBe('2001:db8::9')
  })

  it('A、AAAA 交给不同上游时分别标注，已到的直连结果不被覆盖', async () => {
    const calls = defer()
    const test = use()
    test.domain.value = 'example.com'
    const pending = test.run()
    const directAli = query(result({ answers: [answer('A', '198.51.100.2')] }))
    callOf(calls, 'alidns').resolve(directAli)
    await flush()
    const rule = query(
      result({ type: 'A', upstream: GOOGLE, answers: [answer('A', '192.0.2.1')] }),
      result({ type: 'AAAA', upstream: ALI, answers: [answer('AAAA', '2001:db8::1')] }),
    )
    callOf(calls, '').resolve(rule)
    await flush()
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'pending', rule: ['A'] },
      { name: 'alidns', state: 'done', response: directAli, rule: ['AAAA'] },
    ])
    const directGoogle = query(result({ answers: [answer('A', '192.0.2.9')] }))
    callOf(calls, 'googledns').resolve(directGoogle)
    await pending
    expect(test.rows.value[0]).toEqual({ name: 'googledns', state: 'done', response: directGoogle, rule: ['A'] })
  })

  it('A、AAAA 都被规则拒绝时提示域名查不到地址', async () => {
    reply(query(...REJECTED))
    const test = use()
    test.domain.value = 'example.com'
    await test.run()
    expect(test.banner.value).toBe('DNS 请求规则拒绝了这个域名，设备查不到地址。')
    expect(test.rows.value.every((row) => row.rule === undefined)).toBe(true)
  })

  it('只有 A 被规则拒绝时点名 A，AAAA 仍按规则交给上游', async () => {
    const googleDirect = query(result({ answers: [answer('A', '192.0.2.1')] }))
    const aliDirect = query(result({ type: 'AAAA', answers: [answer('AAAA', '2001:db8::2')] }))
    reply(query(
      result({ type: 'A', status: 'REJECT', upstream: '', answers: [] }),
      result({ type: 'AAAA', upstream: ALI, answers: [answer('AAAA', '2001:db8::1')] }),
    ), { googledns: googleDirect, alidns: aliDirect })
    const test = use()
    test.domain.value = 'example.com'
    await test.run()
    expect(test.banner.value).toBe('DNS 请求规则拒绝了 A 查询。')
    expect(test.rows.value).toEqual([
      { name: 'googledns', state: 'done', response: googleDirect },
      { name: 'alidns', state: 'done', response: aliDirect, rule: ['AAAA'] },
    ])
  })

  it('规则把域名交给原 DNS 服务器时提示测不了，优先于 REJECT', async () => {
    reply(query(
      result({ type: 'A', status: 'ASIS_UNAVAILABLE', upstream: 'asis', answers: [] }),
      result({ type: 'AAAA', status: 'REJECT', upstream: '', answers: [] }),
    ))
    const test = use()
    test.domain.value = 'example.com'
    await test.run()
    expect(test.banner.value).toBe('DNS 请求规则把这个域名交给设备原来的 DNS 服务器，这里测不了。')
  })

  it('重新测试时清掉上一次的提示', async () => {
    reply(query(...REJECTED))
    const test = use()
    test.domain.value = 'example.com'
    await test.run()
    expect(test.banner.value).not.toBe('')
    reply(query(result({ type: 'A', upstream: GOOGLE }), result({ type: 'AAAA', upstream: ALI })))
    await test.run()
    expect(test.banner.value).toBe('')
  })
})
