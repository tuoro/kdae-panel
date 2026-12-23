import { describe, expect, it } from 'vitest'
import type { DNSAnswer, DNSQueryResponse, DNSQueryResult } from '../types/api'
import { dnsResolveBanner, resolveRowView, type DNSResolveRow } from './dnsResolve'

const answer = (type: string, data: string): DNSAnswer => ({ type, ttl: 60, data })

const result = (overrides: Partial<DNSQueryResult> = {}): DNSQueryResult => ({
  type: 'A',
  status: 'NOERROR',
  upstream: 'udp://192.0.2.53:53',
  elapsedMs: 10,
  answers: [],
  ...overrides,
})

const row = (overrides: Partial<DNSResolveRow> = {}): DNSResolveRow => ({
  name: 'googledns',
  state: 'done',
  response: { results: [] },
  ...overrides,
})

const responseOf = (...results: DNSQueryResult[]): DNSQueryResponse => ({ results })

describe('resolveRowView', () => {
  it('pending 两个类型都写查询中，没有耗时和规则', () => {
    expect(resolveRowView({ name: 'googledns', state: 'pending' })).toEqual({
      a: { text: '查询中…', tone: '' },
      aaaa: { text: '查询中…', tone: '' },
      elapsed: '',
      rule: '',
    })
  })

  it('error 只在 a 写一行错误说明', () => {
    expect(resolveRowView({ name: 'googledns', state: 'error', error: '测试太频繁，请稍后再试', rule: ['A', 'AAAA'] })).toEqual({
      a: { text: '测试太频繁，请稍后再试', tone: 'bad' },
      aaaa: { text: '', tone: '' },
      elapsed: '',
      rule: '',
    })
  })

  it('error 没有说明时用兜底文案', () => {
    expect(resolveRowView({ name: 'googledns', state: 'error' }).a).toEqual({ text: '解析测试失败', tone: 'bad' })
  })

  it('A 和 AAAA 各列自己类型的地址，用顿号连接', () => {
    const view = resolveRowView(row({
      response: responseOf(
        result({ type: 'A', answers: [answer('A', '192.0.2.1')] }),
        result({ type: 'AAAA', answers: [answer('AAAA', '2001:db8::1'), answer('AAAA', '2001:db8::2')] }),
      ),
    }))
    expect(view.a).toEqual({ text: '192.0.2.1', tone: '' })
    expect(view.aaaa).toEqual({ text: '2001:db8::1、2001:db8::2', tone: '' })
  })

  it('正好 4 个地址全部列出，超过 4 个只列前 4 个并写总数', () => {
    const addresses = ['192.0.2.1', '192.0.2.2', '192.0.2.3', '192.0.2.4', '192.0.2.5']
    const view = resolveRowView(row({
      response: responseOf(
        result({ type: 'A', answers: addresses.slice(0, 4).map((data) => answer('A', data)) }),
        result({ type: 'AAAA', answers: addresses.map((data) => answer('AAAA', data)) }),
      ),
    }))
    expect(view.a).toEqual({ text: '192.0.2.1、192.0.2.2、192.0.2.3、192.0.2.4', tone: '' })
    expect(view.aaaa).toEqual({ text: '192.0.2.1、192.0.2.2、192.0.2.3、192.0.2.4 等 5 个', tone: '' })
  })

  it('只列同类型应答，CNAME 不算地址；没有同类型地址时交给 dnsResult', () => {
    const view = resolveRowView(row({
      response: responseOf(
        result({ type: 'A', answers: [answer('CNAME', 'alias.example.com'), answer('A', '192.0.2.1')] }),
        result({ type: 'AAAA', answers: [answer('CNAME', 'alias.example.com')] }),
      ),
    }))
    expect(view.a).toEqual({ text: '192.0.2.1', tone: '' })
    expect(view.aaaa).toEqual({ text: 'alias.example.com', tone: '' })
  })

  it.each([
    [{ status: 'NXDOMAIN' }, '域名不存在', 'dim'],
    [{ status: 'TIMEOUT' }, '上游没有回应', 'bad'],
    [{ status: 'ERROR' }, '查询失败', 'bad'],
    [{ status: 'SERVFAIL' }, '上游解析失败', 'bad'],
    [{ status: 'REFUSED', upstream: '' }, '查询太多，dae 没有处理', 'bad'],
    [{ status: 'NOERROR', upstream: '' }, '已拒绝', 'dim'],
    [{ status: 'NOERROR', upstream: 'udp://192.0.2.53:53' }, '没有记录', 'dim'],
  ] as [Partial<DNSQueryResult>, string, string][])('没有地址时用 dnsResult 的文案 %j', (overrides, text, tone) => {
    const view = resolveRowView(row({
      response: responseOf(result({ type: 'A', answers: [], ...overrides })),
    }))
    expect(view.a).toEqual({ text, tone })
  })

  it('响应里没有这个类型的结果时写没有记录', () => {
    const view = resolveRowView(row({
      response: responseOf(result({ type: 'A', answers: [answer('A', '192.0.2.1')] })),
    }))
    expect(view.a.text).toBe('192.0.2.1')
    expect(view.aaaa).toEqual({ text: '没有记录', tone: 'dim' })
  })

  it('耗时取 A、AAAA 里最大的并四舍五入', () => {
    const view = resolveRowView(row({
      response: responseOf(
        result({ type: 'A', elapsedMs: 12.5 }),
        result({ type: 'AAAA', elapsedMs: 7.2 }),
      ),
    }))
    expect(view.elapsed).toBe('13 ms')
  })

  it('耗时是 0 时写 0 ms', () => {
    const view = resolveRowView(row({
      response: responseOf(
        result({ type: 'A', elapsedMs: 0 }),
        result({ type: 'AAAA', elapsedMs: 0.2 }),
      ),
    }))
    expect(view.elapsed).toBe('0 ms')
  })

  it.each([
    [['A', 'AAAA'], '按规则使用'],
    [['A'], 'A 按规则使用'],
    [['AAAA'], 'AAAA 按规则使用'],
    [[], ''],
    [undefined, ''],
  ] as [('A' | 'AAAA')[] | undefined, string][])('rule %j 写 %s', (rule, text) => {
    expect(resolveRowView(row({ rule })).rule).toBe(text)
  })
})

describe('dnsResolveBanner', () => {
  it('ASIS_UNAVAILABLE 优先，提示原 DNS 服务器测不了', () => {
    expect(dnsResolveBanner([
      result({ type: 'A', status: 'ASIS_UNAVAILABLE', upstream: 'asis' }),
      result({ type: 'AAAA', status: 'REJECT', upstream: '' }),
    ])).toBe('DNS 请求规则把这个域名交给设备原来的 DNS 服务器，这里测不了。')
  })

  it('所有结果都 REJECT 时写域名查不到地址', () => {
    expect(dnsResolveBanner([
      result({ type: 'A', status: 'REJECT', upstream: '' }),
      result({ type: 'AAAA', status: 'REJECT', upstream: '' }),
    ])).toBe('DNS 请求规则拒绝了这个域名，设备查不到地址。')
  })

  it('只有 A 被拒绝时点名 A', () => {
    expect(dnsResolveBanner([
      result({ type: 'A', status: 'REJECT', upstream: '' }),
      result({ type: 'AAAA', status: 'NOERROR', upstream: 'udp://192.0.2.54:53' }),
    ])).toBe('DNS 请求规则拒绝了 A 查询。')
  })

  it('只有 AAAA 被拒绝时点名 AAAA', () => {
    expect(dnsResolveBanner([
      result({ type: 'A', status: 'NOERROR', upstream: 'udp://192.0.2.53:53' }),
      result({ type: 'AAAA', status: 'REJECT', upstream: '' }),
    ])).toBe('DNS 请求规则拒绝了 AAAA 查询。')
  })

  it('只有一个 REJECT 结果也算全部被拒绝', () => {
    expect(dnsResolveBanner([result({ type: 'A', status: 'REJECT', upstream: '' })]))
      .toBe('DNS 请求规则拒绝了这个域名，设备查不到地址。')
  })

  it('没有 REJECT 或结果为空时不提示', () => {
    expect(dnsResolveBanner([result({ type: 'A', status: 'NOERROR' })])).toBe('')
    expect(dnsResolveBanner([])).toBe('')
  })
})

describe('resolveRowView 规则与耗时补充', () => {
  it('还在查的行也显示规则标注', () => {
    expect(resolveRowView({ name: 'googledns', state: 'pending', rule: ['A'] }).rule).toBe('A 按规则使用')
    expect(resolveRowView({ name: 'googledns', state: 'pending', rule: ['A', 'AAAA'] }).rule).toBe('按规则使用')
  })

  it('超过一秒的耗时写秒', () => {
    const response = {
      results: [
        { type: 'A', status: 'NOERROR', upstream: '', elapsedMs: 5000, answers: [] },
        { type: 'AAAA', status: 'NOERROR', upstream: '', elapsedMs: 1000, answers: [] },
      ],
    }
    expect(resolveRowView({ name: 'googledns', state: 'done', response }).elapsed).toBe('5.0 秒')
  })
})
