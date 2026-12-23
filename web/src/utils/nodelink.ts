// 解析常见代理分享链接,仅提取展示与探测所需的字段(协议、名称、服务器、端口)。
// 解析失败不阻塞任何操作:链接仍会原样写入配置,由 dae validate 判定有效性。
import { appendToSection, checkName, isQuotable, isValidTag, parseGroups, quote, readSection, replaceLine, type Entry } from './daeconf'
import { addToGroup } from './group'

export interface NodeLinkInfo {
  protocol: string
  name: string
  host: string
  port: number | null
}

/** dae 认识的协议；值是不写端口行不行。 */
const PROTOCOLS: Record<string, boolean> = {
  vmess: true, vless: true, ss: false, ssr: false, trojan: false, 'trojan-go': true, tuic: true, juicity: true,
  hysteria2: true, socks5: false, socks: false, http: true, https: true, anytls: true, 'naive+https': true, shadowtls: true,
}

function decodeBase64(value: string): string | null {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  try {
    const raw = atob(padded)
    return new TextDecoder().decode(Uint8Array.from(raw, (char) => char.charCodeAt(0)))
  } catch {
    return null
  }
}

function decodeName(fragment: string): string {
  try {
    return decodeURIComponent(fragment)
  } catch {
    return fragment
  }
}

/** 从 `[user@]host[:port]` 形式的 authority 中提取主机与端口。 */
function parseAuthority(authority: string): { host: string; port: number | null } {
  const at = authority.lastIndexOf('@')
  let hostPort = at >= 0 ? authority.slice(at + 1) : authority
  let host = hostPort
  let port: number | null = null
  const v6 = /^\[([^\]]+)\](?::(\d+))?$/.exec(hostPort)
  if (v6) {
    host = v6[1]
    port = v6[2] ? Number(v6[2]) : null
  } else {
    const colon = hostPort.lastIndexOf(':')
    if (colon >= 0 && /^\d+$/.test(hostPort.slice(colon + 1))) {
      host = hostPort.slice(0, colon)
      port = Number(hostPort.slice(colon + 1))
    }
  }
  if (port !== null && (port < 1 || port > 65535)) port = null
  return { host, port }
}

function parseURLStyle(protocol: string, rest: string): NodeLinkInfo {
  const fragmentAt = rest.indexOf('#')
  const name = fragmentAt >= 0 ? decodeName(rest.slice(fragmentAt + 1)) : ''
  let authority = fragmentAt >= 0 ? rest.slice(0, fragmentAt) : rest
  authority = authority.split(/[/?]/, 1)[0]
  const { host, port } = parseAuthority(authority)
  return { protocol, name, host, port }
}

function validPort(value: unknown): number | null {
  const port = Number(value)
  return Number.isInteger(port) && port >= 1 && port <= 65535 ? port : null
}

function parseVmess(payload: string): NodeLinkInfo | null {
  const decoded = decodeBase64(payload.split(/[#?]/, 1)[0])
  if (!decoded) return parseURLStyle('vmess', payload)
  try {
    const fields = JSON.parse(decoded) as Record<string, unknown>
    return {
      protocol: 'vmess',
      name: String(fields.ps ?? ''),
      host: String(fields.add ?? ''),
      port: validPort(fields.port),
    }
  } catch {
    return { protocol: 'vmess', name: '', host: '', port: null }
  }
}

function parseShadowsocks(rest: string): NodeLinkInfo {
  const direct = parseURLStyle('ss', rest)
  if (direct.host && direct.port) return direct
  // 整体 base64 形式: ss://base64(method:pass@host:port)#name
  const fragmentAt = rest.indexOf('#')
  const decoded = decodeBase64((fragmentAt >= 0 ? rest.slice(0, fragmentAt) : rest).split(/[/?]/, 1)[0])
  if (!decoded) return direct
  const { host, port } = parseAuthority(decoded)
  return { protocol: 'ss', name: direct.name, host, port }
}

function parseShadowsocksR(rest: string): NodeLinkInfo {
  const decoded = decodeBase64(rest)
  if (!decoded) return { protocol: 'ssr', name: '', host: '', port: null }
  const [main, query = ''] = decoded.split('/?', 2)
  const parts = main.split(':')
  const remarks = /remarks=([A-Za-z0-9+/_=-]*)/.exec(query)
  return {
    protocol: 'ssr',
    name: remarks ? decodeBase64(remarks[1]) || '' : '',
    host: parts.length >= 6 ? parts.slice(0, parts.length - 5).join(':') : '',
    port: parts.length >= 6 && /^\d+$/.test(parts[parts.length - 5]) ? Number(parts[parts.length - 5]) : null,
  }
}

export function parseNodeLink(link: string): NodeLinkInfo | null {
  const trimmed = link.trim()
  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//.exec(trimmed)
  if (!schemeMatch) return null
  const protocol = schemeMatch[1].toLowerCase()
  const rest = trimmed.slice(schemeMatch[0].length)
  if (protocol === 'vmess') return parseVmess(rest)
  if (protocol === 'ss') return parseShadowsocks(rest)
  if (protocol === 'ssr') return parseShadowsocksR(rest)
  return parseURLStyle(protocol === 'hy2' ? 'hysteria2' : protocol, rest)
}

/** dae 会不会把它当成节点；`a -> b` 是链式，每一段都要是。认不出的 dae 直接跳过，不报错。 */
export function isNodeLink(link: string): boolean {
  return link.split('->').every((part) => {
    const info = parseNodeLink(part)
    const portless = info && PROTOCOLS[info.protocol]
    return /^[\p{L}\p{N}_.:-]+$/u.test(info?.host ?? '') && portless !== undefined && (portless || info?.port !== null)
  })
}

/** 链接里的名称。链式的有好几段，dae 把每段的名称接起来。 */
const linkName = (link: string) => link.split('->').map((part) => parseNodeLink(part)?.name ?? '').reduceRight((rest, name) => rest ? `${name}->${rest}` : name)

/**
 * 为导入节点生成 dae 配置键。配置键会成为 dae 运行时的节点名称，分组据此精确引用，
 * 不再依赖不同版本、不同协议解析器对分享链接备注的命名结果。
 */
export function allocateNodeTags(links: string[], existing: Iterable<string> = []): string[] {
  const used = new Set([...existing].map((value) => value.trim()).filter(Boolean))
  return links.map((link) => {
    const info = parseNodeLink(link.split('->').at(-1)!)
    const displayName = normalizeTag(linkName(link))
    const endpoint = normalizeTag([info?.protocol, info?.host].filter(Boolean).join('_'))
    const base = displayName || endpoint || 'node'
    let candidate = base
    for (let suffix = 2; used.has(candidate); suffix += 1) candidate = `${base}_${suffix}`
    used.add(candidate)
    return candidate
  })
}

function normalizeTag(value: string): string {
  let normalized = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9_.-]+/g, '_')
    .replace(/^[-.]+|[-.]+$/g, '')
    .replace(/_+/g, '_')
    .slice(0, 64)
    .replace(/[-._]+$/g, '')
  if (normalized === '') return ''
  if (!/^[A-Za-z_]/.test(normalized)) normalized = `node_${normalized}`
  return normalized
}

/** dae 里的节点名称：配置里写了就用配置里的，没写就用链接 `#` 后面的。 */
export const nodeName = ({ tag, value }: Pick<Entry, 'tag' | 'value'>) => tag ?? linkName(value)

/** 链接的问题，能用就是空的。没写端口或者带路径的 http 地址，dae 也会当成代理节点，但多半是订阅地址。 */
function checkLink(link: string): string {
  if (/^https?:/i.test(link) && !/^https?:\/\/[^/?#]*:\d+\/?(?:[?#]|$)/i.test(link)) return '像是网址，订阅地址请到「订阅」里添加'
  return isNodeLink(link) && isQuotable(link) ? '' : '不是节点的分享链接'
}

/** 粘贴进来的，一行一个。existing 是配置里已经有的链接。 */
export function readNodeLinks(text: string, existing: readonly string[]): { links: string[]; problems: string[]; repeated: number } {
  const known = new Set(existing)
  const links = new Set<string>()
  const wrong = new Map<string, number[]>()
  let repeated = 0
  text.split('\n').forEach((line, index) => {
    const link = line.trim()
    const problem = link && checkLink(link)
    if (problem) wrong.set(problem, [...wrong.get(problem) ?? [], index + 1])
    else if (known.has(link) || links.has(link)) repeated += 1
    else if (link) links.add(link)
  })
  const problems = [...wrong].map(([problem, lines]) => `${lines.length > 5 ? `有 ${lines.length}` : `第 ${lines.join('、')}`} 行${problem}`)
  return { links: [...links], problems, repeated }
}

/** 原来就没有名称的可以不填；链接没改就不检查，配置里可能早就有认不出的。 */
export function checkNode(name: string, link: string, others: readonly string[], old: { name: string; link: string }): Record<'name' | 'link', string> {
  return {
    name: name === old.name ? '' : checkName(name, others, '节点'),
    link: link === old.link ? '' : checkLink(link),
  }
}

/** 链接里的名称不能当配置里的名称（有中文、空格）就不另外起名：dae 直接用它，分组也能按关键词选到。 */
export function importNodes(text: string, links: readonly string[], groups: readonly string[]): string {
  const taken = readSection(text, 'node').entries.map(nodeName)
  const tags = allocateNodeTags([...links], taken)
  const nodes = links.map((link, index) => {
    const name = linkName(link)
    if (!name || isValidTag(name) || !isQuotable(name) || taken.includes(name)) {
      return { name: tags[index], line: `${tags[index]}: ${quote(link)}` }
    }
    taken.push(name)
    return { name, line: quote(link) }
  })
  const added = appendToSection(text, 'node', nodes.map(({ line }) => line))
  // 每加一个，后面分组的位置就变了
  return groups.reduce((result, name) => addToGroup(result, parseGroups(result).find((group) => group.name === name)!, nodes.map((node) => node.name)), added)
}

/** 链接里有名称的不算：分组能用关键词选到它，换成英文名反而选不到了。 */
export const isNameless = (entry: Entry) => !nodeName(entry)

export function nameNodes(text: string): string {
  const { entries } = readSection(text, 'node')
  const nameless = entries.filter(isNameless)
  const names = allocateNodeTags(nameless.map(({ value }) => value), entries.map(nodeName))
  return nameless.reduceRight((result, { lineStart, lineEnd, value }, index) => replaceLine(result, lineStart, lineEnd, `${names[index]}: ${quote(value)}`), text)
}
