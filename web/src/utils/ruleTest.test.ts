import { describe, expect, it } from 'vitest'
import type { DaeGroupsResponse, TraceResponse, TraceResult, TraceRule } from '../types/api'
import { routingRules } from './routing'
import { findRuleIndex, ruleTestHighlight, ruleTestView, type RuleDraftRow } from './ruleTest'

const set = routingRules(['media', 'ai', 'proxy'])
const rule = (index: number, text: string, matched = false): TraceRule => ({ index, text, matched })
const result = (address: string, outbound: string, rules: TraceRule[], missing: string[] = []): TraceResult => ({ address, outbound, missing, rules })
const trace = (results: TraceResult[], lookups: TraceResponse['lookups'] = []): TraceResponse => ({ results, lookups })
const lookup = (type: string, status: string, upstream: string, addresses: string[] = []) => ({ type, status, upstream, addresses })
const upstreams = new Map([['udp://192.0.2.53:53', 'googledns']])
const target = { domain: 'example.com', port: 443 }

const groups = (): DaeGroupsResponse => ({
  groups: [
    { id: 'g_media', name: 'media', policy: 'select(0)', kind: 'select', tcp: 'n1', udp: 'n1', pinned: false, members: ['n1'] },
    { id: 'g_random', name: 'proxy', policy: 'random', kind: 'pin', tcp: 'n1', udp: 'n1', pinned: false, members: ['n1'] },
  ],
  nodes: [{ id: 'n1', name: '日本 01', protocol: 'ss', subscription: '', tcp: { state: 'healthy', latencyMs: 62, at: 1 }, udp: null }],
  subscriptions: [],
})

const conclusion = (outbound: string, rules: TraceRule[], lookups = [lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2'])]) => trace([
  result('192.0.2.1', outbound, rules),
], lookups)

describe('ruleTestView', () => {
  it('一种去向：内置、分组节点和随机分组', () => {
    const mediaRules = [rule(4, 'domain(geosite:netflix) -> media', true), rule(-1, 'fallback: direct')]
    const media = ruleTestView(trace([
      result('192.0.2.1', 'media', mediaRules),
      result('192.0.2.2', 'media', mediaRules),
    ], [lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2'])]), groups(), set, target, upstreams)
    expect(media.kind).toBe('conclusion')
    expect(media.go).toEqual({ label: 'media', node: '日本 01 · 62 ms' })
    expect(media.hit).toMatchObject({ label: '第 5 条', detail: '域名 geosite:netflix' })
    expect(media.parse).toEqual({ text: '192.0.2.1 等 2 个地址', detail: '来自上游 googledns' })
    expect(media.showHint).toBe(true)

    const direct = ruleTestView(conclusion('direct', [rule(0, 'dip(geoip:cn) -> direct', true)]), groups(), set, target, upstreams)
    expect(direct.go).toEqual({ label: '直连' })
    expect(ruleTestView(conclusion('proxy', [rule(0, 'domain(example.com) -> proxy', true)]), groups(), set, target, upstreams).go).toEqual({ label: 'proxy' })
  })

  it('只有一个 candidate 就是有结论，不管 missing 里还有什么', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', 'media', [rule(4, 'domain(example.com) -> media', true)], ['src_ip', 'src_mac']),
    ]), groups(), set, target, upstreams)
    expect(view.kind).toBe('conclusion')
    expect(view.showClient).toBe(false)
    expect(view.rows).toEqual([])
  })

  it('命中其余流量时写「其余流量」和「前面的规则都不符合」', () => {
    const view = ruleTestView(conclusion('direct', [rule(-1, 'fallback: direct', true)], []), groups(), set, { address: '192.0.2.1', port: 443 }, upstreams)
    expect(view.hit).toMatchObject({ label: '其余流量', detail: '前面的规则都不符合' })
    expect(view.parse).toBeNull()
  })

  it('表单读不懂的规则写原文', () => {
    const view = ruleTestView(conclusion('media', [rule(0, 'not a parsable rule -> media', true)]), groups(), set, target, upstreams)
    expect(view.hit?.detail).toBe('not a parsable rule -> media')
  })

  it('不同地址的去向不同：地址合并、去向和命中说明', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', 'direct', [rule(7, 'dip(geoip:cn) -> direct', true)]),
      result('192.0.2.2', 'direct', [rule(7, 'dip(geoip:cn) -> direct', true)]),
      result('2001:db8::1', 'proxy', [rule(-1, 'fallback: proxy', true)]),
    ], [lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2']), lookup('AAAA', 'NOERROR', 'udp://192.0.2.53:53', ['2001:db8::1'])]), groups(), set, target, upstreams)
    expect(view.kind).toBe('outcomes')
    expect(view.title).toBe('不同地址的去向不同')
    expect(view.rows).toEqual([
      { left: '192.0.2.1 等 2 个', outbound: '直连', detail: '第 8 条 目标地址 geoip:cn' },
      { left: '2001:db8::1', outbound: 'proxy', detail: '其余流量，前面的规则都不符合' },
    ])
    expect(view.parse?.text).toBe('192.0.2.1 等 3 个地址')
  })

  it('缺 src_ip：客户端输入框和具体规则号', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', '', [rule(2, 'sip(192.0.2.0/24) -> media'), rule(-1, 'fallback: direct')], ['src_ip']),
    ]), groups(), set, target, upstreams)
    expect(view.kind).toBe('outcomes')
    expect(view.showClient).toBe(true)
    expect(view.clientRule).toBe(3)
    expect(view.rows).toEqual([])
    expect(view.parse).toBeNull()
    expect(view.showHint).toBe(false)
  })

  it('缺 src_mac：取决于来源设备，列出符合和都不符合', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', '', [rule(5, "mac('02:42:ac:11:00:02') -> ai"), rule(-1, 'fallback: direct')], ['src_mac']),
    ]), groups(), set, target, upstreams)
    expect(view.title).toBe('取决于来源设备')
    expect(view.showClient).toBe(false)
    expect(view.rows).toEqual([
      { left: '符合第 6 条时', outbound: 'ai', detail: '来源设备 02:42:ac:11:00:02' },
      { left: '都不符合时', outbound: '直连', detail: '前面的规则都不符合' },
    ])
  })

  it('两种都有：多地址列表左边带地址，缺 src_mac 仍列出来源设备', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', '', [rule(5, "mac('02:42:ac:11:00:02') -> ai"), rule(-1, 'fallback: direct')], ['src_mac']),
      result('2001:db8::1', '', [rule(4, 'dip(geoip:cn) -> proxy'), rule(-1, 'fallback: proxy')], ['src_mac']),
    ]), groups(), set, target, upstreams)
    expect(view.title).toBe('不同地址的去向不同')
    expect(view.rows[0].left).toBe('192.0.2.1 · 符合第 6 条时')
    expect(view.rows[1].left).toBe('192.0.2.1 · 都不符合时')
    expect(view.rows[2].left).toBe('2001:db8::1 · 符合第 5 条时')
  })

  it.each([
    [lookup('A', 'REJECT', ''), 'DNS 请求规则拒绝了这个域名，不会有连接。', 'plain'],
    [lookup('A', 'NXDOMAIN', ''), '域名不存在，不会有连接。', 'plain'],
    [lookup('A', 'NOERROR', 'udp://192.0.2.53:53'), '这个域名没有 A 或 AAAA 记录，不会有连接。', 'plain'],
    [lookup('A', 'TIMEOUT', 'udp://192.0.2.53:53'), '解析失败：上游 googledns 没有回应。没有地址，无法得出去向。', 'error'],
  ])('没有地址：%s', (item, text, tone) => {
    const view = ruleTestView(trace([], [item]), groups(), set, target, upstreams)
    expect(view.kind).toBe('dns')
    expect(view.dnsText).toBe(text)
    expect(view.dnsTone).toBe(tone)
  })

  it('A 查到、AAAA 失败和地址太多', () => {
    const view = ruleTestView(trace([
      result('192.0.2.1', 'media', [rule(0, 'domain(example.com) -> media', true)]),
    ], [
      lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2']),
      lookup('AAAA', 'TIMEOUT', 'udp://192.0.2.53:53'),
    ]), groups(), set, target, upstreams)
    expect(view.parse?.detail).toBe('来自上游 googledns，AAAA 查询：上游没有回应。地址太多，只测了 192.0.2.1')
  })

  it('直接输入 IP 时没有解析行', () => {
    const view = ruleTestView(conclusion('direct', [rule(0, 'dip(geoip:cn) -> direct', true)]), groups(), set, { address: '192.0.2.1', port: 443 }, upstreams)
    expect(view.parse).toBeNull()
  })
})

describe('ruleTestHighlight', () => {
  const row = (index: number, raw: string): RuleDraftRow => ({ index, raw, conditions: [] })
  const view = ruleTestView(conclusion('media', [rule(4, 'domain(example.com) -> media', true)]), groups(), set, target, upstreams)

  it('原文一致时高亮；有未保存修改时加提示', () => {
    expect(ruleTestHighlight(view, [row(4, 'domain(example.com) -> media')], { name: 'direct', must: false, mark: '' }, false)).toEqual({ index: 4, stale: false })
    expect(ruleTestHighlight(view, [row(4, 'domain(example.com) -> media')], { name: 'direct', must: false, mark: '' }, true)).toEqual({ index: 4, stale: true })
  })

  it('原文对不上时不高亮并加提示', () => {
    expect(ruleTestHighlight(view, [row(4, 'domain(other.example) -> media')], { name: 'direct', must: false, mark: '' }, false)).toEqual({ index: null, stale: true })
  })

  it('只有一种去向才高亮', () => {
    const multiple = ruleTestView(trace([
      result('192.0.2.1', 'direct', [rule(0, 'dip(geoip:cn) -> direct', true)]),
      result('2001:db8::1', 'proxy', [rule(-1, 'fallback: proxy', true)]),
    ]), groups(), set, target, upstreams)
    expect(ruleTestHighlight(multiple, [row(0, 'dip(geoip:cn) -> direct')], { name: 'direct', must: false, mark: '' }, false).index).toBeNull()
  })
})

describe('findRuleIndex', () => {
  it('?rule= 找不到时返回 null', () => {
    const rows = [{ index: 0, raw: 'domain(example.com) -> direct' }, { index: 2, raw: 'fallback: direct' }]
    expect(findRuleIndex(rows, 'fallback: direct')).toBe(2)
    expect(findRuleIndex(rows, 'domain(missing.example) -> direct')).toBeNull()
  })
})
