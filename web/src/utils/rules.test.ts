import { describe, expect, it } from 'vitest'
import { parseRoutingRules } from './daeconf'
import { ROUTING_KINDS, routingRules } from './routing'
import { checkValues, describeConditions, formatOutbound, formatRule, parseConditions, parseOutbound, readForm, singleRule, splitValues } from './rules'

const parse = (match: string) => parseConditions(match, ROUTING_KINDS)
const rewrite = (raw: string) => {
  const form = readForm(singleRule(raw), raw, routingRules([]))
  return form && formatRule(form, ROUTING_KINDS)
}

describe('条件', () => {
  it.each([
    'domain(geosite:category-ads-all) -> block',
    'domain(geosite:geolocation-!cn, geosite:google@cn, full:a.example.com, keyword:disney, suffix:b.example.com) -> proxy',
    "domain(regex:'^ab{1,3}\\.example\\.(com|net)$', ext:'geosite.dat:cn') -> proxy",
    "dip(geoip:private, 224.0.0.0/3, '2001:db8::/32', 'fe80::/10') -> direct",
    "mac('02:42:ac:11:00:02', 'aa:bb:cc:dd:ee:ff') -> proxy",
    "pname(systemd-resolved, 'Web Content') -> direct(must)",
    'dport(443, 8000-9000) && l4proto(udp) && !dip(geoip:cn) -> block',
    'ipversion(6) && sport(53) && sip(198.51.100.0/24) -> direct(must, mark: 0x800)',
    'dscp(0x4) -> must_rules',
  ])('解析再写回不变：%s', (raw) => expect(rewrite(raw)).toBe(raw))

  it('空格、换行、别名、可省的引号和旧的 must_ 写法换成统一的写法', () => {
    expect(rewrite('domain( geosite: cn ,\n    full: "a.example.com" )\n  && ! ip(geoip:cn) -> direct( must,\n mark: 1 )'))
      .toBe('domain(geosite:cn, full:a.example.com) && !dip(geoip:cn) -> direct(must, mark: 1)')
    expect(rewrite('port(53) -> must_proxy')).toBe('dport(53) -> proxy(must)')
  })

  it.each([
    ["domain('geosite:cn')", '名字就叫 geosite:cn 的域名，不是那份列表'],
    ["domain(http:'a.example.com')", '没有的前缀'],
    ["domain(keyword:'a,b')", '值里有逗号，拆成一行一个就变了'],
    ['l4proto(tcp, udp)', '下拉只能选一个'],
    ['ipversion(5)', '下拉里没有'],
    ['qname(a)', '没有的种类'],
    ['domain()', '空的'],
    ['domain(a, , b)', '多了逗号'],
    ['dip(2001:db8::1)', '该加引号没加'],
    ['domain(a) || dip(b)', '不是 &&'],
    ['domain(a) block', '后面多了东西'],
  ])('表单表达不了：%s（%s）', (match) => expect(parse(match)).toBeNull())

  it('引号里的括号、逗号、&& 和转义引号都算值', () => {
    expect(parse(String.raw`domain(regex:'a(b|c),\'&&"') && dport(1)`)).toEqual([
      { name: 'domain', not: false, values: [String.raw`regex:a(b|c),\'&&"`] }, { name: 'dport', not: false, values: ['1'] },
    ])
  })

  it('框里的内容按换行和中英文逗号拆，正则那行不拆', () => {
    expect(splitValues(' a.example.com，geosite: cn,\n\nregex:^a{1,3}$\n02:42:ac:11:00:02')).toEqual(['a.example.com', 'geosite:cn', 'regex:^a{1,3}$', '02:42:ac:11:00:02'])
  })

  it('错误指出是哪个值', () => {
    expect(checkValues([])).toBe('这里还没有填')
    expect(checkValues(['a', 'b'], (value) => value === 'b' ? '不对' : '')).toBe('「b」不对')
    expect(checkValues([`a'"`])).toContain('引号')
    expect(checkValues(['a'])).toBe('')
  })

  it('写成中文，超过三个值写总数', () => {
    expect(describeConditions(parse('domain(a, b, c, d) && l4proto(udp) && !dip(geoip:cn)')!, ROUTING_KINDS)).toEqual([
      { label: '域名', value: 'a、b、c 等\u00a04\u00a0项' }, { label: '协议', value: 'UDP' }, { label: '目标地址不是', value: 'geoip:cn' },
    ])
  })
})

describe('去向', () => {
  it.each([
    ['direct', { name: 'direct', must: false, mark: '' }],
    ['must_direct', { name: 'direct', must: true, mark: '' }],
    ['must_rules', { name: 'must_rules', must: false, mark: '' }],
    ['must_rules(mark: 1)', { name: 'must_rules', must: false, mark: '1' }],
    ['must_rules_x', { name: 'rules_x', must: true, mark: '' }],
    ['a.b-c( mark : 0x800 , must )', { name: 'a.b-c', must: true, mark: '0x800' }],
  ])('%s', (text, outbound) => {
    expect(parseOutbound(text)).toEqual(outbound)
    expect(parseOutbound(formatOutbound(outbound))).toEqual(outbound)
  })
  it.each(['代理', 'a/b', 'HK*1'])('写什么名字都认，有没有这个分组另查：%s', (name) => expect(parseOutbound(`${name}(must)`)).toEqual({ name, must: true, mark: '' }))
  it.each(['', "'direct'", 'direct()', 'direct(foo)', 'direct(must', 'a domain(b)'])('认不出：%s', (text) => expect(parseOutbound(text)).toBeNull())
})

describe('一条规则的原文', () => {
  it('只收正好一条，前后可以有注释', () => {
    expect(singleRule('# 前\ndomain(a)\n  -> direct # 后')).toMatchObject({ match: 'domain(a)', outbound: 'direct' })
    for (const raw of ['', 'domain(a)', 'fallback: direct', 'domain(a) -> x\ndomain(b) -> y', 'domain(a) -> x\nfallback: y', 'domain(a) -> x\n}\nnode {']) expect(singleRule(raw), raw).toBeNull()
  })

  it('中间有注释的不能用表单，写回去注释会丢', () => {
    const raw = 'domain(a, # 说明\n  b) -> direct'
    expect(parseRoutingRules(`routing {\n${raw}\n}`)[0].match).toBe('domain(a, b)')
    expect(rewrite(raw)).toBeNull()
  })
})
