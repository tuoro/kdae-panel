import { describe, expect, it } from 'vitest'
import { addRoutingRule, parseRoutingRules, readSection, setFallback } from './daeconf'
import { checkTTL, checkTTLDomain, checkUpstreamName, checkUpstreamURL, defaultConfiguration, DNS_FIELDS, FIXED_TTL, removeTTL, requestRules, responseRules, setTTL, upstreamNames, upstreamURL, withDefaultDNS } from './dns'
import { findReferences, saveEntry } from './references'
import { formatRule, readFallback, readForm, singleRule, type RuleSet } from './rules'
import { readSettings, setSetting } from './settings'

const DNS = `global {
  log_level: info
}
dns {
  # 开头的注释
  ipversion_prefer: 4 # 只要 IPv4
  upstream {
    alidns: 'udp://198.51.100.1:53' # 国内
    'googledns': 'tcp+udp://198.51.100.2:53'
  }
  routing {
    request {
      qname(suffix:googledns, googledns) -> alidns # 不是上游
      qname(geosite:cn) && qtype(https) -> googledns(must)
      node(name: googledns) -> googledns
      fallback: googledns
    }
    response {
      upstream(googledns) -> accept
      !upstream( 'googledns' , alidns) && qname(keyword: googledns) -> 'googledns' # -> googledns
      fallback: accept
    }
  }
}
routing {
  domain(suffix:googledns) -> googledns
}
`
const request = requestRules(['alidns', 'googledns'])
const response = responseRules(['alidns', 'googledns'])
const form = (set: RuleSet, raw: string) => readForm(singleRule(raw), raw, set)
const rewrite = (set: RuleSet, raw: string) => {
  const parsed = form(set, raw)
  return parsed && formatRule(parsed, set.kinds)
}

describe('上游', () => {
  it.each(['udp://198.51.100.1', 'tcp://dns.example:53', 'tcp+udp://[2001:db8::1]:53', 'udp+tcp://198.51.100.1:', 'tls://dns.example', 'quic://dns.example:853', 'https://dns.example/dns-query?a=b', 'HTTPS://dns.example', 'h3://dns.example:443/x', 'http3://dns.example'])(
    '地址能用：%s', (url) => expect(checkUpstreamURL(url)).toBe(''))
  it.each(['', '198.51.100.1:53', 'dns.example', 'http://dns.example', 'doh://dns.example', 'udp://', 'udp://:53', 'udp://dns.example:99999', 'udp://dns.example:0', 'udp://2001:db8::1', 'udp://[198.51.100.1]x', 'udp://[zz]:53', 'udp://198.51.100.256', ' udp://198.51.100.1', 'udp://dns example', 'udp://dns.example:53x'])(
    '地址不能用：%j', (url) => expect(checkUpstreamURL(url)).not.toBe(''))

  it('名称', () => {
    for (const name of ['ali', 'ali-dns', '_a.b']) expect(checkUpstreamName(name, ['b'])).toBe('')
    for (const name of ['', '阿里', '1a', 'a b', "'a'", 'asis', 'accept', 'reject', 'b']) expect(checkUpstreamName(name, ['b']), name).not.toBe('')
  })

  it('数出用到的地方：去向、其余和上游条件，不算域名、节点名和注释', () => {
    const lines = (name: string) => findReferences(DNS, 'upstream', name).map(({ start }) => DNS.slice(0, start).split('\n').length)
    expect(lines('googledns')).toEqual([14, 15, 16, 19, 20, 20])
    expect(lines('alidns')).toEqual([13, 20])
    expect(lines('nosuch')).toEqual([])
    expect(findReferences('dns {\n}\n', 'upstream', 'a')).toEqual([])
  })

  it('加、改地址、改名；其余一个字不变', () => {
    const [ali, google] = readSection(DNS, 'dns.upstream').entries
    expect(saveEntry(DNS, 'upstream', 'new', 'h3://dns.example')).toBe(DNS.replace("2:53'\n", "2:53'\n    new: 'h3://dns.example'\n"))
    expect(saveEntry(DNS, 'upstream', 'alidns', 'tls://dns.example', ali)).toBe(DNS.replace('udp://198.51.100.1:53', 'tls://dns.example'))
    const renamed = saveEntry(DNS, 'upstream', 'g', 'tcp+udp://198.51.100.2:53', google)
    expect(renamed).toBe(DNS
      .replace("'googledns': 't", "g: 't").replace('-> googledns(must)', '-> g(must)').replace('googledns) -> googledns\n      fallback: googledns', 'googledns) -> g\n      fallback: g')
      .replace('upstream(googledns)', 'upstream(g)').replace("( 'googledns' ,", '( g ,').replace("-> 'googledns'", '-> g'))
  })

  it('没有块就补上', () => {
    expect(saveEntry('', 'upstream', 'a', 'udp://198.51.100.1')).toBe("dns {\n  upstream {\n    a: 'udp://198.51.100.1'\n  }\n}\n")
    expect(saveEntry('dns {\n  bind: x\n}\n', 'upstream', 'a', 'udp://198.51.100.1')).toBe("dns {\n  bind: x\n  upstream {\n    a: 'udp://198.51.100.1'\n  }\n}\n")
    expect(saveEntry('dns {}\n', 'upstream', 'a', 'udp://198.51.100.1')).toBe("dns {\n  upstream {\n    a: 'udp://198.51.100.1'\n  }\n}\n")
  })
})

describe('规则', () => {
  it.each([
    'qname(geosite:cn, suffix:a.example, full:b.example, keyword:c) -> alidns',
    "qname(regex:'^a{1,2}', ext:'geosite.dat:cn') -> asis",
    '!qname(suffix:a.example) && qtype(a, AAAA, 65) -> reject',
    "node(hk, name_keyword:hk, name_regex:'a{1,2}|(?=b)', link_keyword:x) -> alidns",
    'subnode(my_sub, subtag_regex:a, name:x) -> alidns',
    "sub(tag_regex:'.*') -> googledns",
  ])('请求规则写回不变：%s', (raw) => expect(rewrite(request, raw)).toBe(raw))
  it.each([
    'upstream(googledns) -> accept',
    "ip(geoip:private, 198.51.100.0/24, '2001:db8::/32') && !qname(suffix:cn) -> googledns",
  ])('应答规则写回不变：%s', (raw) => expect(rewrite(response, raw)).toBe(raw))

  it('直接写的域名就是 suffix:，界面上不显示这个前缀', () => {
    expect(form(request, 'qname(suffix:a.example, full:b) -> asis')!.conditions[0].values).toEqual(['a.example', 'full:b'])
    expect(formatRule({ conditions: [{ name: 'qname', not: false, values: ['a.example', 'suffix:b', 'geosite:cn'] }], outbound: { name: 'asis', must: false, mark: '' } }, request.kinds))
      .toBe('qname(suffix:a.example, suffix:b, geosite:cn) -> asis')
  })

  it.each([
    [request, 'qname(a.example) -> asis', 'dae 不收没有前缀的'],
    [request, "qname(suffix:'geosite:cn') -> asis", '去掉前缀就变成列表了'],
    [request, 'qname(domain:a.example) -> asis', '没有的前缀'],
    [request, 'qname(geosite:cn) -> alidns(must)', 'DNS 规则没有这些参数'],
    [request, 'qname(geosite:cn) -> alidns(mark: 1)', 'DNS 规则没有这些参数'],
    [request, 'ip(geoip:cn) -> alidns', '请求时还没有结果'],
    [request, 'node() -> alidns', 'dae 不收空括号'],
    [response, 'upstream(alidns, googledns) -> accept', '下拉只能选一个'],
    [response, 'upstream(gone) -> accept', '没有这个上游'],
    [response, 'node(hk) -> alidns', '只能用在请求里'],
  ] as [RuleSet, string, string][])('%# 表单表达不了：%s', (set, raw) => expect(form(set, raw)).toBeNull())

  it('填错的值', () => {
    const check = (set: RuleSet, name: string, value: string) => set.kinds.find((kind) => kind.name === name)!.check!(value)
    for (const value of ['a.example', 'geosite:cn', 'regex:^a']) expect(check(request, 'qname', value), value).toBe('')
    for (const value of ['domain:a', 'contains:a', '*.a', 'regex:[']) expect(check(request, 'qname', value), value).not.toBe('')
    for (const value of ['A', 'aaaa', 'HTTPS', 'NSAP-PTR', '0', '65535', '0xffff']) expect(check(request, 'qtype', value), value).toBe('')
    for (const value of ['65536', '-1', 'a b', '1x', '0x10000']) expect(check(request, 'qtype', value), value).not.toBe('')
  })

  it('节点和订阅的查询只能单独用，去向只能是上游', () => {
    const check = (raw: string) => request.check!(form(request, raw)!)
    for (const raw of ['node(a) -> alidns', '!node(a) && node(name_keyword:b) -> alidns', 'sub(a) -> googledns', 'qname(geosite:cn) -> asis']) expect(check(raw), raw).toBe('')
    for (const raw of ['node(a) -> asis', 'sub(a) -> reject', 'subnode(a) -> gone']) expect(check(raw), raw).toContain('去向只能是上游')
    for (const raw of ['qtype(a) && node(a) -> alidns', 'node(a) && subnode(a) -> alidns']) expect(check(raw), raw).toContain('不能和别的条件')
  })

  it('只动自己那个块；块是新加的，fallback 一起写上', () => {
    const { path, fallback } = response
    expect(addRoutingRule(DNS, 'ip(geoip:cn) -> alidns', path, fallback)).toBe(DNS.replace("-> 'googledns' # -> googledns\n", (line) => `${line}      ip(geoip:cn) -> alidns\n`))
    expect(addRoutingRule('dns {\n  routing {\n    request {\n      fallback: a\n    }\n  }\n}\n', 'ip(geoip:cn) -> a', path, fallback))
      .toBe('dns {\n  routing {\n    request {\n      fallback: a\n    }\n    response {\n      ip(geoip:cn) -> a\n      fallback: accept\n    }\n  }\n}\n')
    expect(addRoutingRule('dns {\n  routing {\n    response {\n      qtype(a) -> reject\n    }\n  }\n}\n', 'ip(geoip:cn) -> a', path, fallback))
      .toContain('      qtype(a) -> reject\n      ip(geoip:cn) -> a\n      fallback: accept\n    }')
    expect(setFallback(DNS, 'reject', request.path)).toBe(DNS.replace('fallback: googledns', 'fallback: reject'))
    expect(parseRoutingRules(DNS)).toHaveLength(1)
    expect([readFallback(DNS, request).name, readFallback('', request).name, readFallback('', response).name]).toEqual(['googledns', 'asis', 'accept'])
  })
})

describe('设置', () => {
  it.each([
    ['bind', ['127.0.0.1:5353', '[2001:db8::1]:5353', 'udp://:5353', 'tcp://127.0.0.1:53', 'tcp+udp://localhost:53', 'udp://[::1]:5353'], ['127.0.0.1', 'udp://127.0.0.1', 'https://127.0.0.1:53', 'udp://127.0.0.1:99999', 'localhost:53', ':5353', 'udp+://127.0.0.1:53', '2001:db8::1:53']],
    ['ipversion_prefer', ['0', '4', '6'], ['5', '']],
    ['optimistic_cache_ttl', ['0', '60'], ['-1', '60s', '1.5']],
  ])('%s', (key, good, bad) => {
    const check = DNS_FIELDS.get(key)!.check!
    expect(good.filter(check)).toEqual([])
    expect(bad.filter((value) => !check(value))).toEqual([])
  })

  it('子块里的内容不当成设置，新加的写在最后一项后面', () => {
    const { items } = readSettings(DNS, 'dns', DNS_FIELDS)
    expect([...items]).toEqual([['ipversion_prefer', { value: '4', line: 6 }]])
    expect(setSetting(DNS, 'dns', 'bind', 'udp://:5353')).toBe(DNS.replace('# 只要 IPv4\n', "# 只要 IPv4\n  bind: 'udp://:5353'\n"))
    expect(setSetting('dns {\n  upstream {\n  }\n}\n', 'dns', 'max_cache_size', '1')).toBe('dns {\n  max_cache_size: 1\n  upstream {\n  }\n}\n')
    expect(setSetting('dns {\r\n  upstream {\r\n  }\r\n}\r\n', 'dns', 'max_cache_size', '1')).toBe('dns {\r\n  max_cache_size: 1\r\n  upstream {\r\n  }\r\n}\r\n')
    expect(setSetting('dns {}\n', 'dns', 'max_cache_size', '1')).toBe('dns {\n  max_cache_size: 1\n}\n')
    expect(setSetting('', 'dns', 'max_cache_size', '1')).toBe('dns {\n  max_cache_size: 1\n}\n')
  })

  it('固定缓存时间', () => {
    const added = setTTL(DNS, 'ddns.example', '10')
    expect(added).toBe(DNS.replace('    }\n  }\n}\nrouting', '    }\n  }\n  fixed_domain_ttl {\n    ddns.example: 10\n  }\n}\nrouting'))
    expect(setTTL(added, 'ddns.example', '20')).toBe(added.replace('ddns.example: 10', 'ddns.example: 20'))
    expect(readSection(setTTL(added, 'b.example', '1'), FIXED_TTL).entries.map(({ tag, value }) => [tag, value])).toEqual([['ddns.example', '10'], ['b.example', '1']])
    const [first, second] = readSection(setTTL(added, 'b.example', '1'), FIXED_TTL).entries
    expect(removeTTL(setTTL(added, 'b.example', '1'), second)).toBe(added)
    expect(removeTTL(added, first)).toBe(DNS)
    const noted = added.replace('ddns.example: 10', '# 路由器用的\n    ddns.example: 10')
    expect(removeTTL(noted, readSection(noted, FIXED_TTL).entries[0])).toContain('fixed_domain_ttl {\n    # 路由器用的\n  }')
    expect(['1', '2147483647'].filter(checkTTL)).toEqual([])
    expect(['0', '-1', '2147483648', '10s', ''].filter((value) => !checkTTL(value))).toEqual([])
    expect(checkTTLDomain('a-b.example', ['b.example'])).toBe('')
    for (const domain of ['1a.example', '例子.example', '*.example', 'a b', '', 'b.example']) expect(checkTTLDomain(domain, ['b.example']), domain).not.toBe('')
  })
})

it('默认 DNS 只在没有 dns 时补上', () => {
  expect(withDefaultDNS(DNS)).toBe(DNS)
  const added = withDefaultDNS('global {}\n')
  expect(added.startsWith('global {}\ndns {\n  upstream {\n')).toBe(true)
  expect(defaultConfiguration()).toBe(`${added.replace('global {}\n', 'global {}\n\n')}\nrouting {}\n`)
  expect(readSection(added, 'dns.upstream').entries.map(({ tag }) => tag)).toEqual(['alidns', 'googledns'])
})

describe('上游协议提示', () => {
  it('不认识的协议列出全部可用协议', () => {
    expect(checkUpstreamURL('foo://dns.example.com')).toBe('没有 foo:// 这种协议，可以用 udp、tcp、tcp+udp、tls、quic、https、h3')
  })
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
    ['https://dns.example.com/', 'https://dns.example.com:443/'],
    ['https://dns.example.com/dns-query', 'https://dns.example.com:443/dns-query'],
    ['https://dns.example.com/custom?a=b', 'https://dns.example.com:443/custom'],
    ['https://dns.example.com?x=1', 'https://dns.example.com:443/dns-query'],
    ['http3://dns.example.com', 'h3://dns.example.com:443/dns-query'],
    ['h3://dns.example.com:8443/custom?x=1', 'h3://dns.example.com:8443/custom'],
    ['udp://[2001:db8::1]', 'udp://[2001:db8::1]:53'],
    ['tls://[2001:db8::1]:8853', 'tls://[2001:db8::1]:8853'],
    ['udp://dns.example.com/path?x=1', 'udp://dns.example.com:53'],
    ['HTTPS://DNS.EXAMPLE.COM', 'https://DNS.EXAMPLE.COM:443/dns-query'],
  ])('%s', (value, expected) => {
    expect(upstreamURL(value)).toBe(expected)
  })

  it('看不懂的值原样返回', () => {
    expect(upstreamURL('dns.example.com')).toBe('dns.example.com')
  })
})

describe('upstreamNames', () => {
  it('从配置原文得到补全后的上游地址和名称', () => {
    expect([...upstreamNames("dns {\n  upstream {\n    googledns: 'udp://192.0.2.53'\n    other: 'https://dns.example.com'\n  }\n}\n")]).toEqual([
      ['udp://192.0.2.53:53', 'googledns'],
      ['https://dns.example.com:443/dns-query', 'other'],
    ])
  })
})
