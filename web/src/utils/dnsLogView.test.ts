import { describe, expect, it } from 'vitest'
import type { DNSRecord } from '../types/api'
import { dnsLogFacts, dnsLogFilter, dnsLogHeaderVisible, dnsLogMatches } from './dnsLogView'

const record = (overrides: Partial<DNSRecord> = {}): DNSRecord => ({
  id: '2026-12-23T23:15:56Z:dl_1',
  at: '2026-12-23T23:15:56Z',
  name: 'example.com',
  type: 'A',
  client: '192.0.2.10',
  status: 'NOERROR',
  cached: false,
  upstream: '',
  elapsedMs: 10,
  answers: [],
  ...overrides,
})
const names = new Map([
  ['udp://192.0.2.53:53', 'alidns'],
  ['tcp+udp://dns.example.com:53', 'googledns'],
])
const ids = (records: readonly DNSRecord[]) => records.map((item) => item.id)

describe('dnsLogMatches', () => {
  it('空查询匹配所有记录', () => {
    expect(dnsLogMatches(record(), '', names)).toBe(true)
    expect(dnsLogMatches(record(), '   ', names)).toBe(true)
  })

  it('搜域名、客户端、结果、来源和应答数据，不分大小写', () => {
    const full = record({
      name: 'Example.COM',
      client: '192.0.2.10',
      upstream: 'udp://192.0.2.53:53',
      answers: [
        { type: 'A', ttl: 60, data: '192.0.2.1' },
        { type: 'A', ttl: 60, data: '192.0.2.2' },
      ],
    })
    for (const q of ['example.com', 'EXAMPLE', '192.0.2.10', '192.0.2.1', '192.0.2.2', 'alidns', 'ALIDNS']) {
      expect(dnsLogMatches(full, q, names), q).toBe(true)
    }
    expect(dnsLogMatches(record({ status: 'NXDOMAIN' }), '域名不存在', names)).toBe(true)
    expect(dnsLogMatches(record({ cached: true }), '缓存', names)).toBe(true)
    expect(dnsLogMatches(record({ upstream: 'asis' }), '原 DNS', names)).toBe(true)
    expect(dnsLogMatches(record({ upstream: 'udp://DNS.Example.COM:53' }), 'dns.example.com', names)).toBe(true)
    expect(dnsLogMatches(full, 'missing', names)).toBe(false)
  })

  it('搜索没显示出来的地址也能搜到', () => {
    const hidden = record({
      answers: [
        { type: 'CNAME', ttl: 60, data: 'edge.example.net' },
        { type: 'A', ttl: 60, data: '192.0.2.1' },
        { type: 'A', ttl: 60, data: '192.0.2.2' },
      ],
    })
    expect(dnsLogMatches(hidden, '192.0.2.2', names)).toBe(true)
    expect(dnsLogMatches(hidden, 'EDGE.example.NET', names)).toBe(true)
  })
})

describe('dnsLogFilter', () => {
  const records = [
    record({ id: '1', name: 'ok.example.com', cached: true, upstream: 'udp://192.0.2.53:53' }),
    record({ id: '2', name: 'fail.example.com', status: 'TIMEOUT', upstream: 'udp://192.0.2.53:53' }),
    record({ id: '3', name: 'nx.example.com', status: 'NXDOMAIN' }),
    record({ id: '4', name: 'servfail.example.com', status: 'SERVFAIL' }),
  ]

  it('failed 只看 tone 为 bad 的结果', () => {
    expect(ids(dnsLogFilter(records, { q: '', failed: true }, names))).toEqual(['2', '4'])
    expect(ids(dnsLogFilter(records, { q: '', failed: false }, names))).toEqual(['1', '2', '3', '4'])
  })

  it('搜索与失败筛选一起生效', () => {
    expect(ids(dnsLogFilter(records, { q: 'FAIL', failed: true }, names))).toEqual(['2', '4'])
    expect(ids(dnsLogFilter(records, { q: 'example', failed: true }, names))).toEqual(['2', '4'])
    expect(dnsLogFilter(records, { q: 'nx', failed: true }, names)).toEqual([])
    expect(ids(dnsLogFilter(records, { q: 'nx', failed: false }, names))).toEqual(['3'])
  })
})

describe('dnsLogFacts', () => {
  it('统计最近查询、缓存命中、失败和缓存条数，手机上藏起最近查询与缓存', () => {
    const records = Array.from({ length: 1000 }, (_, index) => record({
      id: String(index),
      cached: index < 620,
      status: index < 3 ? 'TIMEOUT' : 'NOERROR',
    }))
    expect(dnsLogFacts(records, 342)).toEqual([
      { label: '最近查询', value: '1,000 条', hideMobile: true },
      { label: '缓存命中', value: '62%', lead: '缓存命中' },
      { label: '失败', value: '3 条', lead: '失败' },
      { label: '缓存', value: '342 条', hideMobile: true },
    ])
  })

  it('缓存命中四舍五入为整数', () => {
    const records = Array.from({ length: 8 }, (_, index) => record({ id: String(index), cached: index < 5 }))
    expect(dnsLogFacts(records, null).find((fact) => fact.label === '缓存命中')?.value).toBe('63%')
  })

  it('没有记录时不显示缓存命中，没有缓存条数时不显示缓存', () => {
    expect(dnsLogFacts([], null)).toEqual([
      { label: '最近查询', value: '0 条', hideMobile: true },
      { label: '失败', value: '0 条', lead: '失败' },
    ])
    expect(dnsLogFacts([], 0)).toEqual([
      { label: '最近查询', value: '0 条', hideMobile: true },
      { label: '失败', value: '0 条', lead: '失败' },
      { label: '缓存', value: '0 条', hideMobile: true },
    ])
  })
})

describe('dnsLogHeaderVisible', () => {
  it('读到过数据以后失败一次，页头还在；没数据失败或 API 问题时不显示', () => {
    const records = [record()]
    expect(dnsLogHeaderVisible(records, null, true, false)).toBe(true)
    expect(dnsLogHeaderVisible(records, { code: 'dae_api_error', message: '读失败' }, true, false)).toBe(true)
    expect(dnsLogHeaderVisible([], { code: 'dae_api_error', message: '读失败' }, true, false)).toBe(false)
    expect(dnsLogHeaderVisible(records, { code: 'dae_api_disabled', message: '没开' }, true, false)).toBe(false)
    expect(dnsLogHeaderVisible([], null, false, false)).toBe(false)
  })
})
