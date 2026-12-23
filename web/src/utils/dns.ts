import { addressKind, domainKind } from './conditions'
import { appendToSection, checkName, findSection, isValidTag, readSection, removeLine, removeSection, replaceLine, RESERVED_NAME, setSectionBody, unquote, type Entry } from './daeconf'
import type { ConditionKind, RuleSet, Target } from './rules'
import { integer, isIP, toggle, type SettingField } from './settings'

const REQUEST = 'dns.routing.request'
const RESPONSE = 'dns.routing.response'
export const FIXED_TTL = 'dns.fixed_domain_ttl'

/** `协议://主机:端口/路径`，主机以外都可以不写。端口写错返回 null。 */
function parseEndpoint(value: string): { scheme: string; host: string; port: string; path: string } | null {
  const [, scheme = '', rest] = /^(?:([\w+.-]+):\/\/)?(.*)$/s.exec(value)!
  const [, host, port = '', suffix = ''] = /^(\[[^\s[\]]+\]|[^\s:/?#[\]'"]*)(?::(\d*))?([/?#]\S*)?$/.exec(rest) ?? []
  if (host === undefined || (port && !(Number(port) > 0 && Number(port) <= 65535))) return null
  const ip = host.startsWith('[') ? host.slice(1, -1) : /^[\d.]+$/.test(host) ? host : ''
  if (ip && !isIP(ip)) return null
  const path = suffix.startsWith('/') ? suffix.split(/[?#]/, 1)[0] : ''
  return { scheme: scheme.toLowerCase(), host, port, path }
}

const PORTS: Record<string, number> = { udp: 53, tcp: 53, 'tcp+udp': 53, tls: 853, quic: 853, https: 443, h3: 443 }
const ALIASES: Record<string, string> = { 'udp+tcp': 'tcp+udp', http3: 'h3' }
const SCHEMES = Object.keys(PORTS)

// dae 的校验不看上游和监听地址，写错了要到重载才失败
export function checkUpstreamURL(value: string): string {
  const scheme = /^([^\s:/]+):\/\//.exec(value)?.[1]
  if (!scheme) return '前面要写协议，例如 udp://'
  const lower = scheme.toLowerCase()
  if (!(lower in PORTS) && !(lower in ALIASES)) return `没有 ${scheme}:// 这种协议，可以用 ${SCHEMES.join('、')}`
  return parseEndpoint(value)?.host ? '' : '协议后面应为 dns.example 或 198.51.100.1:53，IPv6 要带方括号，端口最大 65535'
}

/** 配置里写的上游地址补全成 dae 日志里的样子。 */
export function upstreamURL(value: string): string {
  const endpoint = parseEndpoint(value)
  if (!endpoint?.scheme || !endpoint.host) return value
  const protocol = ALIASES[endpoint.scheme] ?? endpoint.scheme
  const defaultPort = PORTS[protocol]
  if (defaultPort === undefined) return value
  const port = endpoint.port ? Number(endpoint.port) : defaultPort
  const authority = `${protocol}://${endpoint.host}:${port}`
  if (protocol === 'https' || protocol === 'h3') return authority + (endpoint.path || '/dns-query')
  return authority
}

/** 配置原文里的上游地址（补全成 dae 日志形态）→ 名称。 */
export function upstreamNames(text: string): Map<string, string> {
  return new Map(readSection(text, 'dns.upstream').entries.flatMap(({ tag, value }) => tag ? [[upstreamURL(value), tag] as const] : []))
}

function checkBind(value: string): string {
  const { scheme, host, port } = parseEndpoint(value) ?? {}
  const right = scheme ? /^(?:udp|tcp)(?:\+(?:udp|tcp))*$/.test(scheme) : host && isIP(host.replace(/[[\]]/g, ''))
  return port && right ? '' : '格式应为 udp://127.0.0.1:5353，协议可以用 udp、tcp、tcp+udp，端口不能省'
}

const count = (key: string, label: string, description: string, defaultValue: string, unit: string): SettingField =>
  ({ key, label, description, kind: 'number', defaultValue, unit, check: integer(0, 2_147_483_647) })

const FIELDS: SettingField[] = [
  {
    key: 'ipversion_prefer', label: 'IP 版本偏好', description: '一个域名同时有 IPv4 和 IPv6 时，只回答选中的那种。', kind: 'select', defaultValue: '0',
    options: [{ value: '0', label: '都回答' }, { value: '4', label: '只回答 IPv4' }, { value: '6', label: '只回答 IPv6' }],
    check: (value) => ['0', '4', '6'].includes(value) ? '' : '只能是 0、4、6',
  },
  toggle('optimistic_cache', '乐观缓存', '缓存过期后先用旧结果应答，同时在后台刷新。', true),
  count('optimistic_cache_ttl', '过期缓存保留时间', '过期超过这个时间就不再用，0 表示不限。', '60', '秒'),
  count('optimistic_stale_reply_ttl', '过期缓存的 TTL', '用过期缓存应答时写给设备的 TTL，0 表示用原来的 TTL。', '30', '秒'),
  count('max_cache_size', '缓存上限', '0 表示不限制。', '65536', '条'),
  { key: 'bind', label: '监听地址', description: '在这个地址提供 DNS 服务，不填就不监听。', kind: 'text', placeholder: '例如 udp://0.0.0.0:5353', check: checkBind },
]
export const DNS_FIELDS = new Map(FIELDS.map((field) => [field.key, field]))

const QNAME: ConditionKind = { ...domainKind('qname'), implied: 'suffix' }
const QTYPE: ConditionKind = {
  name: 'qtype', label: '查询类型', hint: '每行一个，例如 A、AAAA、HTTPS，也可以写数字。',
  check: (value) => /^(?:[a-z][a-z\d-]*|0x[\da-f]+|\d+)$/i.test(value) && !(Number(value) > 65535) ? '' : '格式应为 A、AAAA，或者 0 到 65535 的数字',
}
const NODE_PREFIXES = ['name', 'name_keyword', 'name_regex', 'link_keyword', 'link_regex']
/** dae 自己要解析的域名，不是设备来问的。 */
const INTERNAL: readonly ConditionKind[] = [
  { name: 'node', label: '节点域名解析', hint: '每行一个节点名称，dae 解析节点域名时用。也可以用 name_keyword:、name_regex:，全部节点写 name_regex:.*', prefixes: NODE_PREFIXES },
  { name: 'subnode', label: '订阅节点域名解析', hint: '每行一个订阅名称，先于「节点域名解析」判断。也可以用 name_keyword:、subtag_regex:。', prefixes: ['subtag', 'subtag_regex', ...NODE_PREFIXES] },
  { name: 'sub', label: '订阅域名解析', hint: '每行一个订阅名称，dae 下载订阅时用。也可以用 tag_regex:，全部订阅写 tag_regex:.*', prefixes: ['tag', 'tag_regex', 'link_keyword', 'link_regex'] },
]
const REJECT: Target = { value: 'reject', label: '拒绝' }

const plain = (names: readonly string[]): Target[] => names.map((name) => ({ value: name, label: name }))

export const requestRules = (upstreams: readonly string[]): RuleSet => ({
  path: REQUEST, noun: '请求规则', rest: '其余查询', restNote: '上面一条都不符合的查询',
  kinds: [QNAME, QTYPE, ...INTERNAL],
  targets: [...plain(upstreams), { value: 'asis', label: '原 DNS 服务器', hint: '查询原本发往哪个 DNS 服务器，就转发给哪个。' }, REJECT], targetNoun: '上游',
  fallback: 'asis', fallbackRequired: true,
  check({ conditions, outbound }) {
    const internal = INTERNAL.find((kind) => conditions.some(({ name }) => name === kind.name))
    if (!internal) return ''
    if (conditions.some(({ name }) => name !== internal.name)) return `「${internal.label}」不能和别的条件写在一条规则里`
    return upstreams.includes(outbound.name) ? '' : `「${internal.label}」的去向只能是上游`
  },
})

export const responseRules = (upstreams: readonly string[]): RuleSet => ({
  path: RESPONSE, noun: '应答规则', rest: '其余应答', restNote: '上面一条都不符合的应答',
  kinds: [QNAME, QTYPE, addressKind('ip', '应答 IP'), ...(upstreams.length ? [{ name: 'upstream', label: '上游', options: plain(upstreams) }] : [])],
  targets: [{ value: 'accept', label: '接受' }, ...plain(upstreams), REJECT], targetNoun: '上游',
  fallback: 'accept', fallbackRequired: true,
})

const RESERVED = ['asis', 'accept', 'reject']

export const checkUpstreamName = (name: string, others: readonly string[]) =>
  RESERVED.includes(name) ? `「${name}」${RESERVED_NAME}` : checkName(name, others, '上游')

export const checkTTL = integer(1, 2_147_483_647)

export function checkTTLDomain(domain: string, others: readonly string[]): string {
  if (!isValidTag(domain)) return '域名要以英文字母开头，不能有中文、通配符和空格'
  return others.includes(domain) ? `「${domain}」已经有了` : ''
}

export function setTTL(text: string, domain: string, ttl: string): string {
  const entry = readSection(text, FIXED_TTL).entries.find(({ tag }) => tag === domain)
  const line = `${domain}: ${ttl}`
  return entry ? replaceLine(text, entry.lineStart, entry.lineEnd, line) : appendToSection(text, FIXED_TTL, [line])
}

/** 最后一个也去掉以后，空的块不留着。 */
export function removeTTL(text: string, { lineStart, lineEnd }: Entry): string {
  const next = removeLine(text, lineStart, lineEnd)
  const section = findSection(next, FIXED_TTL)
  return section && !next.slice(section.bodyStart, section.bodyEnd).trim() ? removeSection(next, section) : next
}

const DEFAULT_DNS = `  upstream {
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
  }`

/** 给旧版生成的配置补一份待保存的默认 DNS；已有 dns 节时逐字节保持原样。 */
export const withDefaultDNS = (text: string) => findSection(text, 'dns') ? text : setSectionBody(text, 'dns', DEFAULT_DNS)

/** 配置文件尚不存在时，配置管理页展示的完整初始草稿。 */
export const defaultConfiguration = () => `global {}\n\ndns {\n${DEFAULT_DNS}\n}\n\nrouting {}\n`
