import { describe, expect, it } from 'vitest'
import type { TraceResult, TraceRule } from '../types/api'
import { parseTarget, traceOutcomes } from './trace'

const rule = (index: number, text: string, matched = false): TraceRule => ({ index, text, matched })
const result = (address: string, outbound: string, rules: TraceRule[], missing: string[] = []): TraceResult => ({ address, outbound, missing, rules })

describe('parseTarget', () => {
  it.each([
    ['example.com', { domain: 'example.com', port: 443 }],
    ['https://example.com:8443/a?b', { domain: 'example.com', port: 8443 }],
    ['http://example.com', { domain: 'example.com', port: 80 }],
    ['https://example.com', { domain: 'example.com', port: 443 }],
    ['http://example.com:8080/x', { domain: 'example.com', port: 8080 }],
    ['192.0.2.1', { address: '192.0.2.1', port: 443 }],
    ['192.0.2.1:53', { address: '192.0.2.1', port: 53 }],
    ['2001:db8::1', { address: '2001:db8::1', port: 443 }],
    ['[2001:db8::1]:443', { address: '2001:db8::1', port: 443 }],
    ['[2001:db8::1]', { address: '2001:db8::1', port: 443 }],
    ['  example.com  ', { domain: 'example.com', port: 443 }],
    ['http://192.0.2.1/x', { address: '192.0.2.1', port: 80 }],
    ['https://[2001:db8::1]:8443/x', { address: '2001:db8::1', port: 8443 }],
  ])('%s', (text, expected) => {
    expect(parseTarget(text)).toEqual(expected)
  })

  it('中文域名会变成 punycode', () => {
    const target = parseTarget('例子.测试')
    expect(target?.port).toBe(443)
    expect(target?.address).toBeUndefined()
    expect(target?.domain).toMatch(/^xn--[a-z0-9-]+\.xn--[a-z0-9-]+$/)
  })

  it.each(['', '   ', 'exa mple.com', 'http://', 'https://', 'ftp://example.com', 'example.com:99999', 'http://example.com:0', 'http://exa mple.com'])('看不懂：%j', (text) => {
    expect(parseTarget(text)).toBeNull()
  })
})

describe('traceOutcomes', () => {
  it('有结论时就是最后那条 matched', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', 'media', [
        rule(1, 'dscp(0x4) -> must_rules', true),
        rule(2, 'domain(geosite:netflix) -> media', true),
        rule(-1, 'fallback: direct'),
      ], ['src_ip']),
    ])
    expect(outcomes).toEqual([{
      addresses: ['192.0.2.1'],
      missing: ['src_ip'],
      candidates: [{ index: 2, text: 'domain(geosite:netflix) -> media', outbound: 'media' }],
    }])
  })

  it('有结论时也可能是 fallback 那条 matched', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', 'direct', [rule(-1, 'fallback: direct', true)]),
    ])
    expect(outcomes[0].candidates).toEqual([{ index: -1, text: 'fallback: direct', outbound: 'direct' }])
  })

  it('没有结论时按顺序列出每条 indeterminate，再补 fallback', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', '', [
        rule(2, 'domain(example.com) -> media'),
        rule(3, 'dport(443) -> proxy'),
        rule(4, 'dscp(0x4) -> must_rules', true),
        rule(-1, 'fallback: direct'),
      ], ['src_mac']),
    ])
    expect(outcomes[0].candidates).toEqual([
      { index: 2, text: 'domain(example.com) -> media', outbound: 'media' },
      { index: 3, text: 'dport(443) -> proxy', outbound: 'proxy' },
      { index: -1, text: 'fallback: direct', outbound: 'direct' },
    ])
  })

  it('没有结论时补上第一条命中且去向不是 must_rules 的，不再加 fallback', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', '', [
        rule(2, 'domain(example.com) -> media'),
        rule(4, 'dscp(0x4) -> must_rules', true),
        rule(5, 'dport(443) -> must_direct', true),
        rule(6, 'dport(80) -> ai(mark: 0x1)', true),
        rule(-1, 'fallback: direct'),
      ]),
    ])
    expect(outcomes[0].candidates).toEqual([
      { index: 2, text: 'domain(example.com) -> media', outbound: 'media' },
      { index: 6, text: 'dport(80) -> ai(mark: 0x1)', outbound: 'ai' },
    ])
  })

  it('must_rules 没判断出来时不算一种可能', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', '', [
        rule(1, 'sip(192.0.2.0/24) -> must_rules'),
        rule(2, 'domain(example.com) -> media', true),
        rule(-1, 'fallback: direct'),
      ]),
    ])
    expect(outcomes[0].candidates).toEqual([
      { index: 2, text: 'domain(example.com) -> media', outbound: 'media' },
    ])
  })

  it.each([
    ['dport(443) -> must_direct', 'direct'],
    ['dport(443) -> ai(mark: 0x1)', 'ai'],
    ['dport(443) -> proxy(must, mark: 0x2)', 'proxy'],
    ['fallback: must_direct', 'direct'],
  ])('去向用 parseOutbound 取名称：%s', (text, outbound) => {
    const index = text.startsWith('fallback') ? -1 : 0
    const outcomes = traceOutcomes([result('192.0.2.1', 'x', [rule(index, text, true)])])
    expect(outcomes[0].candidates[0].outbound).toBe(outbound)
  })

  it('原文里的空格、引号和换行原样保留', () => {
    const text = 'domain(\n  "example.com"\n) -> media'
    const outcomes = traceOutcomes([result('192.0.2.1', 'media', [rule(1, text, true)])])
    expect(outcomes[0].candidates[0].text).toBe(text)
    expect(outcomes[0].candidates[0].outbound).toBe('media')
  })

  it('结果一样的地址合成一组，缺失输入取并集并去重', () => {
    const outcomes = traceOutcomes([
      result('192.0.2.1', 'media', [rule(1, 'domain(example.com) -> media', true)], ['src_ip', 'src_mac']),
      result('192.0.2.2', 'media', [rule(1, 'domain(example.com) -> media', true)], ['src_ip', 'domain']),
      result('192.0.2.3', 'direct', [rule(2, 'domain(example.com) -> direct', true)]),
    ])
    expect(outcomes).toEqual([
      {
        addresses: ['192.0.2.1', '192.0.2.2'],
        missing: ['src_ip', 'src_mac', 'domain'],
        candidates: [{ index: 1, text: 'domain(example.com) -> media', outbound: 'media' }],
      },
      {
        addresses: ['192.0.2.3'],
        missing: [],
        candidates: [{ index: 2, text: 'domain(example.com) -> direct', outbound: 'direct' }],
      },
    ])
  })

  it('没有结果时返回空数组', () => {
    expect(traceOutcomes([])).toEqual([])
  })
})
