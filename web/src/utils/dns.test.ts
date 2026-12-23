import { describe, expect, it } from 'vitest'
import {
  addDNSRule, checkBind, checkDNSRule, checkFixedDomain, checkFixedTTL, checkUpstreamUrl, defaultConfiguration,
  dnsOutboundOptions, readDNSSettings, readUpstreams, renameUpstream, setDNSFallback, setDNSSetting, setFixedTTL, upstreamUsage, withDefaultDNS, writeUpstream,
} from './dns'
import { singleRule } from './rules'
import { findConfigProblem } from './configProblems'
import { parseRoutingRules } from './daeconf'
import { checkDomain } from './checks'

const SAMPLE = `global {}
dns {
  optimistic_cache: false
  bind: 'udp://:5353'
  upstream {
    alidns: 'udp://198.51.100.53:53'
    googledns: 'tcp+udp://198.51.100.54:53'
  }
  fixed_domain_ttl {
    example.test: 10
  }
  routing {
    request {
      qname(geosite:cn) -> alidns
      qname(suffix:a.test, regex:'[') -> reject
      node(name_keyword: hk) -> googledns
      fallback: googledns
    }
    response {
      upstream(googledns) -> accept
      ip(geoip:private) -> googledns
      fallback: accept
    }
  }
}
routing {}
`

describe('DNS 设置与上游读写', () => {
  it('设置可改可恢复，新设置写在普通设置末尾而不是子块之后', () => {
    expect(readDNSSettings(SAMPLE).items.get('optimistic_cache')?.value).toBe('false')
    const next = setDNSSetting(SAMPLE, 'optimistic_cache', null)
    expect(readDNSSettings(next).items.get('optimistic_cache')?.value ?? null).toBeNull()
    const added = setDNSSetting('dns {\n  upstream {\n    a: \'udp://198.51.100.53:53\'\n  }\n}\n', 'ipversion_prefer', '4')
    expect(added).toBe("dns {\n  ipversion_prefer: 4\n  upstream {\n    a: 'udp://198.51.100.53:53'\n  }\n}\n")
  })
  it('上游地址格式检查', () => {
    for (const ok of ['udp://198.51.100.53:53', 'tcp://198.51.100.53', 'tcp+udp://198.51.100.53:53', 'udp+tcp://[2001:db8::53]:53', 'tls://dns.example', 'quic://dns.example:853', 'https://dns.example/dns-query', 'h3://dns.example', 'http3://dns.example']) expect(checkUpstreamUrl(ok), ok).toBe('')
    for (const bad of ['198.51.100.53:53', 'http://dns.example', 'doh://dns.example', 'udp://dns.example:70000', 'udp://', 'udp://2001:db8::53', ' udp://dns.example', 'udp://dns.example:0']) expect(checkUpstreamUrl(bad), bad).not.toBe('')
  })
  it('上游新增、改名时同步改规则原文，使用数正确', () => {
    const added = writeUpstream(SAMPLE, null, 'newdns', 'udp://198.51.100.55:53')
    expect(readUpstreams(added).map((item) => item.name)).toContain('newdns')
    const renamed = renameUpstream(SAMPLE, 'googledns', 'backupdns')
    expect(renamed).toContain("backupdns: 'tcp+udp://198.51.100.54:53'")
    expect(renamed).toContain('node(name_keyword: hk) -> backupdns')
    expect(renamed).toContain('upstream(backupdns) -> accept')
    expect(upstreamUsage(SAMPLE, 'googledns')).toBe(4)
    expect(upstreamUsage(SAMPLE, 'alidns')).toBe(1)
  })
})

describe('DNS 规则检查', () => {
  it('bind 和数字设置检查', () => {
    for (const ok of ['127.0.0.1:5353', 'udp://:5353', 'tcp://dns.example:5353', 'tcp+udp://[2001:db8::1]:5353']) expect(checkBind(ok), ok).toBe('')
    for (const bad of ['http://dns.example:53', 'udp://dns.example', 'udp://dns.example:70000', 'udp://dns.example:0']) expect(checkBind(bad), bad).not.toBe('')
    expect(readDNSSettings("dns {\n  ipversion_prefer: 5\n  bind: '1.2.3.4:53'\n  optimistic_cache_ttl: -1\n  max_cache_size: 10s\n}").items.get('ipversion_prefer')?.value).toBe('5')
    expect(findConfigProblem('dns {\n  ipversion_prefer: 5\n}')?.reason).toContain('IP 版本偏好')
    expect(findConfigProblem('dns {\n  optimistic_cache_ttl: -1\n}')?.reason).toContain('旧结果能用多久')
    expect(findConfigProblem('dns {\n  optimistic_cache_ttl: 10s\n}')?.reason).toContain('旧结果能用多久')
    expect(findConfigProblem("dns {\n  bind: 'udp://dns.example'\n}")?.reason).toContain('监听地址')
  })
  it('固定缓存时间：域名裸键和 kdae 秒数范围', () => {
    expect(checkFixedDomain('example.test')).toBe('')
    expect(checkFixedDomain('中文.test')).not.toBe('')
    expect(checkFixedDomain('1example.test')).not.toBe('')
    expect(checkFixedDomain('*.example.test')).not.toBe('')
    expect(checkFixedTTL('1')).toBe('')
    expect(checkFixedTTL('2147483647')).toBe('')
    expect(checkFixedTTL('0')).not.toBe('')
    const next = setFixedTTL(SAMPLE, null, 'another.test', '30')
    expect(next).toContain('another.test: 30')
    expect(next).toContain('example.test: 10')
  })
  it('qname 直接写域名、加引号的 IPv6 和 MAC 都能解析', () => {
    expect(checkDomain("suffix:a.test", ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext'])).toBe('')
    expect(checkDomain('a.test', ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext'])).toBe('')
    expect(checkDomain('domain:a.test', ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext'])).not.toBe('')
    expect(checkDomain('contains:a.test', ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext'])).not.toBe('')
    const rule = singleRule("qname('aa:bb', 'fe80::/10') -> reject\nfallback: asis")
    expect(rule).toBeNull()
    expect(singleRule("qname('fe80::/10') -> reject")).not.toBeNull()
  })
  it('节点/订阅函数只能单选、不能为空、去向只能上游', () => {
    const kinds = ['node', 'subnode', 'sub']
    for (const name of kinds) {
      expect(checkDNSRule(parseRoutingRules(`dns { routing { request { ${name}(a) -> asis } } }`, ['dns', 'routing', 'request'])[0], 'request', ['ali'])).not.toBe('')
      expect(checkDNSRule(parseRoutingRules(`dns { routing { request { ${name}() -> ali } } }`, ['dns', 'routing', 'request'])[0], 'request', ['ali'])).not.toBe('')
      expect(checkDNSRule(parseRoutingRules(`dns { routing { request { ${name}(a) -> ali } } }`, ['dns', 'routing', 'request'])[0], 'request', ['ali'])).toBe('')
    }
    expect(checkDNSRule(parseRoutingRules('dns { routing { request { node(a) && qname(b) -> ali } } }', ['dns', 'routing', 'request'])[0], 'request', ['ali'])).not.toBe('')
  })
  it('缺 request 块时加第一条规则连同 fallback 一起写；fallback 不能带 must/mark', () => {
    const next = addDNSRule('dns {}\n', 'request', 'qname(suffix:a.test) -> alidns')
    expect(next).toContain('request {')
    expect(next).toContain('fallback: asis')
    const response = addDNSRule('dns {}\n', 'response', 'ip(geoip:private) -> googledns')
    expect(response).toContain('fallback: accept')
    expect(findConfigProblem('dns { routing { request { fallback: alidns(must) } } }')?.reason).toContain('fallback')
    expect(findConfigProblem('dns { routing { request { qname(suffix:a.test) -> alidns } } }')?.reason).toContain('fallback')
    expect(setDNSFallback(next, 'request', 'reject')).toContain('fallback: reject')
  })
  it('坏正则、默认 DNS、无 DNS 块和 explain 不误伤', () => {
    expect(findConfigProblem("dns {\n routing {\n request {\n qname(regex:'[') -> asis\n fallback: asis\n }\n }\n}")?.reason).toContain('正则')
    expect(findConfigProblem("routing {\n  domain(regex:'[') -> direct\n}\n")).not.toBeNull()
    expect(findConfigProblem('routing { domain(geosite:cn) -> direct }\n')).toBeNull()
    expect(defaultConfiguration()).toContain("alidns: 'udp://223.5.5.5:53'")
    expect(withDefaultDNS('global {}\n')).toContain('dns {')
    expect(withDefaultDNS(withDefaultDNS('global {}\n'))).toBe(withDefaultDNS('global {}\n'))
    expect(dnsOutboundOptions(['ali'], 'request').map((item) => item.label)).toEqual(['ali', '原来的服务器', '拒绝'])
    expect(dnsOutboundOptions(['ali'], 'response').map((item) => item.label)).toEqual(['采用', 'ali', '拒绝'])
  })
})
