import { describe, expect, it } from 'vitest'
import { dnsResult, dnsSource, upstreamURL, type DNSRecord } from './dnsLog'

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

describe('upstreamURL', () => {
  it.each([
    ['udp://192.0.2.53', 'udp://192.0.2.53:53'],
    ['udp://192.0.2.53:5353', 'udp://192.0.2.53:5353'],
    ['tcp://dns.example.com', 'tcp://dns.example.com:53'],
    ['tcp+udp://dns.example.com', 'tcp+udp://dns.example.com:53'],
    ['udp+tcp://dns.example.com', 'tcp+udp://dns.example.com:53'],
    ['tls://dns.example.com', 'tls://dns.example.com:853'],
    ['quic://dns.example.com', 'quic://dns.example.com:853'],
    ['https://dns.example.com', 'https://dns.example.com:443/dns-query'],
    ['https://dns.example.com/', 'https://dns.example.com:443/dns-query'],
    ['https://dns.example.com/dns-query', 'https://dns.example.com:443/dns-query'],
    ['https://dns.example.com/custom?a=b', 'https://dns.example.com:443/custom?a=b'],
    ['http3://dns.example.com', 'h3://dns.example.com:443/dns-query'],
    ['h3://dns.example.com:8443/custom?x=1', 'h3://dns.example.com:8443/custom?x=1'],
    ['udp://[2001:db8::1]', 'udp://[2001:db8::1]:53'],
    ['tls://[2001:db8::1]:8853', 'tls://[2001:db8::1]:8853'],
    ['udp://dns.example.com/path', 'udp://dns.example.com:53'],
    ['HTTPS://DNS.EXAMPLE.COM', 'https://dns.example.com:443/dns-query'],
  ])('%s', (value, expected) => {
    expect(upstreamURL(value)).toBe(expected)
  })

  it('看不懂的值原样返回', () => {
    expect(upstreamURL('dns.example.com')).toBe('dns.example.com')
  })
})

describe('dnsResult', () => {
  it.each([
    [{ status: 'TIMEOUT', upstream: 'udp://192.0.2.53:53' }, '上游没有回应', 'bad'],
    [{ status: 'ERROR' }, '查询失败', 'bad'],
    [{ status: 'SERVFAIL' }, '上游解析失败', 'bad'],
    [{ status: 'REFUSED', upstream: 'udp://192.0.2.53:53' }, '上游拒绝回答', 'bad'],
    [{ status: 'REFUSED', upstream: '' }, '查询太多，dae 没有处理', 'bad'],
    [{ status: 'NXDOMAIN' }, '域名不存在', 'dim'],
    [{ status: 'NOERROR', cached: false, upstream: '', answers: [] }, '已拒绝', 'dim'],
    [{ status: 'NOERROR', cached: true, upstream: '', answers: [] }, '没有记录', 'dim'],
    [{ status: 'NOERROR', cached: false, upstream: 'udp://192.0.2.53:53', answers: [] }, '没有记录', 'dim'],
    [{ status: 'FORMERR', answers: [{ type: 'A', ttl: 60, data: '192.0.2.1' }] }, 'FORMERR', 'bad'],
  ] as [Partial<DNSRecord>, string, string][])('%j', (overrides, text, tone) => {
    expect(dnsResult(record(overrides))).toEqual({ text, tone })
  })

  it('有应答时只数同类型的，CNAME 不算', () => {
    const answers = [
      { type: 'CNAME', ttl: 60, data: 'alias.example.com' },
      { type: 'A', ttl: 60, data: '192.0.2.1' },
      { type: 'A', ttl: 60, data: '192.0.2.2' },
      { type: 'A', ttl: 60, data: '192.0.2.3' },
      { type: 'A', ttl: 60, data: '192.0.2.4' },
    ]
    expect(dnsResult(record({ answers }))).toEqual({ text: '192.0.2.1 等 4 个', tone: '' })
  })

  it('只有一条同类型应答时只写地址', () => {
    const answers = [
      { type: 'CNAME', ttl: 60, data: 'alias.example.com' },
      { type: 'A', ttl: 60, data: '192.0.2.1' },
    ]
    expect(dnsResult(record({ answers }))).toEqual({ text: '192.0.2.1', tone: '' })
  })

  it('没有同类型应答时用全部应答', () => {
    const answers = [
      { type: 'CNAME', ttl: 60, data: 'alias1.example.com' },
      { type: 'CNAME', ttl: 60, data: 'alias2.example.com' },
    ]
    expect(dnsResult(record({ type: 'A', answers }))).toEqual({ text: 'alias1.example.com 等 2 个', tone: '' })
  })
})

describe('dnsSource', () => {
  const names = new Map([
    ['tcp+udp://dns.example.com:53', 'googledns'],
    ['udp://192.0.2.53:53', 'alidns'],
  ])

  it.each([
    [{ cached: true, upstream: 'udp://192.0.2.53:53' }, '缓存'],
    [{ status: 'NOERROR', cached: false, upstream: '', answers: [] }, '规则'],
    [{ upstream: 'asis' }, '原 DNS 服务器'],
    [{ upstream: 'udp://192.0.2.53:53' }, 'alidns'],
    [{ upstream: 'tcp+udp://dns.example.com:53' }, 'googledns'],
    [{ upstream: 'udp://dns.other.example.com:53' }, 'dns.other.example.com'],
    [{ upstream: 'https://dns.example.com:443/dns-query' }, 'dns.example.com'],
    [{ upstream: 'udp://[2001:db8::1]:53' }, '2001:db8::1'],
    [{ status: 'TIMEOUT', upstream: '' }, '—'],
    [{ status: 'NXDOMAIN', upstream: '' }, '—'],
    [{ status: 'NOERROR', cached: false, upstream: 'udp://192.0.2.53:53', answers: [] }, 'alidns'],
  ] as [Partial<DNSRecord>, string][])('%j', (overrides, expected) => {
    expect(dnsSource(record(overrides), names)).toBe(expected)
  })
})
