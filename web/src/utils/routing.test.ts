import { describe, expect, it } from 'vitest'
import { parseRoutingRules } from './daeconf'
import { buildRouting, ROUTING_KINDS, ROUTING_TEMPLATES, routingRules } from './routing'
import { readFallback, readForm, targetsWith } from './rules'

const check = (name: string, value: string) => ROUTING_KINDS.find((kind) => kind.name === name)!.check!(value)

describe('写进草稿前的检查', () => {
  it.each([
    ['domain', ['example.com', 'geosite:google@cn', 'full:a.example.com', '中文.example', 'regex:(?i)^a', 'regex:(?P<name>a)', 'regex:(?i:a)|b{1,3}']],
    ['dip', ['198.51.100.7', '198.51.100.0/24', '2001:db8::/32', 'geoip:cn']],
    ['dport', ['0', '443', '8000-9000', '65535']],
    ['mac', ['02:42:ac:11:00:02', 'AA:bb:CC:dd:EE:ff']],
    ['dscp', ['0', '63', '0x3f']],
  ])('%s 放过对的', (name, values) => values.forEach((value) => expect(check(name, value), value).toBe('')))

  // 这些里面，通配符、空格和坏正则 dae 的校验都会放过
  it.each([
    ['domain', ['*.example.com', 'a b', 'example.com/x', 'https://example.com', 'foo:a', 'geosite:', 'regex:[', 'regex:(?=a)', 'regex:(?<!a)b', 'regex:(a)\\1']],
    ['dip', ['a.example.com', '198.51.100.256', '198.51.100.0/33', '198.51.100.0/', '2001:db8::/129', 'geoip:']],
    ['dport', ['200-100', '65536', '-1', '80,443', 'http']],
    ['mac', ['02-42-ac-11-00-02', '2:42:ac:11:0:2', '0242ac110002']],
    ['dscp', ['64', '-1', 'ef']],
  ])('%s 拦下错的', (name, values) => values.forEach((value) => expect(check(name, value), value).not.toBe('')))
})

describe('其余流量', () => {
  it.each([
    ['routing {\n  domain(a) -> x\n}', { name: 'direct', must: false, mark: '' }],
    ['', { name: 'direct', must: false, mark: '' }],
    ['routing {\n  fallback: a\n  domain(a) -> x\n  fallback: b(must,\n    mark: 0x1)\n}', { name: 'b', must: true, mark: '0x1' }],
    ["routing {\n  fallback: 'a'\n}", { name: "'a'", must: false, mark: '' }],
  ])('%j', (text, outbound) => expect(readFallback(text, routingRules([]))).toEqual(outbound))
})

it('去向选项列出已经不在的分组', () => {
  const set = routingRules(['a'])
  for (const name of [undefined, 'a', 'must_rules']) expect(targetsWith(set, name).map(({ label }) => label)).toEqual(['直连', '拒绝', 'a', '继续往下匹配'])
  expect(targetsWith(set, 'b').at(-1)).toEqual({ value: 'b', label: 'b（没有这个分组）' })
})

describe('常用模板', () => {
  const build = (value: string, macs: string[] = []) => buildRouting(ROUTING_TEMPLATES.find((item) => item.value === value)!, 'proxy', macs).split('\n').slice(2)

  it('每个模板', () => {
    expect(build('bypass-cn')).toEqual(['  dip(geoip:cn) -> direct', '  domain(geosite:cn) -> direct', '  fallback: proxy'])
    expect(build('gfw')).toEqual(['  domain(geosite:gfw) -> proxy', '  fallback: direct'])
    expect(build('proxy')).toEqual(['  fallback: proxy'])
    expect(build('direct')).toEqual(['  fallback: direct'])
    expect(build('device', ['02:42:ac:11:00:02', 'aa:bb:cc:dd:ee:ff'])).toEqual(["  mac('02:42:ac:11:00:02', 'aa:bb:cc:dd:ee:ff') -> proxy", '  fallback: direct'])
    expect(build('back-cn')).toEqual(['  dip(geoip:cn) -> proxy', '  domain(geosite:cn) -> proxy', '  fallback: direct'])
  })

  it('生成的规则都能表单编辑', () => {
    for (const template of ROUTING_TEMPLATES) {
      const text = `routing {\n${buildRouting(template, 'proxy', ['02:42:ac:11:00:02'])}\n}`
      const rules = parseRoutingRules(text).filter((rule) => !rule.isFallback)
      expect(rules.every((rule) => readForm(rule, text.slice(rule.start, rule.end), routingRules([]))), template.label).toBe(true)
      expect(text).toContain('pname(NetworkManager, systemd-resolved, dnsmasq) -> must_direct\n  dip(geoip:private) -> direct')
    }
  })
})
