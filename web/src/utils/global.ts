import type { DaeOutline } from '../types/api'
import { appendToSection, findSection, quote, readSection, removeLine, replaceLine } from './daeconf'

/** 返回哪里不对，空字符串是通过。`dae validate` 会放过很多写错的值，所以写进草稿前先查一遍。 */
type Check = (value: string) => string

export interface GlobalField {
  key: string
  label: string
  description: string
  /** short 是短框，number 是带数字键盘的短框。 */
  kind: 'switch' | 'select' | 'interface' | 'text' | 'short' | 'number'
  /** 读不到当前 dae 的默认值时才用；没有默认值的写 placeholder。 */
  defaultValue?: string
  placeholder?: string
  options?: { value: string; label?: string; description?: string }[]
  check?: Check
  deprecated?: boolean
}

export interface GlobalGroup {
  key: string
  label: string
  description: string
  fields: GlobalField[]
}

const UINT32 = 4_294_967_295
const TIME_UNITS: Record<string, { ms: number; label: string }> = {
  ns: { ms: 1e-6, label: '纳秒' },
  us: { ms: 1e-3, label: '微秒' },
  µs: { ms: 1e-3, label: '微秒' },
  ms: { ms: 1, label: '毫秒' },
  s: { ms: 1000, label: '秒' },
  m: { ms: 60_000, label: '分钟' },
  h: { ms: 3_600_000, label: '小时' },
}

/** Go 的时长写法拆成一段段；写错返回空数组。 */
function timeParts(value: string): { amount: string; unit: { ms: number; label: string } }[] {
  if (!/^(?:\d+(?:\.\d+)?(?:ns|us|µs|ms|s|m|h))+$/.test(value)) return []
  return [...value.matchAll(/([\d.]+)(\D+)/g)].map(([, amount, unit]) => ({ amount, unit: TIME_UNITS[unit] }))
}

/** `1m30s` → `1 分钟 30 秒`；认不出的原样返回。 */
export function timeText(value: string): string {
  return timeParts(value).map(({ amount, unit }) => `${amount} ${unit.label}`).join(' ') || value
}

const time = (min = 0, max = Infinity, range = ''): Check => (value) => {
  const parts = timeParts(value)
  if (!parts.length && value !== '0') return '要写成 30s、500ms、1m30s 这样的时间'
  const ms = parts.reduce((sum, { amount, unit }) => sum + Number(amount) * unit.ms, 0)
  return ms < min || ms > max ? range : ''
}

const integer = (min: number, max: number): Check => (value) =>
  /^(?:0x[\da-f]+|\d+)$/i.test(value) && Number(value) >= min && Number(value) <= max ? '' : `要填 ${min} 到 ${max} 的整数`

const range: Check = (value) => {
  const [, low, high] = /^(\d+)-(\d+)$/.exec(value) ?? []
  return low && Number(low) <= Number(high) ? '' : '要写成 50-100 这样，前面的不能比后面的大'
}

const bandwidth: Check = (value) =>
  /^\d+\s*(?:[kmgt]?b(?:ps)?|[kmgt])?$/i.test(value) ? '' : '要写成 200 mbps、1 gbps 这样，数字要是整数'

function isURL(value: string): boolean {
  try { return Boolean(new URL(value)) } catch { return false }
}

export function isIP(value: string): boolean {
  return /^\d+(?:\.\d+){3}$/.test(value)
    ? value.split('.').every((part) => Number(part) < 256)
    : /^[\da-f:.]*:[\da-f:.]*$/i.test(value) && isURL(`http://[${value}]`)
}

/** 取出 `主机:端口` 的主机，IPv6 要带方括号；写错返回空字符串。 */
function hostOf(value: string): string {
  const [, ipv6, name, port] = /^(?:\[([\da-f:.]+)\]|([^\s:,'"[\]]+)):(\d+)$/i.exec(value) ?? []
  return Number(port) > 0 && Number(port) <= 65535 ? ipv6 ?? name : ''
}

const tcpTarget: Check = (value) => {
  const [url, ...ips] = value.split(',')
  return /^https?:\/\/[^\s'"]+$/i.test(url) && isURL(url) && ips.every(isIP)
    ? '' : '第一项要以 http:// 或 https:// 开头，后面只能跟 IP，不加空格'
}

const udpTarget: Check = (value) => {
  const [server, ...ips] = value.split(',')
  return hostOf(server) && ips.every(isIP) ? '' : '第一项要写成 dns.google:53 这样，后面只能跟 IP，不加空格'
}

const resolver: Check = (value) => isIP(hostOf(value)) ? '' : '要写成 8.8.8.8:53 这样，IPv6 要带方括号'

/** 不加引号也能写进配置的值；带冒号、逗号、空格的要加引号。 */
const BARE_VALUE = /^[\w/\\^*.+=@$!%-]+$/
const bare: Check = (value) => BARE_VALUE.test(value) ? '' : '只能用字母、数字和下划线'

const toggle = (key: string, label: string, description: string, on = false): GlobalField =>
  ({ key, label, description, kind: 'switch', defaultValue: String(on) })
const choice = (key: string, label: string, description: string, values: string[], defaultValue = values[0]): GlobalField =>
  ({ key, label, description, kind: 'select', defaultValue, options: values.map((value) => ({ value })) })

export const GLOBAL_GROUPS: GlobalGroup[] = [
  {
    key: 'interface',
    label: '网络接口',
    description: 'dae 接管哪些接口上的流量',
    fields: [
      { key: 'lan_interface', label: '局域网接口', description: '接管从这里进来的其他设备。', kind: 'interface' },
      { key: 'wan_interface', label: '广域网接口', description: '接管这台机器自己的流量。', kind: 'interface' },
      toggle('auto_config_kernel_parameter', '自动配置内核参数', '自动打开转发等需要的内核参数。'),
    ],
  },
  {
    key: 'check',
    label: '节点检查',
    description: 'dae 怎么判断节点能不能用、快不快',
    fields: [
      { key: 'check_interval', label: '检查间隔', description: '多久检查一次所有节点。', kind: 'short', defaultValue: '30s', check: time(1e-6, Infinity, '要大于 0') },
      { key: 'check_tolerance', label: '切换容差', description: '新节点至少快这么多才换过去，避免来回跳。', kind: 'short', defaultValue: '0', check: time() },
      { key: 'tcp_check_url', label: 'TCP 检查地址', description: '第一项是网址，后面可以跟它的 IP，用逗号隔开。', kind: 'text', defaultValue: 'http://cp.cloudflare.com,1.1.1.1,2606:4700:4700::1111', check: tcpTarget },
      choice('tcp_check_http_method', 'TCP 检查方法', '向检查地址发什么请求。', ['HEAD', 'GET']),
      { key: 'udp_check_dns', label: 'UDP 检查地址', description: '第一项是 DNS 服务器和端口，后面可以跟它的 IP。', kind: 'text', defaultValue: 'dns.google:53,8.8.8.8,2001:4860:4860::8888', check: udpTarget },
      toggle('check_dns_tcp', '同时检查 TCP 的 DNS', '只记到日志里，不影响选节点。关掉可以少两次探测。', true),
      { key: 'bootstrap_resolver', label: '启动时用的 DNS', description: 'dae 自己的 DNS 还没准备好时，用它解析节点域名。', kind: 'text', placeholder: '不填就用内置的', check: resolver },
      { key: 'fallback_resolver', label: '备用 DNS', description: '系统的 DNS 用不了时，改用它。', kind: 'text', defaultValue: '8.8.8.8:53', check: resolver },
    ],
  },
  {
    key: 'tls',
    label: '连接与 TLS',
    description: 'dae 怎么连接节点',
    fields: [
      {
        key: 'dial_mode', label: '拨号模式', description: '用 DNS 给出的 IP 还是识别出的域名去连接。', kind: 'select', defaultValue: 'domain',
        options: [
          { value: 'ip', description: '用 DNS 给出的 IP 连接，不识别域名。' },
          { value: 'domain', description: '用识别出的域名连接，会先核对真假。' },
          { value: 'domain+', description: '用识别出的域名连接，不核对真假。' },
          { value: 'domain++', description: '用识别出的域名连接，不核对真假，还会按域名重新分流，更费 CPU。' },
        ],
      },
      toggle('allow_insecure', '允许不安全的证书', '不检查节点的 TLS 证书，确有需要再开。'),
      choice('tls_implementation', 'TLS 实现', 'utls 可以模仿浏览器，tls 是标准实现。', ['tls', 'utls']),
      { key: 'utls_imitate', label: '模仿哪种浏览器', description: 'TLS 实现选 utls 时才有用。', kind: 'short', defaultValue: 'chrome_auto', check: bare },
      toggle('tls_fragment', '拆开 TLS 握手', '把握手的第一个包拆成几片发，应对按域名拦截。'),
      { key: 'tls_fragment_length', label: '每片多长', description: '在这个范围里随机取，单位是字节。', kind: 'short', defaultValue: '50-100', check: range },
      { key: 'tls_fragment_interval', label: '每片隔多久', description: '在这个范围里随机取，单位是毫秒。', kind: 'short', defaultValue: '10-20', check: range },
      toggle('mptcp', '多路径 TCP', '节点也支持时才有用。'),
      { key: 'bandwidth_max_tx', label: '上行带宽', description: '给 Hysteria2 这类协议参考，例如 200 mbps。', kind: 'short', defaultValue: '0', check: bandwidth },
      { key: 'bandwidth_max_rx', label: '下行带宽', description: '给 Hysteria2 这类协议参考，例如 1 gbps。', kind: 'short', defaultValue: '0', check: bandwidth },
      { key: 'udphop_interval', label: 'UDP 换端口间隔', description: '支持端口跳跃的节点，多久换一次端口。', kind: 'short', defaultValue: '30s', check: time() },
      { ...toggle('enable_local_tcp_fast_redirect', '本机 TCP 快速重定向', '已经不起作用，可以去掉。'), deprecated: true },
    ],
  },
  {
    key: 'log',
    label: '日志与端口',
    description: '日志、内部端口和内存',
    fields: [
      choice('log_level', '日志级别', '越往后记得越细。', ['error', 'warn', 'info', 'debug', 'trace'], 'info'),
      { key: 'tproxy_port', label: '透明代理端口', description: 'dae 内部使用，不是 HTTP 或 SOCKS 代理端口。', kind: 'number', defaultValue: '12345', check: integer(0, 65535) },
      toggle('tproxy_port_protect', '保护透明代理端口', '只接受 dae 自己转过来的流量。', true),
      { key: 'so_mark_from_dae', label: '流量标记', description: 'dae 给自己发出的连接打的标记，一般不用改。', kind: 'short', placeholder: '不填就自动选', check: integer(0, UINT32) },
      { key: 'pprof_port', label: '性能分析端口', description: '0 是不开，排查问题时才用。', kind: 'number', defaultValue: '0', check: integer(0, 65535) },
      toggle('disable_waiting_network', '启动时不等网络', '不等网络连通就去拉取订阅。'),
      toggle('disable_thp', '不用透明大页', '内存占用明显偏高时可以试试。'),
      { key: 'bpf_conn_state_map_size', label: '连接表容量', description: '能同时记录多少条连接。调小省内存，重启 dae 后生效。', kind: 'number', defaultValue: '65536', check: integer(1, UINT32) },
    ],
  },
  {
    key: 'sniff',
    label: '识别与学习',
    description: '从流量里识别域名，让域名规则生效',
    fields: [
      { key: 'sniffing_timeout', label: '识别等多久', description: '网络延迟高时可以加到 100ms 以上。拨号模式是 ip 时不识别。', kind: 'short', defaultValue: '30ms', check: time() },
      toggle('auto_sniff_punt', '设备白名单补识别', '设备用自己的加密 DNS 时，只让部分域名走代理的规则也能生效。', true),
      toggle('sni_learning', '记住识别结果', '记住 IP 对应的域名，后面的连接不用再识别。', true),
      { key: 'sni_learning_ttl', label: '记多久', description: '30 秒到 1 小时。', kind: 'short', defaultValue: '300s', check: time(30_000, 3_600_000, '要在 30s 到 1h 之间') },
      toggle('sni_learning_direct', '直连和拒绝也用记住的结果', '几个网站共用一个 IP 时可能判错，所以默认关着。'),
    ],
  },
]

export const GLOBAL_FIELDS = new Map(GLOBAL_GROUPS.flatMap((group) => group.fields).map((field) => [field.key, field]))

/** 当前 dae 认识哪些设置、默认值是多少；读不出来返回 null，不把所有设置都当成不认识。 */
export function readGlobalDefaults(outline: DaeOutline): Map<string, string | undefined> | null {
  const fields = outline.structure.find((node) => node.mapping === 'global')?.structure
  return fields?.length ? new Map(fields.map((field) => [field.mapping ?? '', field.defaultValue])) : null
}

export interface GlobalItem {
  /** 重复声明、跨行写法、认不出的开关值是 null，只能去原文改。 */
  value: string | null
  line: number
}

export interface GlobalConfig {
  items: Map<string, GlobalItem>
  /** 设置页改不了的内容：面板不认识的键和读不懂的行。 */
  others: { name: string; line: number }[]
}

/** dae 认的开关写法不止 true、false；认不出返回 null。 */
function readToggle(value: string): string | null {
  if (/^(?:true|t|1|y|yes|on)$/i.test(value)) return 'true'
  return /^(?:false|f|0|n|no|off)$/i.test(value) ? 'false' : null
}

export function readGlobal(text: string, section = 'global', fields: ReadonlyMap<string, GlobalField> = GLOBAL_FIELDS): GlobalConfig {
  const { entries, unparsed } = readSection(text, section)
  const lineAt = (offset: number) => text.slice(0, offset).split('\n').length
  const items = new Map<string, GlobalItem>()
  const others = unparsed.map((offset) => ({ name: `第 ${lineAt(offset)} 行`, line: lineAt(offset) }))
  for (const { tag, value, editable, lineStart } of entries) {
    const field = fields.get(tag ?? '')
    const known = field && items.get(field.key)
    if (known) known.value = null
    else if (!field) others.push({ name: tag ?? value, line: lineAt(lineStart) })
    else items.set(field.key, { value: !editable ? null : field.kind === 'switch' ? readToggle(value) : value, line: lineAt(lineStart) })
  }
  return { items, others: others.sort((left, right) => left.line - right.line) }
}

/** 改、加或去掉（null）一项，其余原文不动。重复或跨行的写法没法按行改，直接报错。 */
export function setGlobal(text: string, key: string, value: string | null, section = 'global', fields: ReadonlyMap<string, GlobalField> = GLOBAL_FIELDS): string {
  if (!fields.has(key)) throw new Error(`未知的 ${section} 字段：${key}`)
  const { entries } = readSection(text, section)
  const [entry, ...repeats] = entries.filter((item) => item.tag === key)
  if (repeats.length || entry?.editable === false) throw new Error(`${key} 重复或跨行了，请到配置文件里改`)
  if (value === null) return entry ? removeLine(text, entry.lineStart, entry.lineEnd) : text
  const line = `${key}: ${BARE_VALUE.test(value) ? value : quote(value)}`
  if (entry) return replaceLine(text, entry.lineStart, entry.lineEnd, line)
  const indent = entries.map((item) => /^[ \t]*/.exec(text.slice(item.lineStart))?.[0]).find(Boolean) ?? '  '
  const target = findSection(text, section)
  if (!target) return appendToSection(text, [section], [line], indent)
  const newline = text.includes('\r\n') ? '\r\n' : '\n'
  if (entries.length) {
    const last = entries[entries.length - 1]!
    if (text[last.lineEnd] === '\n') return text.slice(0, last.lineEnd + 1) + indent + line + newline + text.slice(last.lineEnd + 1)
    return text.slice(0, last.lineEnd) + newline + indent + line + text.slice(last.lineEnd)
  }
  return text.slice(0, target.bodyStart) + newline + indent + line + text.slice(target.bodyStart)
}
