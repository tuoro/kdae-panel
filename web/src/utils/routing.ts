import { appendToSection, maskComments, parseRoutingRules, type RoutingRule } from './daeconf'
import { formatConditions, formatOutbound, parseConditions, parseOutbound, type Condition, type ConditionKind, type Outbound } from './rules'
import type { UiSelectOption } from '../components/ui/UiSelect.vue'

export type SimpleRoutingMode = 'gfw' | 'nonCn' | 'cnOnly' | 'global' | 'direct' | 'macOnly'

const MAC_ADDRESS = /^(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/
const SAFE = /^[A-Za-z0-9_*@.!%+=/\\^$~-]+$/

function parsePrefix(value: string, prefixes?: string[]): { prefix: string; payload: string } | null {
  const prefix = prefixes?.find((item) => value.startsWith(`${item}:`))
  return prefix ? { prefix, payload: value.slice(prefix.length + 1) } : null
}

function isIPv4(value: string): boolean {
  const parts = value.split('.')
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isIPv6(value: string): boolean {
  if (!value.includes(':') || /[^0-9A-Fa-f:.]/.test(value)) return false
  try { new URL(`http://[${value}]/`); return true } catch { return false }
}

function isIP(value: string): boolean {
  return isIPv4(value) || isIPv6(value)
}

function checkIP(value: string): string {
  const [address, prefix, extra] = value.split('/')
  if (extra !== undefined || !isIP(address)) return '请输入 IP 或网段，例如 198.51.100.10 或 198.51.100.0/24'
  if (prefix !== undefined) {
    const max = isIPv4(address) ? 32 : 128
    if (!/^\d+$/.test(prefix) || Number(prefix) > max) return '网段的前缀长度不正确'
  }
  return ''
}

function checkRegex(pattern: string): string {
  if (!pattern) return '正则不能为空'
  if (/\(\?<?[=!]/.test(pattern)) return 'RE2 不支持前后查找'
  if (/\\[1-9]|\\k</.test(pattern)) return 'RE2 不支持反向引用'
  let js = pattern
    .replace(/\(\?[imsU-]+\)/g, '')
    .replace(/\(\?[imsU-]+:/g, '(?:')
    .replace(/\(\?P</g, '(?<')
  try { new RegExp(js, 'u') } catch {
    try { new RegExp(js) } catch { return '正则写法不正确' }
  }
  return ''
}

function checkDomain(value: string): string {
  if (/\s/.test(value)) return '域名不能包含空格'
  const prefixed = parsePrefix(value, ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext', 'domain', 'contains'])
  const payload = prefixed ? prefixed.payload : value
  if (!payload) return '请输入域名或前缀值'
  if (prefixed?.prefix === 'regex') return checkRegex(payload)
  if (payload.includes('*')) return '域名不支持通配符，直接写域名会连子域名一起匹配'
  return ''
}

function checkPort(value: string): string {
  const match = /^(\d+)(?:-(\d+))?$/.exec(value)
  if (!match) return '请输入端口或范围，例如 443、8000-9000'
  const start = Number(match[1])
  const end = Number(match[2] ?? match[1])
  if (start > 65535 || end > 65535) return '端口需要在 0 到 65535 之间'
  if (match[2] !== undefined && start > end) return '端口范围的开始不能大于结束'
  return ''
}

function checkIPValue(value: string): string {
  const prefixed = parsePrefix(value, ['geoip', 'ext'])
  if (prefixed) return prefixed.payload.trim() ? '' : '请输入 geoip 或 ext 后面的名称'
  return checkIP(value)
}

function checkDscp(value: string): string {
  const parsed = /^0x[0-9a-f]+$/i.test(value) ? Number.parseInt(value.slice(2), 16) : (/^\d+$/.test(value) ? Number(value) : NaN)
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 63 ? '' : 'DSCP 需要是 0 到 63 的数'
}

export const ROUTING_KINDS: ConditionKind[] = [
  { name: 'domain', label: '域名', hint: '每行一个。直接写域名会连子域名一起匹配，也可以用 geosite:、full:、keyword:、regex:。', prefixes: ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext', 'domain', 'contains'], check: checkDomain },
  { name: 'dip', alias: 'ip', label: '目标地址', hint: '每行一个 IP 或网段，也可以用 geoip:，例如 geoip:cn。', prefixes: ['geoip', 'ext'], check: checkIPValue },
  { name: 'dport', alias: 'port', label: '目标端口', hint: '每行一个端口或范围，例如 443、8000-9000。', check: checkPort },
  { name: 'sip', label: '来源地址', hint: '每行一个 IP 或网段。', prefixes: ['geoip', 'ext'], check: checkIPValue },
  { name: 'sport', label: '来源端口', hint: '每行一个端口或范围。', check: checkPort },
  { name: 'mac', label: '来源设备', hint: '每行一个 MAC 地址，例如 02:42:ac:11:00:02。', check: (value) => MAC_ADDRESS.test(value) ? '' : '请输入正确的 MAC 地址，例如 02:42:ac:11:00:02' },
  { name: 'pname', label: '进程', hint: '每行一个进程名，只对这台机器自己的程序有效。', check: (value) => value && !/\s/.test(value) ? '' : '请输入一个进程名，不能包含空格' },
  { name: 'l4proto', label: '协议', hint: 'TCP、UDP', options: [{ value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }], check: (value) => ['tcp', 'udp'].includes(value.toLowerCase()) ? '' : '协议只能是 TCP 或 UDP' },
  { name: 'ipversion', label: 'IP 版本', hint: 'IPv4、IPv6', options: [{ value: '4', label: 'IPv4' }, { value: '6', label: 'IPv6' }], check: (value) => ['4', '6'].includes(value) ? '' : 'IP 版本只能是 IPv4 或 IPv6' },
  { name: 'dscp', label: 'DSCP', hint: '每行一个 0 到 63 的数。', check: checkDscp },
]

export interface RoutingTemplate {
  value: SimpleRoutingMode
  label: string
  description: string
  needsGroup: boolean
  needsMac?: boolean
}

export const ROUTING_TEMPLATES: RoutingTemplate[] = [
  { value: 'nonCn', label: '绕过中国大陆', description: '中国的域名和地址直连，其余走代理', needsGroup: true },
  { value: 'gfw', label: '只代理被屏蔽的网站', description: '只有 GFW 列表里的域名走代理，其余直连', needsGroup: true },
  { value: 'global', label: '全部走代理', description: '只有局域网直连', needsGroup: true },
  { value: 'direct', label: '全部直连', description: '不走任何代理', needsGroup: false },
  { value: 'macOnly', label: '只代理指定设备', description: '填了 MAC 地址的设备走代理，其余直连', needsGroup: true, needsMac: true },
  { value: 'cnOnly', label: '回国', description: '中国的域名和地址走代理，其余直连', needsGroup: true },
]

export const MAC_ADDRESS_REGEX = MAC_ADDRESS

function ruleLine(conditions: Condition[], outbound: Outbound): string {
  return `${formatConditions(conditions, ROUTING_KINDS)} -> ${formatOutbound(outbound)}`
}

function plainRule(condition: Condition, outbound: string): string {
  return ruleLine([condition], { name: outbound, must: false, mark: '' })
}

/** 生成可直接放进 routing 大括号内的常用模板。 */
export function buildSimpleRouting(mode: SimpleRoutingMode, group: string, macs: string[] = []): string {
  const lines = [
    '  pname(NetworkManager, systemd-resolved, dnsmasq) -> must_direct',
    '  dip(geoip:private) -> direct',
  ]
  switch (mode) {
    case 'gfw':
      lines.push(`  ${plainRule({ name: 'domain', not: false, values: ['geosite:gfw'] }, group)}`, '  fallback: direct')
      break
    case 'nonCn':
      lines.push('  dip(geoip:cn) -> direct', '  domain(geosite:cn) -> direct', `  fallback: ${group}`)
      break
    case 'cnOnly':
      lines.push(`  dip(geoip:cn) -> ${group}`, `  domain(geosite:cn) -> ${group}`, '  fallback: direct')
      break
    case 'global':
      lines.push(`  fallback: ${group}`)
      break
    case 'direct':
      lines.push('  fallback: direct')
      break
    case 'macOnly':
      if (macs.length) lines.push(`  ${plainRule({ name: 'mac', not: false, values: macs }, group)}`)
      lines.push('  fallback: direct')
      break
  }
  return lines.join('\n')
}

export interface RuleDisplay {
  parsed: boolean
  conditions: Condition[]
  conditionText: string
  outbound: Outbound | null
  outboundText: string
  outboundNotes: string[]
  raw: string
}

export function formatConditionValues(values: string[], kind?: ConditionKind): string {
  const labels = values.map((value) => kind?.options?.find((option) => option.value.toLowerCase() === value.toLowerCase())?.label ?? value)
  return labels.length > 3 ? `${labels.slice(0, 3).join('、')} 等 ${labels.length} 项` : labels.join('、')
}

export function conditionDisplayText(conditions: Condition[], kinds: ConditionKind[]): string {
  return conditions.map((condition) => {
    const kind = kinds.find((item) => item.name === condition.name)
    return `${kind?.label ?? condition.name}${condition.not ? '不是 ' : ' '}${formatConditionValues(condition.values, kind)}`
  }).join(' 且 ')
}

export function outboundLabel(name: string): string {
  if (name === 'direct') return '直连'
  if (name === 'block') return '拒绝'
  if (name === 'must_rules') return '继续往下匹配'
  return name
}

export function outboundNotes(outbound: Outbound): string[] {
  const notes: string[] = []
  if (outbound.must && outbound.name !== 'must_rules') notes.push('不接管 DNS')
  if (outbound.mark) notes.push(`标记 ${outbound.mark}`)
  return notes
}

export function ruleDisplay(rule: RoutingRule, text: string): RuleDisplay {
  const raw = text.slice(rule.start, rule.end).trim()
  const rawWhole = text.slice(rule.lineStart, rule.lineEnd).trim()
  const middleComment = maskComments(raw) !== raw
  const conditions = middleComment ? null : parseConditions(rule.match, ROUTING_KINDS)
  const outbound = parseOutbound(rule.outbound)
  if (!conditions || !outbound) {
    return { parsed: false, conditions: [], conditionText: rawWhole, outbound, outboundText: outbound ? outboundLabel(outbound.name) : rule.outbound, outboundNotes: outbound ? outboundNotes(outbound) : [], raw: rawWhole }
  }
  return {
    parsed: true, conditions, conditionText: conditionDisplayText(conditions, ROUTING_KINDS),
    outbound, outboundText: outboundLabel(outbound.name), outboundNotes: outboundNotes(outbound), raw,
  }
}

export function ruleRawText(text: string, rule: RoutingRule): string {
  return text.slice(rule.start, rule.end).trim()
}

export function formatRuleText(conditions: Condition[], outbound: Outbound): string {
  return ruleLine(conditions, outbound)
}

export function parseRuleText(raw: string): RoutingRule | null {
  const normalized = raw.trim()
  if (!normalized) return null
  const wrapped = `routing {\n${normalized}\n}\n`
  const rules = parseRoutingRules(wrapped)
  if (rules.length !== 1 || rules[0].isFallback) return null
  if (arrowCount(maskComments(normalized)) !== 1) return null
  return rules[0]
}

export function replaceRuleText(text: string, rule: RoutingRule, next: string): string {
  return text.slice(0, rule.start) + next + text.slice(rule.end)
}

function lineBlockEnd(text: string, lineEnd: number): number {
  return text[lineEnd] === '\n' ? lineEnd + 1 : lineEnd
}

function lineBlock(text: string, rule: RoutingRule): { start: number; end: number } {
  let end = lineBlockEnd(text, rule.lineEnd)
  // lineEnd 指向行尾换行符；行首缩进从 lineStart 开始。
  return { start: rule.lineStart, end }
}

function arrowCount(text: string): number {
  let count = 0
  let quote = ''
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quote) {
      if (char === '\\' && text[index + 1] === quote) index += 1
      else if (char === quote) quote = ''
    } else if (char === "'" || char === '"') quote = char
    else if (char === '-' && text[index + 1] === '>') { count += 1; index += 1 }
  }
  return count
}

export function canMoveRule(text: string, rules: RoutingRule[], index: number): boolean {
  const rule = rules[index]
  if (!rule) return false
  if (rules.some((other, otherIndex) => otherIndex !== index && (other.lineStart === rule.lineStart || other.lineEnd === rule.lineEnd || (other.lineStart < rule.lineEnd && other.lineEnd > rule.lineStart)))) return false
  const rawLines = text.slice(rule.lineStart, rule.lineEnd)
  if (arrowCount(maskComments(rawLines)) > 1) return false
  if (rule.isFallback && (rawLines.includes('->') || /\b(?!fallback\b)[A-Za-z_][\w-]*\s*:/.test(rawLines))) return false
  return true
}

function swapRuleBlocks(text: string, left: RoutingRule, right: RoutingRule): string | null {
  const a = lineBlock(text, left)
  const b = lineBlock(text, right)
  const first = a.start <= b.start ? a : b
  const second = a.start <= b.start ? b : a
  if (first.end > second.start) return null
  return text.slice(0, first.start) + text.slice(second.start, second.end) + text.slice(first.end, second.start) + text.slice(first.start, first.end) + text.slice(second.end)
}

export interface MoveResult { text: string; index: number }

export function moveRoutingRuleAt(text: string, from: number, to: number): MoveResult | null {
  let currentText = text
  let rules = parseRoutingRules(currentText)
  let index = from
  const normal = rules.filter((rule) => !rule.isFallback)
  if (from < 0 || from >= normal.length || to < 0 || to >= normal.length || from === to) return null
  const direction = to > from ? 1 : -1
  while (index !== to) {
    const next = index + direction
    const normalNow = rules.filter((rule) => !rule.isFallback)
    if (!canMoveRule(currentText, normalNow, index) || !canMoveRule(currentText, normalNow, next)) return null
    const swapped = swapRuleBlocks(currentText, normalNow[index], normalNow[next])
    if (!swapped) return null
    currentText = swapped
    rules = parseRoutingRules(currentText)
    index = next
  }
  return { text: currentText, index: to }
}

export function copyRoutingRule(text: string, rule: RoutingRule): { text: string; lineStart: number } | null {
  const rules = parseRoutingRules(text)
  const index = rules.findIndex((candidate) => candidate.start === rule.start && candidate.end === rule.end)
  if (index < 0) return null
  const block = lineBlock(text, rule)
  const source = text.slice(block.start, block.end)
  const newline = text.includes('\r\n') ? '\r\n' : '\n'
  const insertion = source.endsWith('\n') ? source : source + newline
  const next = text.slice(0, block.end) + (text.slice(0, block.end).endsWith('\n') ? '' : newline) + insertion + text.slice(block.end)
  return { text: next, lineStart: block.end + (text.slice(0, block.end).endsWith('\n') ? 0 : newline.length) }
}

export function deleteRoutingRule(text: string, rule: RoutingRule): string {
  const block = lineBlock(text, rule)
  return text.slice(0, block.start) + text.slice(block.end)
}

export function setFallbackRule(text: string, name: string): string {
  if (name === 'must_rules') return text
  const rules = parseRoutingRules(text)
  const fallback = rules.filter((rule) => rule.isFallback).at(-1)
  const existing = fallback ? parseOutbound(fallback.outbound) : null
  const outbound: Outbound = { name, must: Boolean(existing?.must && name !== 'must_rules'), mark: existing?.mark ?? '' }
  const content = `fallback: ${formatOutbound(outbound)}`
  return fallback ? replaceRuleText(text, fallback, content) : appendToSection(text, 'routing', [content])
}

export function currentFallback(text: string): Outbound {
  const fallback = parseRoutingRules(text).filter((rule) => rule.isFallback).at(-1)
  return (fallback && parseOutbound(fallback.outbound)) || { name: 'direct', must: false, mark: '' }
}

export function insertRoutingRule(text: string, ruleContent: string): { text: string; lineStart: number } {
  const rules = parseRoutingRules(text)
  const normal = rules.filter((rule) => !rule.isFallback)
  const fallback = rules.filter((rule) => rule.isFallback).at(-1)
  const newline = text.includes('\r\n') ? '\r\n' : '\n'
  const indent = rules.length ? /^[ \t]*/.exec(text.slice(rules[0].lineStart, rules[0].lineEnd))?.[0] || '  ' : '  '
  const line = `${indent}${ruleContent}${newline}`
  const target = normal.at(-1) ? lineBlockEnd(text, normal.at(-1)!.lineEnd) : fallback ? fallback.lineStart : null
  if (target !== null) return { text: text.slice(0, target) + (normal.at(-1) && target === text.length && !text.endsWith('\n') ? newline : '') + line + text.slice(target), lineStart: target }
  const next = appendToSection(text, 'routing', [ruleContent], indent)
  return { text: next, lineStart: next.lastIndexOf(ruleContent) }
}

export function findRuleIndex(text: string, lineStart: number): number {
  const rules = parseRoutingRules(text).filter((rule) => !rule.isFallback)
  return rules.findIndex((rule) => rule.lineStart === lineStart)
}

export function parseRuleForEditor(raw: string): { conditions: Condition[]; outbound: Outbound } | null {
  const rule = parseRuleText(raw)
  if (!rule) return null
  const conditions = parseConditions(rule.match, ROUTING_KINDS)
  const outbound = parseOutbound(rule.outbound)
  return conditions && outbound ? { conditions, outbound } : null
}
