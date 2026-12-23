import {
  appendToSection,
  findSection,
  isQuotable,
  quote,
  readSection,
  removeLine,
  replaceLine,
  type Entry,
} from './daeconf'
import type { DaeOutline, OutlineElement } from '../types/api'

export interface GlobalField {
  key: string
  label: string
  description: string
  kind: 'switch' | 'select' | 'text' | 'interface'
  defaultValue?: string
  options?: { value: string; description?: string }[]
  quote?: boolean
  numeric?: boolean
  check?: (value: string) => string
}

export interface GlobalFieldGroup {
  key: string
  label: string
  description: string
  fields: GlobalField[]
}

const bareValuePattern = /^[A-Za-z0-9_/\\^*.+=@$!%-]+$/
const DURATION_UNITS: Record<string, number> = { ns: 1e-6, us: 1e-3, µs: 1e-3, μs: 1e-3, ms: 1, s: 1000, m: 60000, h: 3600000 }

function parseDurationMs(raw: string): number | null {
  const text = raw.trim()
  if (text === '0' || text === '+0' || text === '-0') return 0
  const whole = /^([+-]?)((?:\d+(?:\.\d*)?|\.\d+)(?:ns|us|µs|μs|ms|s|m|h))+$/.exec(text)
  if (!whole) return null
  const parts = text.matchAll(/(\d+(?:\.\d*)?|\.\d+)(ns|us|µs|μs|ms|s|m|h)/g)
  let total = 0
  for (const part of parts) total += Number(part[1]) * DURATION_UNITS[part[2]]
  if (!Number.isFinite(total)) return null
  return whole[1] === '-' ? -total : total
}

function durationCheck(label: string, positive = false) {
  return (value: string): string => {
    const ms = parseDurationMs(value)
    if (ms === null) return `${label}不是有效的 Go 时长，例如 30s、500ms 或 1m30s`
    if (positive && ms <= 0) return `${label}必须大于 0`
    return ''
  }
}

function integerCheck(label: string, min: number, max = Number.MAX_SAFE_INTEGER) {
  return (value: string): string => {
    const text = value.trim()
    if (!/^\d+$/.test(text)) return `${label}需要是整数`
    const parsed = Number(text)
    if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
      return max === Number.MAX_SAFE_INTEGER ? `${label}不能小于 ${min}` : `${label}需要在 ${min} 到 ${max} 之间`
    }
    return ''
  }
}

function rangeCheck(label: string) {
  return (value: string): string => {
    const match = /^(\d+)\s*-\s*(\d+)$/.exec(value.trim())
    if (!match) return `${label}需要是「数字-数字」，例如 50-100`
    if (Number(match[1]) > Number(match[2])) return `${label}前面的数字不能大于后面的数字`
    return ''
  }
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

function parseHostPort(value: string): { host: string; port: string } | null {
  const text = value.trim()
  if (text.startsWith('[')) {
    const close = text.indexOf(']:')
    if (close < 0) return null
    return { host: text.slice(1, close), port: text.slice(close + 2) }
  }
  const colon = text.indexOf(':')
  if (colon <= 0 || colon !== text.lastIndexOf(':')) return null
  return { host: text.slice(0, colon), port: text.slice(colon + 1) }
}

function validPort(port: string): boolean {
  return /^\d+$/.test(port) && Number(port) >= 1 && Number(port) <= 65535
}

function checkListExtras(items: string[]): boolean {
  return items.every((item) => item !== '' && isIP(item))
}

const tcpCheck = (value: string): string => {
  const [first, ...rest] = value.trim().split(',').map((part) => part.trim())
  if (!first || !/^https?:\/\//i.test(first)) return 'TCP 检查地址需要以 http:// 或 https:// 开头'
  try {
    const url = new URL(first)
    if (!url.hostname) return 'TCP 检查地址需要包含主机名'
  } catch { return 'TCP 检查地址不是有效的网址' }
  if (!checkListExtras(rest)) return 'TCP 检查地址后面的每一项都需要是 IP'
  return ''
}

const udpCheck = (value: string): string => {
  const [first, ...rest] = value.trim().split(',').map((part) => part.trim())
  const parsed = first ? parseHostPort(first) : null
  if (!parsed || !parsed.host || !validPort(parsed.port)) return 'UDP 检查地址第一项需要是 主机:端口'
  if (first.startsWith('[')) {
    if (!isIPv6(parsed.host)) return 'UDP 检查地址第一项需要是 主机:端口'
  } else if (/[\s:,\[\]{}]/.test(parsed.host)) return 'UDP 检查地址第一项需要是 主机:端口'
  if (!checkListExtras(rest)) return 'UDP 检查地址后面的每一项都需要是 IP'
  return ''
}

const resolverCheck = (label: string) => (value: string): string => {
  const text = value.trim()
  const parsed = parseHostPort(text)
  if (!parsed || !parsed.host || !validPort(parsed.port)) return `${label}需要是 IP:端口`
  if (text.startsWith('[')) {
    if (!isIPv6(parsed.host)) return `${label}需要是 IP:端口，IPv6 要带方括号`
  } else if (!isIPv4(parsed.host)) return `${label}需要是 IP:端口，IPv6 要带方括号`
  return ''
}

const bandwidthCheck = (value: string): string => /^\d+(?:\.\d+)?(?:\s*[bkmgt](?:b|bps)?)?$/i.test(value.trim())
  ? '' : '带宽需要是数字，可以带 b、k、m、g、t，后面可跟 b 或 bps'

const ttlCheck = (value: string): string => {
  const ms = parseDurationMs(value)
  if (ms === null) return '记多久不是有效的 Go 时长'
  if (ms < 30_000 || ms > 3_600_000) return '记多久需要在 30 秒到 1 小时之间'
  return ''
}

const switchField = (key: string, label: string, description: string, defaultValue: string): GlobalField => ({ key, label, description, kind: 'switch', defaultValue })
const textField = (key: string, label: string, description: string, extra: Partial<GlobalField> = {}): GlobalField => ({ key, label, description, kind: 'text', ...extra })

export const GLOBAL_FIELD_GROUPS: GlobalFieldGroup[] = [
  {
    key: 'interface', label: '网络接口', description: 'dae 接管哪些接口上的流量',
    fields: [
      { key: 'lan_interface', label: '局域网接口', description: '接管从这里进来的其他设备。', kind: 'interface', quote: true },
      { key: 'wan_interface', label: '广域网接口', description: '接管这台机器自己的流量。', kind: 'interface', quote: true },
      switchField('auto_config_kernel_parameter', '自动配置内核参数', '自动打开转发等需要的内核参数。', 'false'),
    ],
  },
  {
    key: 'check', label: '节点检查', description: 'dae 怎么判断节点能不能用、快不快',
    fields: [
      textField('check_interval', '检查间隔', '多久检查一次所有节点。', { defaultValue: '30s', numeric: true, check: durationCheck('检查间隔', true) }),
      textField('check_tolerance', '切换容差', '新节点至少快这么多才换过去，避免来回跳。', { defaultValue: '0', numeric: true, check: durationCheck('切换容差') }),
      textField('tcp_check_url', 'TCP 检查地址', '第一项是网址，后面可以跟它的 IP，用逗号隔开。', { defaultValue: 'http://cp.cloudflare.com,1.1.1.1,2606:4700:4700::1111', quote: true, check: tcpCheck }),
      { key: 'tcp_check_http_method', label: 'TCP 检查方法', description: '向检查地址发什么请求。', kind: 'select', defaultValue: 'HEAD', options: ['HEAD', 'GET'].map((value) => ({ value })) },
      textField('udp_check_dns', 'UDP 检查地址', '第一项是 DNS 服务器和端口，后面可以跟它的 IP。', { defaultValue: 'dns.google:53,8.8.8.8,2001:4860:4860::8888', quote: true, check: udpCheck }),
      switchField('check_dns_tcp', '同时检查 TCP 的 DNS', '只记到日志里，不影响选节点。关掉可以少两次探测。', 'true'),
      textField('bootstrap_resolver', '启动时用的 DNS', 'dae 自己的 DNS 还没准备好时，用它解析节点域名。', { quote: true, check: resolverCheck('启动时用的 DNS') }),
      textField('fallback_resolver', '备用 DNS', '系统的 DNS 用不了时，改用它。', { defaultValue: '8.8.8.8:53', quote: true, check: resolverCheck('备用 DNS') }),
    ],
  },
  {
    key: 'tls', label: '连接与 TLS', description: 'dae 怎么连接节点',
    fields: [
      {
        key: 'dial_mode', label: '拨号模式', description: '怎么连接节点。', kind: 'select', defaultValue: 'domain',
        options: [
          { value: 'ip', description: '用 DNS 给出的 IP 连接，不识别域名。' },
          { value: 'domain', description: '用识别出的域名连接，会先核对域名是不是真的。' },
          { value: 'domain+', description: '和 domain 一样，但不核对。' },
          { value: 'domain++', description: '不核对，还会按域名重新分流，更费 CPU。' },
        ],
      },
      switchField('allow_insecure', '允许不安全的证书', '不检查节点的 TLS 证书，确有需要再开。', 'false'),
      { key: 'tls_implementation', label: 'TLS 实现', description: 'utls 可以模仿浏览器，tls 是标准实现。', kind: 'select', defaultValue: 'tls', options: ['tls', 'utls'].map((value) => ({ value })) },
      textField('utls_imitate', '模仿哪种浏览器', 'TLS 实现选 utls 时才有用。', { defaultValue: 'chrome_auto', check: (value) => bareValuePattern.test(value.trim()) ? '' : '模仿哪种浏览器只能包含字母、数字和常用符号' }),
      switchField('tls_fragment', '拆开 TLS 握手', '把握手的第一个包拆成几片发，应对按域名拦截。', 'false'),
      textField('tls_fragment_length', '每片多长', '在这个范围里随机取，单位是字节。', { defaultValue: '50-100', quote: true, check: rangeCheck('每片多长') }),
      textField('tls_fragment_interval', '每片隔多久', '在这个范围里随机取，单位是毫秒。', { defaultValue: '10-20', quote: true, check: rangeCheck('每片隔多久') }),
      switchField('mptcp', '多路径 TCP', '节点也支持时才有用。', 'false'),
      textField('bandwidth_max_tx', '上行带宽', '给 Hysteria2 这类协议参考，例如 200 mbps。', { defaultValue: '0', quote: true, check: bandwidthCheck }),
      textField('bandwidth_max_rx', '下行带宽', '给 Hysteria2 这类协议参考，例如 1 gbps。', { defaultValue: '0', quote: true, check: bandwidthCheck }),
      textField('udphop_interval', 'UDP 换端口间隔', '支持端口跳跃的节点，多久换一次端口。', { defaultValue: '30s', check: durationCheck('UDP 换端口间隔') }),
    ],
  },
  {
    key: 'log', label: '日志与端口', description: '日志、内部端口和内存',
    fields: [
      { key: 'log_level', label: '日志级别', description: '越往后记得越细。', kind: 'select', defaultValue: 'info', options: ['error', 'warn', 'info', 'debug', 'trace'].map((value) => ({ value })) },
      textField('tproxy_port', '透明代理端口', 'dae 内部使用，不是 HTTP 或 SOCKS 代理端口。', { defaultValue: '12345', numeric: true, check: integerCheck('透明代理端口', 0, 65535) }),
      switchField('tproxy_port_protect', '保护透明代理端口', '只接受 dae 自己转过来的流量。', 'true'),
      textField('so_mark_from_dae', '流量标记', 'dae 给自己发出的连接打的标记，一般不用改。', { defaultValue: '0', numeric: true, check: integerCheck('流量标记', 0, 4294967295) }),
      textField('pprof_port', '性能分析端口', '0 是不开，排查问题时才用。', { defaultValue: '0', numeric: true, check: integerCheck('性能分析端口', 0, 65535) }),
      switchField('disable_waiting_network', '启动时不等网络', '不等网络连通就去拉取订阅。', 'false'),
      switchField('disable_thp', '不用透明大页', '内存占用明显偏高时可以试试。', 'false'),
      textField('bpf_conn_state_map_size', '连接表容量', '能同时记录多少条连接。调小省内存，重启 dae 后生效。', { defaultValue: '65536', numeric: true, check: integerCheck('连接表容量', 1) }),
    ],
  },
  {
    key: 'sniff', label: '识别与学习', description: '从流量里识别域名，让域名规则生效',
    fields: [
      textField('sniffing_timeout', '识别等多久', '网络延迟高时可以加到 100ms 以上。拨号模式是 ip 时不识别。', { defaultValue: '30ms', check: durationCheck('识别等多久') }),
      switchField('auto_sniff_punt', '设备白名单补识别', '设备用自己的加密 DNS 时，只让部分域名走代理的规则也能生效。', 'true'),
      switchField('sni_learning', '记住识别结果', '记住 IP 对应的域名，后面的连接不用再识别。', 'true'),
      textField('sni_learning_ttl', '记多久', '30 秒到 1 小时。', { defaultValue: '300s', check: ttlCheck }),
      switchField('sni_learning_direct', '直连和拒绝也用记住的结果', '几个网站共用一个 IP 时可能判错，所以默认关着。', 'false'),
    ],
  },
]

/** 已经不起作用、只在配置里写过时才显示的旧键。 */
export const GLOBAL_LEGACY_FIELDS: GlobalField[] = [
  { key: 'enable_local_tcp_fast_redirect', label: 'enable_local_tcp_fast_redirect', description: '已经不起作用，可以去掉', kind: 'text' },
]

export const GLOBAL_FIELDS = GLOBAL_FIELD_GROUPS.flatMap((group) => group.fields)
export const GLOBAL_FIELD_BY_KEY = new Map(GLOBAL_FIELDS.map((field) => [field.key, field]))
const ALL_FIELD_BY_KEY = new Map([...GLOBAL_FIELDS, ...GLOBAL_LEGACY_FIELDS].map((field) => [field.key, field]))

export function findGlobalGroup(key: string | null | undefined): GlobalFieldGroup | undefined {
  const aliases: Record<string, string> = { interfaces: 'interface', checks: 'check', connectivity: 'check', connection: 'tls', software: 'log', logs: 'log', sniffing: 'sniff', learning: 'sniff' }
  const canonical = key ? (aliases[key] || key) : ''
  return GLOBAL_FIELD_GROUPS.find((group) => group.key === canonical)
}

/** 在界面多选值与 dae 使用的逗号分隔接口列表之间转换。 */
export function splitInterfaceValue(value: string | null): string[] {
  if (typeof value !== 'string') return []
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))]
}

export function joinInterfaceValues(values: string[] | null): string | null {
  if (!values) return null
  const normalized = [...new Set(values
    .flatMap((value) => String(value).split(','))
    .map((value) => value.trim())
    .filter(Boolean))]
  return normalized.length > 0 ? normalized.join(',') : null
}

/** WAN 的 auto 与具体接口互斥；选择自动识别时只留它，否则去掉它再加新接口。 */
export function resolveInterfaceSelection(key: string, previousValue: string | null, value: string): string | null {
  const previous = splitInterfaceValue(previousValue)
  if (key === 'wan_interface' && value === 'auto') return 'auto'
  const withoutAuto = key === 'wan_interface' ? previous.filter((item) => item !== 'auto') : previous
  return joinInterfaceValues([...withoutAuto, value])
}

export interface GlobalCapabilities {
  version: string
  supported: Set<string>
  defaults: Map<string, string>
}

function findGlobalOutline(nodes: OutlineElement[]): OutlineElement | null {
  for (const node of nodes) {
    if (node.mapping === 'global') return node
    const nested = findGlobalOutline(node.structure || [])
    if (nested) return nested
  }
  return null
}

/** 从当前二进制导出的 outline 提取 global 字段；结构不完整时返回 null，避免把全部字段误判为不支持。 */
export function readGlobalCapabilities(outline: DaeOutline | null): GlobalCapabilities | null {
  const global = findGlobalOutline(outline?.structure || [])
  if (!global?.structure?.length) return null
  const fields = global.structure.filter((field) => field.mapping)
  if (fields.length === 0) return null
  return {
    version: outline?.version || '',
    supported: new Set(fields.map((field) => field.mapping!)),
    defaults: new Map(fields
      .filter((field) => field.defaultValue !== undefined && field.defaultValue !== '')
      .map((field) => [field.mapping!, field.defaultValue!])),
  }
}

function parseBool(value: string): boolean | null {
  const lower = value.trim().toLowerCase()
  if (['true', 't', '1', 'y', 'yes', 'on'].includes(lower)) return true
  if (['false', 'f', '0', 'n', 'no', 'off'].includes(lower)) return false
  return null
}

/** 字段的生效默认值：当前 dae outline 优先，读不到才回落到代码常量。 */
export function globalFieldDefault(field: GlobalField, capabilities?: GlobalCapabilities | null): string | undefined {
  const fromOutline = capabilities?.defaults.get(field.key)
  const raw = fromOutline !== undefined ? fromOutline : field.defaultValue
  if (raw === undefined) return undefined
  if (field.kind === 'switch') {
    const parsed = parseBool(raw)
    if (parsed !== null) return parsed ? 'true' : 'false'
  }
  return raw
}

export interface GlobalState {
  values: Record<string, string | null>
  entries: Entry[]
  writtenKeys: Set<string>
  duplicateKeys: Set<string>
  invalidKeys: Set<string>
  entryLines: Record<string, number>
  unknownKeys: Array<{ key: string; line: number }>
  unparsedLines: number
  firstUnreadableLine?: number
}

export function readGlobalState(text: string): GlobalState {
  const section = readSection(text, 'global')
  const byKey = new Map<string, Entry[]>()
  for (const entry of section.entries) {
    if (entry.tag === null) continue
    const group = byKey.get(entry.tag) || []
    group.push(entry)
    byKey.set(entry.tag, group)
  }
  const values: Record<string, string | null> = {}
  for (const field of ALL_FIELD_BY_KEY.values()) values[field.key] = null
  const writtenKeys = new Set<string>()
  const duplicateKeys = new Set<string>()
  const invalidKeys = new Set<string>()
  const entryLines: Record<string, number> = {}
  for (const [key, entries] of byKey) {
    if (!ALL_FIELD_BY_KEY.has(key)) continue
    writtenKeys.add(key)
    entryLines[key] = text.slice(0, entries[0].lineStart).split('\n').length
    if (entries.length > 1) {
      duplicateKeys.add(key)
      invalidKeys.add(key)
      continue
    }
    const entry = entries[0]
    if (!entry.editable) {
      invalidKeys.add(key)
      continue
    }
    const field = ALL_FIELD_BY_KEY.get(key)!
    if (field.kind === 'switch') {
      const parsed = parseBool(entry.value)
      if (parsed === null) invalidKeys.add(key)
      else values[key] = parsed ? 'true' : 'false'
    } else {
      values[key] = entry.value
    }
  }
  const unknownKeys = section.entries
    .filter((entry) => entry.tag !== null && !ALL_FIELD_BY_KEY.has(entry.tag))
    .map((entry) => ({ key: entry.tag!, line: text.slice(0, entry.lineStart).split('\n').length }))
  let firstUnreadableLine: number | undefined
  const sectionInfo = findSection(text, 'global')
  if (sectionInfo) {
    const body = text.slice(sectionInfo.bodyStart, sectionInfo.bodyEnd)
    let offset = sectionInfo.bodyStart
    for (const line of body.split('\n')) {
      const trimmed = line.trim()
      if (trimmed && !trimmed.startsWith('#') && !section.entries.some((entry) => offset >= entry.lineStart && offset < entry.lineEnd)) {
        firstUnreadableLine = text.slice(0, offset).split('\n').length
        break
      }
      offset += line.length + 1
    }
  }
  return {
    values, entries: section.entries, writtenKeys, duplicateKeys, invalidKeys, entryLines,
    unknownKeys, unparsedLines: section.unparsedLines, firstUnreadableLine,
  }
}

export function formatDurationZh(value: string): string {
  const ms = parseDurationMs(value)
  if (ms === null) return value
  const parts = [...value.matchAll(/(?:\d+(?:\.\d*)?|\.\d+)(ns|us|µs|μs|ms|s|m|h)/g)].map((part) => part[1])
  if (parts.includes('m') || parts.includes('h')) {
    const totalSeconds = Math.round(ms / 1000)
    const hours = Math.floor(Math.abs(totalSeconds) / 3600)
    const minutes = Math.floor((Math.abs(totalSeconds) % 3600) / 60)
    const seconds = Math.abs(totalSeconds) % 60
    const sign = totalSeconds < 0 ? '-' : ''
    return sign + ([hours ? `${hours} 时` : '', minutes ? `${minutes} 分` : '', seconds ? `${seconds} 秒` : ''].filter(Boolean).join(' ') || '0 秒')
  }
  if (Math.abs(ms) < 1000) return `${Number(ms.toFixed(3))} 毫秒`
  return `${Number((ms / 1000).toFixed(3))} 秒`
}

export function setGlobalValue(
  text: string,
  key: string,
  value: string | null,
  options: { original?: string | null; defaultValue?: string | null } = {},
): string {
  const field = ALL_FIELD_BY_KEY.get(key)
  if (!field) return text
  const section = readSection(text, 'global')
  const matches = section.entries.filter((entry) => entry.tag === key)
  if (matches.length > 1 || matches.some((entry) => !entry.editable)) return text
  if (readGlobalState(text).invalidKeys.has(key)) return text
  const entry = matches[0]
  if (field.kind === 'switch' && value !== null && value !== '') {
    const parsed = parseBool(value)
    if (parsed === null) return text
    value = parsed ? 'true' : 'false'
  }
  if (value === '') value = null
  const fallbackOriginal = readGlobalState(text).values[key]
  const original = options.original !== undefined ? options.original : fallbackOriginal
  const defaultValue = options.defaultValue !== undefined
    ? options.defaultValue
    : (field.kind === 'switch' && field.defaultValue !== undefined ? (parseBool(field.defaultValue) ? 'true' : 'false') : field.defaultValue ?? null)
  let nextValue = value
  if (nextValue === defaultValue && original === null) nextValue = null
  if (nextValue === null) {
    return entry ? removeLine(text, entry.lineStart, entry.lineEnd) : text
  }
  if (field.kind === 'select' && field.options && !field.options.some((option) => option.value === nextValue)) return text
  if (field.check && field.check(nextValue)) return text
  if (field.check === undefined && field.kind !== 'select' && field.kind !== 'interface' && field.kind !== 'switch' && !bareValuePattern.test(nextValue) && !field.quote) return text
  let serialized = nextValue
  if (field.quote) {
    if (!isQuotable(nextValue)) return text
    serialized = quote(nextValue)
  } else if (field.kind !== 'select' && field.kind !== 'switch' && !bareValuePattern.test(nextValue)) {
    return text
  }
  const line = `${key}: ${serialized}`
  if (entry) return replaceLine(text, entry.lineStart, entry.lineEnd, line)
  const indentation = section.entries
    .map((item) => /^[ \t]*/.exec(text.slice(item.lineStart, item.lineEnd))?.[0] || '')
    .find((item) => item !== '') || '  '
  return appendToSection(text, 'global', [line], indentation)
}
