import { appendToSection, findPathSection, parseRoutingRules, parseSection, quote, removeLine, replaceLine, setFallback, type RoutingRule } from './daeconf'
import { checkAddress, checkDomain, checkRegex, DNS_DOMAIN_PREFIXES } from './checks'
import { readGlobal, setGlobal, type GlobalField } from './global'
import { describeConditions, formatOutbound, parseConditions, parseOutbound, readForm, type Condition, type ConditionKind } from './rules'
import type { UiSelectOption } from '../components/ui/UiSelect.vue'

export const DNS_REQUEST_PATH = ['dns', 'routing', 'request'] as const
export const DNS_RESPONSE_PATH = ['dns', 'routing', 'response'] as const

const integer = (min: number, max = 2147483647) => (value: string) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max ? '' : `要填 ${min} 到 ${max} 的整数`

export const checkBind = (value: string): string => {
  if (value !== value.trim() || value.includes(' ')) return '监听地址前后不能有空格'
  const match = /^(?:(udp|tcp|tcp\+udp):\/\/)?(.*)$/.exec(value) ?? []
  const scheme = match[1]
  const rest = match[2] ?? ''
  if (!scheme && value.includes('://')) return '监听地址只支持 udp://、tcp://、tcp+udp://'
  const close = rest.startsWith('[') ? rest.indexOf(']') : -1
  const colon = close >= 0 ? rest.indexOf(':', close) : rest.lastIndexOf(':')
  if (colon < 0) return '监听地址必须有端口'
  const host = rest.slice(0, colon).replace(/^\[|\]$/g, '')
  const port = rest.slice(colon + 1)
  if (rest.startsWith('[') && close < 0) return 'IPv6 监听地址要写成 [地址]:端口'
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) return '监听端口要在 1 到 65535 之间'
  if (host && /[\[\]]/.test(host)) return '监听地址写法不对'
  return ''
}

const DNS_SCHEMES = new Set(['udp', 'tcp', 'tcp+udp', 'udp+tcp', 'tls', 'quic', 'https', 'h3', 'http3'])

export function checkUpstreamUrl(value: string): string {
  if (value !== value.trim() || /\s/.test(value)) return '地址前后和中间不能有空格'
  const match = /^([A-Za-z0-9+.-]+):\/\/(.*)$/.exec(value)
  if (!match) return '地址要以 udp://、tcp://、tcp+udp://、tls://、quic://、https://、h3:// 开头'
  if (!DNS_SCHEMES.has(match[1].toLowerCase())) return `不支持 ${match[1]}:// 这种协议`
  const rest = match[2]
  const hostPort = rest.split('/')[0].split('?')[0]
  if (!hostPort) return '地址里没有主机名'
  let host = hostPort
  let port = ''
  if (hostPort.startsWith('[')) {
    const close = hostPort.indexOf(']')
    if (close < 0) return 'IPv6 地址要加方括号'
    host = hostPort.slice(0, close + 1)
    const after = hostPort.slice(close + 1)
    if (after && !after.startsWith(':')) return 'IPv6 地址要加方括号'
    if (after) port = after.slice(1)
  } else {
    const colon = hostPort.lastIndexOf(':')
    if (colon >= 0) { host = hostPort.slice(0, colon); port = hostPort.slice(colon + 1) }
  }
  if (!host) return '地址里没有主机名'
  if (host.includes(':') && !(host.startsWith('[') && host.endsWith(']'))) return 'IPv6 地址要加方括号'
  if (port && (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)) return '端口要在 1 到 65535 之间'
  return ''
}

export function checkUpstreamName(name: string): string {
  if (!name.trim()) return '上游名称不能为空'
  if (/\s/.test(name)) return '上游名称不能有空格'
  return ''
}

const dnsField = (key: string, label: string, description: string, extra: Partial<GlobalField>): GlobalField => ({ key, label, description, kind: 'text', ...extra })

export const DNS_SETTING_FIELDS = new Map<string, GlobalField>([
  ['ipversion_prefer', dnsField('ipversion_prefer', 'IP 版本偏好', '一个域名同时有 IPv4 和 IPv6 时，只回答选中的那种。', {
    kind: 'select', defaultValue: '0', options: [{ value: '0', label: '都回答', description: '都回答' }, { value: '4', label: '只回答 IPv4', description: '只回答 IPv4' }, { value: '6', label: '只回答 IPv6', description: '只回答 IPv6' }],
    check: (value) => ['0', '4', '6'].includes(value) ? '' : '只能选 0、4 或 6',
  })],
  ['optimistic_cache', dnsField('optimistic_cache', '乐观缓存', '缓存过期后先回答旧结果，同时在后台刷新。', { kind: 'switch', defaultValue: 'true' })],
  ['optimistic_cache_ttl', dnsField('optimistic_cache_ttl', '旧结果能用多久', '过期超过这么多秒就不再用，0 表示不限。', { kind: 'number', defaultValue: '60', check: integer(0) })],
  ['optimistic_stale_reply_ttl', dnsField('optimistic_stale_reply_ttl', '旧结果让设备记多久', '回答旧结果时，告诉设备过这么多秒再来问，0 表示用原来的时间。', { kind: 'number', defaultValue: '30', check: integer(0) })],
  ['max_cache_size', dnsField('max_cache_size', '缓存上限', '0 表示不限制。', { kind: 'number', defaultValue: '65536', check: integer(0) })],
  ['bind', dnsField('bind', '监听地址', '另开一个端口提供 DNS，不填就不开。', { placeholder: '例如 udp://198.51.100.1:5353', check: checkBind })],
])

export function readDNSSettings(text: string) {
  return readGlobal(text, 'dns', DNS_SETTING_FIELDS)
}

export function setDNSSetting(text: string, key: string, value: string | null): string {
  return setGlobal(text, key, value, 'dns', DNS_SETTING_FIELDS)
}

export interface DNSUpstream { name: string; url: string; line: number; start: number; end: number }

export function readUpstreams(text: string): DNSUpstream[] {
  const section = findPathSection(text, ['dns', 'upstream'])
  if (!section) return []
  return parseSection(text, section).entries.filter((entry) => entry.tag).map((entry) => ({
    name: entry.tag!, url: entry.value, start: entry.lineStart, end: entry.lineEnd, line: text.slice(0, entry.lineStart).split('\n').length,
  }))
}

export function writeUpstream(text: string, original: string | null, name: string, url: string): string {
  let next = original && original !== name ? renameUpstream(text, original, name) : text
  const line = `${name}: ${quote(url)}`
  const section = findPathSection(next, ['dns', 'upstream'])
  const entries = section ? parseSection(next, section).entries.filter((entry) => entry.tag === name) : []
  if (entries.length) {
    for (const entry of [...entries].sort((a, b) => b.lineStart - a.lineStart)) next = replaceLine(next, entry.lineStart, entry.lineEnd, line)
    return next
  }
  return appendToSection(next, ['dns', 'upstream'], [line])
}

export function removeUpstream(text: string, name: string): string {
  let next = text
  const entries = readUpstreams(text).filter((entry) => entry.name === name).sort((a, b) => b.start - a.start)
  for (const entry of entries) next = removeLine(next, entry.start, entry.end)
  return next
}

export function upstreamUsage(text: string, name: string): number {
  let count = 0
  for (const path of [DNS_REQUEST_PATH, DNS_RESPONSE_PATH]) {
    for (const rule of parseRoutingRules(text, path)) {
      const outbound = parseOutbound(rule.outbound)
      if (outbound?.name === name) count += 1
      if (path === DNS_RESPONSE_PATH) {
        const conditions = parseConditions(rule.match, [...DNS_RESPONSE_BASE_KINDS, upstreamKind([{ value: name, label: name }])])
        if (conditions?.some((condition) => condition.name === 'upstream' && condition.values.includes(name))) count += 1
      }
    }
  }
  return count
}

export function checkFixedDomain(domain: string): string {
  return /^[A-Za-z_][A-Za-z0-9_.-]*$/.test(domain) ? '' : '域名只能由英文字母、数字、_、-、. 组成，且不能以数字、* 或中文开头'
}

export const checkFixedTTL = (value: string, existing = false): string => {
  if (!/^\d+$/.test(value)) return '秒数要填整数'
  const n = Number(value)
  if (existing && n === 0) return ''
  return n >= 1 && n <= 2147483647 ? '' : '秒数要在 1 到 2147483647 之间'
}

export interface FixedTTL { domain: string; ttl: string; start: number; end: number; line: number }

export function readFixedTTLs(text: string): FixedTTL[] {
  const section = findPathSection(text, ['dns', 'fixed_domain_ttl'])
  if (!section) return []
  return parseSection(text, section).entries.filter((entry) => entry.tag).map((entry) => ({
    domain: entry.tag!, ttl: entry.value, start: entry.lineStart, end: entry.lineEnd, line: text.slice(0, entry.lineStart).split('\n').length,
  }))
}

export function setFixedTTL(text: string, original: string | null, domain: string, ttl: string): string {
  let next = original && original !== domain ? renameFixedTTL(text, original, domain) : text
  const section = findPathSection(next, ['dns', 'fixed_domain_ttl'])
  const entries = section ? parseSection(next, section).entries.filter((entry) => entry.tag === domain) : []
  if (entries.length) {
    for (const entry of [...entries].sort((a, b) => b.lineStart - a.lineStart)) next = replaceLine(next, entry.lineStart, entry.lineEnd, `${domain}: ${ttl}`)
    return next
  }
  return appendToSection(next, ['dns', 'fixed_domain_ttl'], [`${domain}: ${ttl}`])
}

function renameFixedTTL(text: string, old: string, next: string): string {
  return text.replace(new RegExp(`(^\\s*)${old}(\\s*:)`, 'gm'), `$1${next}$2`)
}

export function removeFixedTTL(text: string, domain: string): string {
  let next = text
  for (const entry of readFixedTTLs(text).filter((item) => item.domain === domain).sort((a, b) => b.start - a.start)) next = removeLine(next, entry.start, entry.end)
  return next
}

function checkType(value: string): string {
  return /^[A-Za-z0-9_-]+$/.test(value) ? '' : '查询类型要写成 A、AAAA、HTTPS 或数字'
}

function checkNonEmpty(value: string): string {
  return value.trim() ? '' : '这里还没有填'
}

function checkNodeName(value: string): string {
  return checkNonEmpty(value) || (value.includes('*') ? '' : '')
}

export const DNS_QNAME_KIND: ConditionKind = {
  name: 'qname', label: '域名', hint: '每行一个。直接写域名会连子域名一起匹配，也可以用 geosite:、full:、keyword:、regex:。',
  prefixes: [...DNS_DOMAIN_PREFIXES],
  check: (value) => checkDomain(value, DNS_DOMAIN_PREFIXES),
  display: (value) => value.startsWith('suffix:') ? value.slice(7) : value,
  store: (value) => /^(?:geosite|full|keyword|regex|suffix|ext):/.test(value) ? value : `suffix:${value}`,
}
const QTYPE_KIND: ConditionKind = { name: 'qtype', label: '查询类型', hint: '每行一个，例如 A、AAAA、HTTPS，也可以写数字。', check: checkType }
const IP_KIND: ConditionKind = { name: 'ip', label: '结果地址', hint: '每行一个 IP 或网段，也可以用 geoip:，例如 geoip:cn。', prefixes: ['geoip', 'ext'], check: checkAddress }
const upstreamKind = (options: readonly UiSelectOption[]): ConditionKind => ({ name: 'upstream', label: '上游', hint: '用下拉，选项是全部上游', options: [...options], check: (value) => options.some((option) => option.value === value) ? '' : '选一个上游' })
const NODE_PREFIXES = ['name', 'name_keyword', 'name_regex', 'link_keyword', 'link_regex']
const SUBNODE_PREFIXES = ['subtag', 'subtag_regex', ...NODE_PREFIXES]
const SUB_PREFIXES = ['tag', 'tag_regex', 'link_keyword', 'link_regex']
const nodeKind = (name: string, label: string, hint: string, prefixes: string[]): ConditionKind => ({ name, label, hint, prefixes, check: checkNodeName })
export const DNS_REQUEST_BASE_KINDS: readonly ConditionKind[] = [
  DNS_QNAME_KIND, QTYPE_KIND,
  nodeKind('node', '节点地址', '每行一个节点名称，dae 解析节点地址时用。也可以用 name_keyword:、name_regex:，全部节点写 name_regex:.。', NODE_PREFIXES),
  nodeKind('subnode', '订阅里的节点', '每行一个订阅标签，先于「节点地址」判断。也可以用 name_keyword:、subtag_regex:。', SUBNODE_PREFIXES),
  nodeKind('sub', '订阅链接', '每行一个订阅标签，dae 拉取订阅时用。全部订阅写 tag_regex:.。', SUB_PREFIXES),
]
export const DNS_RESPONSE_BASE_KINDS: readonly ConditionKind[] = [DNS_QNAME_KIND, QTYPE_KIND, IP_KIND]
export const DNS_INTERNAL_FUNCTIONS = ['node', 'subnode', 'sub'] as const

export function dnsRequestKinds(upstreams: readonly string[]): ConditionKind[] {
  return [...DNS_REQUEST_BASE_KINDS]
}
export function dnsResponseKinds(upstreams: readonly string[]): ConditionKind[] {
  return [...DNS_RESPONSE_BASE_KINDS, upstreamKind(upstreams.map((name) => ({ value: name, label: name })))]
}

export function dnsOutboundOptions(upstreams: readonly string[], kind: 'request' | 'response'): UiSelectOption[] {
  const names = upstreams.map((name) => ({ value: name, label: name }))
  return kind === 'request'
    ? [...names, { value: 'asis', label: '原来的服务器' }, { value: 'reject', label: '拒绝' }]
    : [{ value: 'accept', label: '采用' }, ...names, { value: 'reject', label: '拒绝' }]
}

export function dnsFallbackOptions(upstreams: readonly string[], kind: 'request' | 'response'): UiSelectOption[] {
  return dnsOutboundOptions(upstreams, kind)
}

export function readDNSRules(text: string, kind: 'request' | 'response') {
  const path = kind === 'request' ? DNS_REQUEST_PATH : DNS_RESPONSE_PATH
  const rules = parseRoutingRules(text, path)
  return { rules, fallback: rules.findLast((rule) => rule.isFallback) }
}

export function addDNSRule(text: string, kind: 'request' | 'response', raw: string): string {
  const path = kind === 'request' ? DNS_REQUEST_PATH : DNS_RESPONSE_PATH
  let next = appendToSection(text, path, [raw])
  const rules = parseRoutingRules(next, path)
  if (!rules.some((rule) => rule.isFallback)) next = setFallback(next, kind === 'request' ? 'asis' : 'accept', path)
  return next
}

export function setDNSFallback(text: string, kind: 'request' | 'response', outbound: string): string {
  return setFallback(text, outbound, kind === 'request' ? DNS_REQUEST_PATH : DNS_RESPONSE_PATH)
}

export function checkDNSRule(rule: RoutingRule, kind: 'request' | 'response', upstreams: readonly string[]): string {
  if (/\b(?:node|subnode|sub)\s*\(\s*\)/.test(rule.match)) return '节点、订阅和订阅节点的括号不能为空'
  const kinds = kind === 'request' ? DNS_REQUEST_BASE_KINDS : dnsResponseKinds(upstreams)
  const conditions = parseConditions(rule.match, kinds)
  if (!conditions) return ''
  const names = conditions.map((condition) => condition.name)
  const internal = names.filter((name) => (DNS_INTERNAL_FUNCTIONS as readonly string[]).includes(name))
  if (internal.length) {
    if (new Set(names).size > 1 || internal.some((name) => !upstreams.includes(parseOutbound(rule.outbound)?.name ?? ''))) return '节点、订阅和订阅节点的去向只能是上游，也不能和其他条件写在一起'
    for (const condition of conditions) {
      if (condition.values.length === 0 || condition.values.some((value) => !value.trim())) return '节点、订阅和订阅节点的括号不能为空'
    }
  }
  for (const condition of conditions) {
    const kindDef = kinds.find((item) => item.name === condition.name)
    for (const value of condition.values) {
      const reason = kindDef?.check?.(value) ?? ''
      if (reason) return reason
    }
  }
  return ''
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function renameUpstream(text: string, old: string, next: string): string {
  let result = text
  for (const entry of readUpstreams(text).filter((item) => item.name === old).sort((a, b) => b.start - a.start)) {
    const raw = result.slice(entry.start, entry.end)
    const renamed = raw.replace(new RegExp(`^(\\s*)${escapeRe(old)}(\\s*:)`), `$1${next}$2`)
    result = result.slice(0, entry.start) + renamed + result.slice(entry.end)
  }
  for (const path of [DNS_REQUEST_PATH, DNS_RESPONSE_PATH]) {
    const rules = parseRoutingRules(result, path)
    const edits: { start: number; end: number; raw: string }[] = []
    for (const rule of rules) {
      let raw = result.slice(rule.start, rule.end)
      const replaced = raw.replace(new RegExp(`upstream\\s*\\(\\s*['"]?${escapeRe(old)}['"]?\\s*\\)`, 'g'), `upstream(${next})`)
      const outbound = parseOutbound(rule.outbound)
      if (outbound?.name === old && replaced.lastIndexOf(rule.outbound) >= 0) {
        const index = replaced.lastIndexOf(rule.outbound)
        raw = replaced.slice(0, index) + formatOutbound({ ...outbound, name: next }) + replaced.slice(index + rule.outbound.length)
      } else raw = replaced
      if (raw !== result.slice(rule.start, rule.end)) edits.push({ start: rule.start, end: rule.end, raw })
    }
    for (const edit of edits.sort((a, b) => b.start - a.start)) result = result.slice(0, edit.start) + edit.raw + result.slice(edit.end)
  }
  return result
}

export function withDefaultDNS(text: string): string {
  if (findPathSection(text, ['dns'])) return text
  return text + (text && !text.endsWith('\n') ? '\n' : '') + `\ndns {
  upstream {
    alidns: 'udp://223.5.5.5:53'
    googledns: 'tcp+udp://8.8.8.8:53'
  }
  routing {
    request {
      qname(geosite:cn) -> alidns
      fallback: googledns
    }
    response {
      upstream(googledns) -> accept
      fallback: accept
    }
  }
}
`
}

export function defaultConfiguration(): string {
  return `global {}

dns {
  upstream {
    alidns: 'udp://223.5.5.5:53'
    googledns: 'tcp+udp://8.8.8.8:53'
  }
  routing {
    request {
      qname(geosite:cn) -> alidns
      fallback: googledns
    }
    response {
      upstream(googledns) -> accept
      fallback: accept
    }
  }
}

routing {}
`
}
