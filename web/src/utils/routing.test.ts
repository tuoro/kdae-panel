import { describe, expect, it } from 'vitest'
import { parseRoutingRules } from './daeconf'
import {
  buildSimpleRouting,
  canMoveRule,
  conditionDisplayText,
  copyRoutingRule,
  currentFallback,
  deleteRoutingRule,
  formatConditionValues,
  insertRoutingRule,
  moveRoutingRuleAt,
  parseRuleText,
  replaceRuleText,
  ROUTING_KINDS,
  ROUTING_TEMPLATES,
  ruleDisplay,
  ruleRawText,
  setFallbackRule,
  type SimpleRoutingMode,
} from './routing'
import { formatConditions, formatOutbound, parseConditions, parseOutbound } from './rules'

const SAMPLE = `# 开头注释
routing {
  pname(NetworkManager, systemd-resolved, dnsmasq) -> must_direct # 进程注释
  !dip(geoip:cn) && dport(443) -> direct(must, mark: 0x800)
  domain(regex: '^a\\\\.b$', geosite:geolocation-!cn) -> proxy
  domain('geosite:cn') -> direct
  sip(2001:db8::1, 198.51.100.0/24) -> x(mark: 0x800)
  fallback: direct
}
`

describe('规则语法解析和写回', () => {
  it('十种条件解析再写回不变', () => {
    const cases: [string, string][] = [
      ['domain(geosite:cn, full:a.example, keyword:foo, suffix:bar.example, ext:list.txt, domain:a.example, contains:x)', "domain(geosite:cn, full:a.example, keyword:foo, suffix:bar.example, ext:list.txt, domain:a.example, contains:x)"],
      ['dip(geoip:cn, 198.51.100.10, 198.51.100.0/24)', 'dip(geoip:cn, 198.51.100.10, 198.51.100.0/24)'],
      ['dport(443, 8000-9000)', 'dport(443, 8000-9000)'],
      ['sip(geoip:cn, 198.51.100.10)', 'sip(geoip:cn, 198.51.100.10)'],
      ['sport(53, 1000-2000)', 'sport(53, 1000-2000)'],
      ["mac('02:42:ac:11:00:02')", "mac('02:42:ac:11:00:02')"],
      ['pname(curl, dae)', 'pname(curl, dae)'],
      ['l4proto(udp)', 'l4proto(udp)'],
      ['ipversion(6)', 'ipversion(6)'],
      ['dscp(4, 63)', 'dscp(4, 63)'],
    ]
    for (const [input, expected] of cases) {
      const parsed = parseConditions(input, ROUTING_KINDS)
      expect(parsed, input).not.toBeNull()
      expect(formatConditions(parsed!, ROUTING_KINDS)).toBe(expected)
    }
  })

  it('别名、非、空格和多行写法能解析并规范写回', () => {
    const parsed = parseConditions("port(443, 8443) && !ip(geoip:cn) && domain(\n  regex: '(?i)foo',\n  geosite:cn\n)", ROUTING_KINDS)
    expect(parsed).toEqual([
      { name: 'dport', not: false, values: ['443', '8443'] },
      { name: 'dip', not: true, values: ['geoip:cn'] },
      { name: 'domain', not: false, values: ['regex:(?i)foo', 'geosite:cn'] },
    ])
    expect(formatConditions(parsed!, ROUTING_KINDS)).toBe("dport(443, 8443) && !dip(geoip:cn) && domain(regex:'(?i)foo', geosite:cn)")
  })

  it('引号：IPv6、MAC、中文和空格加引号；前缀值不加，regex 模式按需加', () => {
    const parsed = parseConditions("domain(geosite:geolocation-!cn, keyword:'中文 词', regex:'[') && mac('02:42:ac:11:00:02') && dip(2001:db8::1)", ROUTING_KINDS)
    expect(parsed).not.toBeNull()
    expect(formatConditions(parsed!, ROUTING_KINDS)).toBe("domain(geosite:geolocation-!cn, keyword:'中文 词', regex:'[') && mac('02:42:ac:11:00:02') && dip('2001:db8::1')")
  })

  it('没有前缀却整项带引号、内容像前缀的返回 null，交给原文', () => {
    expect(parseConditions("domain('geosite:cn')", ROUTING_KINDS)).toBeNull()
    expect(parseConditions("dip('geoip:cn')", ROUTING_KINDS)).toBeNull()
    expect(parseConditions("domain('full:a.example')", ROUTING_KINDS)).toBeNull()
    expect(parseConditions("unknown(a) -> direct", ROUTING_KINDS)).toBeNull()
    expect(parseConditions('domain(a) || dip(b)', ROUTING_KINDS)).toBeNull()
    expect(parseConditions("domain('a' 'b')", ROUTING_KINDS)).toBeNull()
  })

  it('去向前缀 must/mark、空格和换行', () => {
    expect(parseOutbound('must_rules')).toEqual({ name: 'must_rules', must: false, mark: '' })
    expect(parseOutbound('must_direct')).toEqual({ name: 'direct', must: true, mark: '' })
    expect(parseOutbound('must_proxy')).toEqual({ name: 'proxy', must: true, mark: '' })
    expect(parseOutbound('proxy(must)')).toEqual({ name: 'proxy', must: true, mark: '' })
    expect(parseOutbound('proxy(must, mark: 0x800)')).toEqual({ name: 'proxy', must: true, mark: '0x800' })
    expect(parseOutbound('proxy( must ,\n mark: 0x800 )')).toEqual({ name: 'proxy', must: true, mark: '0x800' })
    expect(formatOutbound({ name: 'proxy', must: true, mark: '0x800' })).toBe('proxy(must, mark: 0x800)')
    expect(formatOutbound({ name: 'must_rules', must: false, mark: '' })).toBe('must_rules')
    expect(parseOutbound('proxy(unknown)')).toBeNull()
    expect(parseOutbound('must_rules(must)')).toBeNull()
  })
})

describe('规则格式检查', () => {
  const kind = (name: string) => ROUTING_KINDS.find((item) => item.name === name)!

  it('域名规则拦住坏正则、通配符和空格，不误伤 RE2 有效写法', () => {
    expect(kind('domain').check!('geosite:cn')).toBe('')
    expect(kind('domain').check!('regex:[a-z]+')).toBe('')
    expect(kind('domain').check!('regex:(?i)foo')).toBe('')
    expect(kind('domain').check!('regex:(?P<name>foo)')).toBe('')
    expect(kind('domain').check!('regex:[')).not.toBe('')
    expect(kind('domain').check!('regex:(?=a)b')).not.toBe('')
    expect(kind('domain').check!('regex:(a)\\1')).not.toBe('')
    expect(kind('domain').check!('*.a.example')).not.toBe('')
    expect(kind('domain').check!('has space.example')).not.toBe('')
  })

  it('端口范围、IP/CIDR、MAC、协议、IP 版本和 DSCP', () => {
    expect(kind('dport').check!('443')).toBe('')
    expect(kind('dport').check!('8000-9000')).toBe('')
    expect(kind('dport').check!('200-100')).not.toBe('')
    expect(kind('dport').check!('70000')).not.toBe('')
    expect(kind('dip').check!('198.51.100.0/24')).toBe('')
    expect(kind('dip').check!('geoip:cn')).toBe('')
    expect(kind('dip').check!('198.51.100.999')).not.toBe('')
    expect(kind('mac').check!('02:42:ac:11:00:02')).toBe('')
    expect(kind('mac').check!('not-a-mac')).not.toBe('')
    expect(kind('l4proto').check!('UDP')).toBe('')
    expect(kind('l4proto').check!('ICMP')).not.toBe('')
    expect(kind('ipversion').check!('4')).toBe('')
    expect(kind('ipversion').check!('5')).not.toBe('')
    expect(kind('dscp').check!('63')).toBe('')
    expect(kind('dscp').check!('64')).not.toBe('')
  })

  it('列表展示条件用中文，超过三个值写出等 N 项', () => {
    const parsed = parseConditions('dport(443) && l4proto(UDP) && !dip(geoip:cn)', ROUTING_KINDS)!
    expect(conditionDisplayText(parsed, ROUTING_KINDS)).toBe('目标端口 443 且 协议 UDP 且 目标地址不是 geoip:cn')
    expect(formatConditionValues(['a', 'b', 'c', 'd', 'e'])).toBe('a、b、c 等 5 项')
  })
})

describe('规则解析成带范围的对象', () => {
  it('start/end 去掉缩进和行尾注释，含空格/换行出向也能分成两条规则', () => {
    const text = `routing {\n  pname(foo) -> direct(must, mark: 0x800) # tail\n  domain(geosite:cn)\n    -> x( must ,\n mark: 0x800 ) # multiline\n  fallback: direct(must, mark: 0x800)\n}\n`
    const rules = parseRoutingRules(text)
    expect(rules).toHaveLength(3)
    expect(text.slice(rules[0].start, rules[0].end)).toBe('pname(foo) -> direct(must, mark: 0x800)')
    expect(text.slice(rules[1].start, rules[1].end)).toBe('domain(geosite:cn)\n    -> x( must ,\n mark: 0x800 )')
    expect(text.slice(rules[2].start, rules[2].end)).toBe('fallback: direct(must, mark: 0x800)')
    expect(rules[1].match).toContain('domain(geosite:cn)')
    expect(rules[1].outbound).toContain('x(')
  })

  it('中间带注释的规则标为表单不认，整条显示原文', () => {
    const text = `routing {\n  domain(geosite:cn) /* middle */ && dport(443) -> proxy # tail\n}\n`
    const rule = parseRoutingRules(text)[0]
    const display = ruleDisplay(rule, text)
    expect(display.parsed).toBe(false)
    expect(display.conditionText).toContain('/* middle */')
  })

  it('fallback 未写默认 direct，两个时后一个生效；setFallbackRule 保留 must/mark', () => {
    expect(currentFallback('routing {\n  domain(a) -> proxy\n}\n')).toEqual({ name: 'direct', must: false, mark: '' })
    const text = 'routing {\n  fallback: proxy(must, mark: 0x800)\n  fallback: block(must)\n  domain(a) -> proxy\n}\n'
    expect(currentFallback(text)).toEqual({ name: 'block', must: true, mark: '' })
    const next = setFallbackRule(text, 'proxy')
    expect(currentFallback(next)).toEqual({ name: 'proxy', must: true, mark: '' })
    expect(next).toContain('fallback: proxy(must)')
    expect(setFallbackRule('routing {\n}\n', 'proxy')).toBe('routing {\n  fallback: proxy\n}\n')
    const empty = 'global {}\n'
    expect(setFallbackRule(empty, 'direct')).toContain('routing {\n  fallback: direct\n}')
    expect(setFallbackRule(text, 'must_rules')).toBe(text)
    const multiline = 'routing {\n  fallback: proxy( must,\n    mark: 0x800 )\n}\n'
    expect(currentFallback(multiline)).toEqual({ name: 'proxy', must: true, mark: '0x800' })
  })
})

describe('规则移动、复制、删除和改写', () => {
  it('改一条时其他行、注释和 CRLF 不动', () => {
    const text = 'routing {\r\n  # keep\r\n  domain(geosite:cn) -> proxy # tail\r\n  dport(443) -> direct\r\n  fallback: direct\r\n}\r\n'
    const rule = parseRoutingRules(text)[0]
    const next = replaceRuleText(text, rule, 'domain(geosite:gfw) -> block')
    expect(next).toBe('routing {\r\n  # keep\r\n  domain(geosite:gfw) -> block # tail\r\n  dport(443) -> direct\r\n  fallback: direct\r\n}\r\n')
  })

  it('移动整行，行尾注释跟着规则走，跨行规则一起移动', () => {
    const text = 'routing {\n  domain(a) -> proxy # A\n  # between\n  domain(\n    geosite:cn\n  ) -> direct # B\n  fallback: direct\n}\n'
    const moved = moveRoutingRuleAt(text, 1, 0)
    expect(moved?.index).toBe(0)
    expect(moved?.text).toBe('routing {\n  domain(\n    geosite:cn\n  ) -> direct # B\n  # between\n  domain(a) -> proxy # A\n  fallback: direct\n}\n')
    const back = moveRoutingRuleAt(moved!.text, 0, 1)
    expect(back?.text).toBe(text)
  })

  it('一行两条不能移动；复制、删除也只动目标整行', () => {
    const oneLine = 'routing {\n  domain(a) -> proxy domain(b) -> direct\n  dport(443) -> direct\n}\n'
    const rules = parseRoutingRules(oneLine)
    expect(canMoveRule(oneLine, rules, 0)).toBe(false)
    const text = 'routing {\n  domain(a) -> proxy # A\n  dport(443) -> direct # B\n  fallback: direct\n}\n'
    const target = parseRoutingRules(text)[0]
    const copied = copyRoutingRule(text, target)!
    expect(copied.text).toBe('routing {\n  domain(a) -> proxy # A\n  domain(a) -> proxy # A\n  dport(443) -> direct # B\n  fallback: direct\n}\n')
    expect(deleteRoutingRule(text, target)).toBe('routing {\n  dport(443) -> direct # B\n  fallback: direct\n}\n')
  })

  it('新增插在最后一条普通规则后，没有规则时插在 fallback 前', () => {
    const text = 'routing {\n  domain(a) -> proxy # A\n  dport(443) -> direct\n  fallback: direct\n}\n'
    const inserted = insertRoutingRule(text, 'domain(geosite:cn) -> block')
    expect(inserted.text).toBe('routing {\n  domain(a) -> proxy # A\n  dport(443) -> direct\n  domain(geosite:cn) -> block\n  fallback: direct\n}\n')
    expect(insertRoutingRule('routing {\n  fallback: direct\n}\n', 'domain(geosite:cn) -> block').text).toBe('routing {\n  domain(geosite:cn) -> block\n  fallback: direct\n}\n')
    expect(parseRuleText('domain(a) -> direct')).not.toBeNull()
    expect(parseRuleText('fallback: direct')).toBeNull()
    expect(parseRuleText('domain(a) -> direct domain(b) -> block')).toBeNull()
  })
})

describe('常用模板', () => {
  it('六个模板的名称说明和顺序照样稿', () => {
    expect(ROUTING_TEMPLATES.map((item) => [item.label, item.description])).toEqual([
      ['绕过中国大陆', '中国的域名和地址直连，其余走代理'],
      ['只代理被屏蔽的网站', '只有 GFW 列表里的域名走代理，其余直连'],
      ['全部走代理', '只有局域网直连'],
      ['全部直连', '不走任何代理'],
      ['只代理指定设备', '填了 MAC 地址的设备走代理，其余直连'],
      ['回国', '中国的域名和地址走代理，其余直连'],
    ])
    expect(ROUTING_TEMPLATES.filter((item) => item.needsGroup).map((item) => item.value)).toEqual(['nonCn', 'gfw', 'global', 'macOnly', 'cnOnly'])
    expect(ROUTING_TEMPLATES.filter((item) => item.needsMac).map((item) => item.value)).toEqual(['macOnly'])
  })

  it('模板生成规则符合现有格式，只代理指定设备不重复中国直连规则', () => {
    const gfw = buildSimpleRouting('gfw', 'proxy')
    expect(gfw).toContain('pname(NetworkManager, systemd-resolved, dnsmasq) -> must_direct')
    expect(gfw).toContain('domain(geosite:gfw) -> proxy')
    expect(gfw).toContain('fallback: direct')
    const nonCn = buildSimpleRouting('nonCn', 'proxy')
    expect(nonCn).toContain('dip(geoip:cn) -> direct')
    expect(nonCn).toContain('domain(geosite:cn) -> direct')
    expect(nonCn).toContain('fallback: proxy')
    const macOnly = buildSimpleRouting('macOnly', 'proxy', ['02:42:ac:11:00:02'])
    expect(macOnly).toContain("mac('02:42:ac:11:00:02') -> proxy")
    expect(macOnly).not.toContain('geosite:cn')
    expect(macOnly).not.toContain('geoip:cn')
    expect(macOnly).toContain('fallback: direct')
    for (const mode of ['gfw', 'nonCn', 'cnOnly', 'global', 'direct', 'macOnly'] as SimpleRoutingMode[]) {
      expect(buildSimpleRouting(mode, 'proxy')).not.toContain('must_proxy')
    }
  })
})
