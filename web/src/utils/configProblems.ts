import { findGroupClash, findPathSection, parseRoutingRules, parseSection } from './daeconf'
import { checkRegex, checkDomain, DNS_DOMAIN_PREFIXES, DOMAIN_PREFIXES } from './checks'
import {
  checkBind, checkDNSRule, checkFixedDomain, checkFixedTTL, checkUpstreamUrl, DNS_RESPONSE_PATH, DNS_REQUEST_PATH,
  DNS_SETTING_FIELDS, readDNSSettings, readFixedTTLs, readUpstreams, readDNSRules,
} from './dns'
import { parseConditions, parseOutbound } from './rules'
import { ROUTING_KINDS } from './routing'

export interface ConfigProblem { line: number; reason: string }
const lineAt = (text: string, offset: number) => text.slice(0, offset).split('\n').length

/** 校验会放过、但 dae 启动或重载时会失败的已确认问题；读不懂的写法一律放行。 */
export function findConfigProblem(text: string): ConfigProblem | null {
  const problems: ConfigProblem[] = []
  const add = (line: number, reason: string) => problems.push({ line, reason })
  const group = findGroupClash(text)
  if (group) add(group.line, group.reason)

  const upstreamSection = findPathSection(text, ['dns', 'upstream'])
  if (upstreamSection) {
    for (const entry of parseSection(text, upstreamSection).entries) {
      const line = lineAt(text, entry.lineStart)
      if (!entry.tag) add(line, '上游没有名字')
      else if (checkUpstreamUrl(entry.value)) add(line, `上游「${entry.tag}」的地址不对：${checkUpstreamUrl(entry.value)}`)
    }
  }
  const settings = readDNSSettings(text)
  for (const field of DNS_SETTING_FIELDS.values()) {
    const item = settings.items.get(field.key)
    if (!item || item.value === null) continue
    const reason = field.check?.(item.value) ?? ''
    if (reason) add(item.line, `${field.label}：${reason}`)
  }
  for (const item of readFixedTTLs(text)) {
    const badDomain = checkFixedDomain(item.domain)
    const badTTL = checkFixedTTL(item.ttl)
    if (badDomain) add(item.line, `固定缓存时间的域名不对：${badDomain}`)
    else if (badTTL) add(item.line, `固定缓存时间「${item.domain}」的秒数不对：${badTTL}`)
  }
  const upstreams = readUpstreams(text).map((item) => item.name)
  for (const kind of ['request', 'response'] as const) {
    const path = kind === 'request' ? DNS_REQUEST_PATH : DNS_RESPONSE_PATH
    const section = findPathSection(text, path)
    if (!section) continue
    const { rules, fallback } = readDNSRules(text, kind)
    if (!fallback) add(lineAt(text, section.nameStart), `${kind === 'request' ? '请求' : '应答'}规则写了就必须有 fallback`)
    for (const rule of rules) {
      const line = lineAt(text, rule.start)
      if (rule.isFallback) {
        const outbound = parseOutbound(rule.outbound)
        if (outbound?.must || outbound?.mark) add(line, 'DNS 规则的 fallback 不能带 must 或 mark')
        if (outbound?.name === 'must_rules') add(line, 'DNS 规则的 fallback 不能是 must_rules')
        continue
      }
      const reason = checkDNSRule(rule, kind, upstreams)
      if (reason) add(line, reason)
    }
  }
  const routing = parseRoutingRules(text)
  for (const rule of routing) {
    if (rule.isFallback) continue
    const conditions = parseConditions(rule.match, ROUTING_KINDS)
    if (!conditions) continue
    let reason = ''
    for (const condition of conditions) {
      const kind = ROUTING_KINDS.find((item) => item.name === condition.name)
      for (const value of condition.values) {
        reason = kind?.check?.(value) ?? ''
        if (reason) break
      }
      if (reason) break
    }
    if (reason) add(lineAt(text, rule.start), reason)
  }
  return problems.sort((a, b) => a.line - b.line)[0] ?? findGroupClash(text)
}

export function checkRoutingRegex(value: string): string {
  return checkRegex(value) || checkDomain(value, DOMAIN_PREFIXES) || checkDomain(value, DNS_DOMAIN_PREFIXES)
}
