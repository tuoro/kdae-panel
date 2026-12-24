import { describe, expect, it } from 'vitest'
import type { DaeGroupsResponse, TraceResponse, TraceResult, TraceRule } from '../types/api'
import { routingRules } from './routing'
import { clientInputVisible, findRuleIndex, ruleTestHighlight, ruleTestView, type RuleDraftRow, type RuleTestView } from './ruleTest'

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
const asConclusion = (view: RuleTestView) => {
  expect(view.kind).toBe('conclusion')
  if (view.kind !== 'conclusion') throw new Error('不是 conclusion')
  return view
}
const asOutcomes = (view: RuleTestView) => {
  expect(view.kind).toBe('outcomes')
  if (view.kind !== 'outcomes') throw new Error('不是 outcomes')
  return view
}

describe('ruleTestView', () => {
  it('一种去向：内置、分组节点和随机分组', () => {
    const mediaRules = [rule(4, 'domain(geosite:netflix) -> media', true), rule(-1, 'fallback: direct')]
    const media = asConclusion(ruleTestView(trace([
      result('192.0.2.1', 'media', mediaRules),
      result('192.0.2.2', 'media', mediaRules),
    ], [lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2'])]), groups(), set, target, upstreams))
    expect(media.go).toEqual({ label: 'media', node: '日本 01 · 62 ms' })
    expect(media.hit).toMatchObject({ label: '第 5 条', detail: '域名 geosite:netflix' })
    expect(media.parse).toEqual({ text: '192.0.2.1 等 2 个地址', detail: '来自上游 googledns' })

    const direct = asConclusion(ruleTestView(conclusion('direct', [rule(0, 'dip(geoip:cn) -> direct', true)]), groups(), set, target, upstreams))
    expect(direct.go).toEqual({ label: '直连' })
    expect(asConclusion(ruleTestView(conclusion('proxy', [rule(0, 'domain(example.com) -> proxy', true)]), groups(), set, target, upstreams)).go).toEqual({ label: 'proxy' })
  })

  it('只有一个 candidate 就是有结论，不管 missing 里还有什么', () => {
    const view = asConclusion(ruleTestView(trace([
      result('192.0.2.1', 'media', [rule(4, 'domain(example.com) -> media', true)], ['src_ip', 'src_mac']),
    ]), groups(), set, target, upstreams))
    expect(view.go.label).toBe('media')
  })

  it('命中其余流量时写「其余流量」和「前面的规则都不符合」', () => {
    const view = asConclusion(ruleTestView(conclusion('direct', [rule(-1, 'fallback: direct', true)], []), groups(), set, { address: '192.0.2.1', port: 443 }, upstreams))
    expect(view.hit).toMatchObject({ label: '其余流量', detail: '前面的规则都不符合' })
    expect(view.parse).toBeNull()
  })

  it('表单读不懂的规则写原文', () => {
    const view = asConclusion(ruleTestView(conclusion('media', [rule(0, 'not a parsable rule -> media', true)]), groups(), set, target, upstreams))
    expect(view.hit.detail).toBe('not a parsable rule -> media')
  })

  it('不同地址的去向不同：地址合并、去向和命中说明', () => {
    const view = asOutcomes(ruleTestView(trace([
      result('192.0.2.1', 'direct', [rule(7, 'dip(geoip:cn) -> direct', true)]),
      result('192.0.2.2', 'direct', [rule(7, 'dip(geoip:cn) -> direct', true)]),
      result('2001:db8::1', 'proxy', [rule(-1, 'fallback: proxy', true)]),
    ], [lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2']), lookup('AAAA', 'NOERROR', 'udp://192.0.2.53:53', ['2001:db8::1'])]), groups(), set, target, upstreams))
    expect(view.title).toBe('不同地址的去向不同')
    expect(view.rows).toEqual([
      { left: '192.0.2.1 等 2 个', outbound: '直连', detail: '第 8 条 目标地址 geoip:cn' },
      { left: '2001:db8::1', outbound: 'proxy', detail: '其余流量，前面的规则都不符合' },
    ])
    expect(view.parse?.text).toBe('192.0.2.1 等 3 个地址')
  })

  it('缺 src_ip：客户端输入框和具体规则号', () => {
    const view = asOutcomes(ruleTestView(trace([
      result('192.0.2.1', '', [rule(2, 'sip(192.0.2.0/24) -> media'), rule(-1, 'fallback: direct')], ['src_ip']),
    ]), groups(), set, target, upstreams))
    expect(view.showClient).toBe(true)
    expect(view.clientRule).toBe(3)
    expect(view.rows).toEqual([])
    expect(view.parse).toBeNull()
  })

  it('缺 src_mac：取决于来源设备，列出符合和都不符合', () => {
    const view = asOutcomes(ruleTestView(trace([
      result('192.0.2.1', '', [rule(5, "mac('02:42:ac:11:00:02') -> ai"), rule(-1, 'fallback: direct')], ['src_mac']),
    ]), groups(), set, target, upstreams))
    expect(view.title).toBe('取决于来源设备')
    expect(view.showClient).toBe(false)
    expect(view.rows).toEqual([
      { left: '符合第 6 条时', outbound: 'ai', detail: '来源设备 02:42:ac:11:00:02' },
      { left: '都不符合时', outbound: '直连', detail: '前面的规则都不符合' },
    ])
  })

  it('取决于来源设备的最后一条命中规则也写都不符合时', () => {
    const view = asOutcomes(ruleTestView(trace([
      result('192.0.2.1', '', [rule(5, "mac('02:42:ac:11:00:02') -> ai"), rule(6, 'domain(example.com) -> proxy', true)], ['src_mac']),
    ]), groups(), set, target, upstreams))
    expect(view.rows).toEqual([
      { left: '符合第 6 条时', outbound: 'ai', detail: '来源设备 02:42:ac:11:00:02' },
      { left: '都不符合时', outbound: 'proxy', detail: '第 7 条 域名 example.com' },
    ])
  })

  it('两种都有：多地址列表左边带地址，缺 src_mac 仍列出来源设备', () => {
    const view = asOutcomes(ruleTestView(trace([
      result('192.0.2.1', '', [rule(5, "mac('02:42:ac:11:00:02') -> ai"), rule(-1, 'fallback: direct')], ['src_mac']),
      result('2001:db8::1', '', [rule(4, 'dip(geoip:cn) -> proxy'), rule(-1, 'fallback: proxy')], ['src_mac']),
    ]), groups(), set, target, upstreams))
    expect(view.title).toBe('不同地址的去向不同')
    expect(view.rows[0].left).toBe('192.0.2.1 · 符合第 6 条时')
    expect(view.rows[1].left).toBe('192.0.2.1 · 都不符合时')
    expect(view.rows[2].left).toBe('2001:db8::1 · 符合第 5 条时')
  })

  it('填过客户端 IP 后即使有结论输入框也保留', () => {
    const view = asConclusion(ruleTestView(conclusion('media', [rule(4, 'domain(example.com) -> media', true)]), groups(), set, target, upstreams))
    expect(clientInputVisible(view, '192.0.2.10')).toBe(true)
    expect(clientInputVisible(view, '')).toBe(false)
    expect(clientInputVisible(null, '192.0.2.10')).toBe(true)
    expect(clientInputVisible(null, '')).toBe(false)
  })

  it.each([
    [lookup('A', 'REJECT', ''), 'DNS 请求规则拒绝了这个域名，不会有连接。', 'plain'],
    [lookup('A', 'NXDOMAIN', ''), '域名不存在，不会有连接。', 'plain'],
    [lookup('A', 'NOERROR', 'udp://192.0.2.53:53'), '这个域名没有 A 或 AAAA 记录，不会有连接。', 'plain'],
    [lookup('A', 'TIMEOUT', 'udp://192.0.2.53:53'), '解析失败：上游 googledns 没有回应。没有地址，无法得出去向。', 'error'],
  ])('没有地址：%s', (item, text, tone) => {
    const view = ruleTestView(trace([], [item]), groups(), set, target, upstreams)
    expect(view).toEqual({ kind: 'dns', tone, text })
  })

  it('A 查到、AAAA 失败和地址太多', () => {
    const view = asConclusion(ruleTestView(trace([
      result('192.0.2.1', 'media', [rule(0, 'domain(example.com) -> media', true)]),
    ], [
      lookup('A', 'NOERROR', 'udp://192.0.2.53:53', ['192.0.2.1', '192.0.2.2']),
      lookup('AAAA', 'TIMEOUT', 'udp://192.0.2.53:53'),
    ]), groups(), set, target, upstreams))
    expect(view.parse?.detail).toBe('来自上游 googledns，AAAA 查询：上游没有回应。只测了 192.0.2.1')
  })

  it('直接输入 IP 时没有解析行', () => {
    const view = asConclusion(ruleTestView(conclusion('direct', [rule(0, 'dip(geoip:cn) -> direct', true)]), groups(), set, { address: '192.0.2.1', port: 443 }, upstreams))
    expect(view.parse).toBeNull()
  })
})

describe('ruleTestHighlight', () => {
  const row = (index: number, raw: string): RuleDraftRow => ({ index, raw })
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
    expect(findRuleIndex(rows, 'domain(missing.example.com) -> direct')).toBeNull()
  })

  // 左边是配置原文，右边是官方 dae v2.1.3 返回的文字。
  it.each([
    ["domain(a.com, suffix: b.com, keyword:'ads',full: c.com) -> block", 'domain(a.com, suffix: b.com, keyword: ads, full: c.com) -> block'],
    ["dip(224.0.0.0/3, 'ff00::/8')->direct", 'dip(224.0.0.0/3, ff00::/8) -> direct'],
    ['!dip(geoip:private) && dport(80,8000-9000) -> direct', '!dip(geoip: private) && dport(80, 8000-9000) -> direct'],
    ["sip(192.0.2.0/24)   &&   mac('02:42:ac:11:00:02') -> must_direct", 'sip(192.0.2.0/24) && mac(02:42:ac:11:00:02) -> direct(must)'],
    ['pname("systemd-resolved") -> direct(must, mark: 0x800)', 'pname(systemd-resolved) -> direct(must, mark: 0x800)'],
  ])('官方 dae 改写过的 %s 也认得出', (raw, text) => {
    expect(findRuleIndex([{ index: 3, raw }], text)).toBe(3)
    const view = ruleTestView(conclusion('direct', [rule(3, text, true)]), groups(), set, target, upstreams)
    expect(ruleTestHighlight(view, [{ index: 3, raw }], { name: 'direct', must: false, mark: '' }, false)).toEqual({ index: 3, stale: false })
  })

  it('must_rules 和 rules(must) 不是一回事', () => {
    const rows = [{ index: 0, raw: 'ipversion(6) -> must_rules' }]
    expect(findRuleIndex(rows, 'ipversion(6) -> must_rules')).toBe(0)
    expect(findRuleIndex(rows, 'ipversion(6) -> rules(must)')).toBeNull()
  })
})
