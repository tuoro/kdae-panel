// 解析常见代理分享链接,仅提取展示与探测所需的字段(协议、名称、服务器、端口)。
// 解析失败不阻塞任何操作:链接仍会原样写入配置,由 dae validate 判定有效性。

import {
  BAD_NAME,
  appendToSection,
  isQuotable,
  isValidTag,
  parseGroups,
  quote,
  readSection,
  replaceLine,
  type Entry,
} from './daeconf'
import { addToGroup } from './group'
import { renameReferences } from './references'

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

/**
 * 为导入节点生成 dae 配置键。配置键会成为 dae 运行时的节点名称，分组据此精确引用，
 * 不再依赖不同版本、不同协议解析器对分享链接备注的命名结果。
 */
export function allocateNodeTags(links: string[], existing: Iterable<string> = []): string[] {
  const used = new Set([...existing].map((value) => value.trim()).filter(Boolean))
  return links.map((link) => {
    const info = parseNodeLink(link)
    const displayName = normalizeTag(info?.name || '')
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

export interface NodeLinkReadResult {
  links: string[]
  problems: string[]
}

/** 像订阅网址而不是节点分享链接：没写端口，或者主机后面还带着路径/查询串。 */
function looksLikeWebUrl(link: string): boolean {
  const match = /^https?:\/\/(.*)$/i.exec(link)
  if (!match) return false
  const rest = match[1]
  if (/[/?]/.test(rest)) return true
  const authority = rest.split('#', 1)[0]
  const hostPort = authority.slice(authority.lastIndexOf('@') + 1)
  if (hostPort.startsWith('[')) return !/^\[[^\]]+\]:\d+$/.test(hostPort)
  return !/:\d+$/.test(hostPort)
}

/**
 * 从粘贴的多行文本里挑出节点分享链接。空行跳过，但行号仍按用户看到的所有行算。
 * 返回的问题按种类合并成一句，同类行号按出现顺序排列。
 */
export function readNodeLinks(text: string, existing: readonly string[] = []): NodeLinkReadResult {
  const known = new Set(existing.map((value) => value.trim()).filter(Boolean))
  const links: string[] = []
  const invalid: number[] = []
  const urls: number[] = []
  const duplicate: number[] = []
  const seen = new Set<string>()

  text.split(/\r?\n/).forEach((raw, at) => {
    const link = raw.trim()
    if (link === '') return
    const line = at + 1
    if (!isQuotable(link)) {
      invalid.push(line)
      return
    }
    if (looksLikeWebUrl(link)) {
      urls.push(line)
      return
    }
    if (!isNodeLink(link)) {
      invalid.push(line)
      return
    }
    if (known.has(link) || seen.has(link)) {
      duplicate.push(line)
      return
    }
    seen.add(link)
    links.push(link)
  })

  const problems: string[] = []
  if (invalid.length > 0) problems.push(`第 ${invalid.join('、')} 行不是节点的分享链接，不会导入。`)
  if (urls.length > 0) problems.push(`第 ${urls.join('、')} 行像是网址。订阅地址请到「订阅」里添加。`)
  if (duplicate.length > 0) problems.push(`第 ${duplicate.join('、')} 行已经有了，不会再导入。`)
  return { links, problems }
}

export interface NodeForm {
  name: string
  link: string
}

/** 编辑前那条节点的信息；name 是界面显示的名称（tag 或链接 # 后的名字）。 */
export interface NodeCheckOld {
  name: string
  link: string
  tag?: string | null
  fromLink?: string
}

/**
 * 节点表单校验。名称沿用 dae 的 tag 规则但要允许 direct/must_（那是分组的限制）；
 * 原名没改时不再校验格式（链接 # 后的旧名字可能是中文），但清空原名要拦住。
 * 链接没改就不重新校验，改名字不必先修好旧链接。
 */
export function checkNode(
  form: NodeForm,
  others: readonly string[] = [],
  old?: NodeCheckOld,
): Record<'name' | 'link', string> {
  const name = form.name.trim()
  const link = form.link.trim()
  const oldLink = (old?.link ?? '').trim()
  const oldTag = (old?.tag === undefined ? (old?.name ?? '') : (old?.tag ?? '')).trim()
  const oldName = (old?.name ?? '').trim()
    || oldTag
    || (old?.fromLink ?? '').trim()
    || (parseNodeLink(oldLink)?.name ?? '').trim()
  const linkName = (parseNodeLink(link)?.name ?? '').trim()
  const effectiveName = name || linkName
  const problems: Record<'name' | 'link', string> = { name: '', link: '' }

  // 「有没有名称」看的是运行时真正用的名字：写了 tag 用 tag，否则用链接 # 后的内容。
  if (effectiveName === '') {
    if (oldName !== '') problems.name = '原来有名称的节点不能清空名称'
  } else if (effectiveName !== oldName) {
    if (name !== '' && !isValidTag(name)) problems.name = `节点名${BAD_NAME}`
    else if (others.some((other) => other.trim() === effectiveName)) problems.name = `已经有「${effectiveName}」这个节点`
  }

  if (link === '') {
    problems.link = '请填节点的分享链接'
  } else if (link !== oldLink) {
    if (!isQuotable(link)) problems.link = '链接不能同时包含单引号和双引号，也不能以反斜杠结尾或换行'
    else if (!isNodeLink(link)) problems.link = '这不是节点的分享链接'
  }
  return problems
}

/** 写回 node 段的一条；改名字时连分组/DNS 里用到旧名字的地方一起改。 */
export function saveNode(text: string, name: string, link: string, old?: Entry): string {
  const nextName = name.trim()
  const nextLink = link.trim()
  const line = nextName === '' ? quote(nextLink) : `${nextName}: ${quote(nextLink)}`
  if (!old) return appendToSection(text, 'node', [line])
  if (!old.editable) return text
  let next = replaceLine(text, old.lineStart, old.lineEnd, line)
  const oldName = (old.tag || (parseNodeLink(old.value)?.name ?? '')).trim()
  const newName = (nextName || (parseNodeLink(nextLink)?.name ?? '')).trim()
  if (oldName !== '' && newName !== '' && oldName !== newName) {
    next = renameReferences(next, 'node', oldName, newName)
  }
  return next
}

/**
 * 导入若干节点分享链接，并加进指定的分组（调用方先筛好可以加的分组）。
 * 已有链接去重；新节点沿用 allocateNodeTags 生成的稳定标签。
 */
export function importNodes(text: string, links: readonly string[], groups: readonly string[] = []): string {
  const entries = readSection(text, 'node').entries
  const known = new Set(entries.map((entry) => entry.value.trim()))
  const fresh: string[] = []
  const seen = new Set<string>()
  for (const raw of links) {
    const link = raw.trim()
    if (link === '' || known.has(link) || seen.has(link)) continue
    if (!isQuotable(link) || !isNodeLink(link)) continue
    seen.add(link)
    fresh.push(link)
  }
  if (fresh.length === 0) return text

  const existingNames = entries.flatMap((entry) => [
    entry.tag ?? '',
    (parseNodeLink(entry.value)?.name ?? '').trim(),
  ]).filter(Boolean)
  const tags = allocateNodeTags(fresh, existingNames)
  let next = appendToSection(text, 'node', fresh.map((link, index) => `${tags[index]}: ${quote(link)}`))
  for (const groupName of new Set(groups)) {
    const group = parseGroups(next).find((candidate) => candidate.name === groupName)
    if (group) next = addToGroup(next, group, tags)
  }
  return next
}

/**
 * 给「既没有 tag、链接 # 后也没有名字」的节点补一个稳定 tag。
 * 链接自带 # 名字的节点不动：分组的关键词还能选中它，补成英文名反而会掉出去。
 */
export function nameNodes(text: string): string {
  const entries = readSection(text, 'node').entries
  const targets = entries.filter((entry) =>
    entry.editable
    && !entry.tag
    && (parseNodeLink(entry.value)?.name ?? '').trim() === ''
    && isQuotable(entry.value))
  if (targets.length === 0) return text

  const existingNames = entries.flatMap((entry) => [
    entry.tag ?? '',
    (parseNodeLink(entry.value)?.name ?? '').trim(),
  ]).filter(Boolean)
  const tags = allocateNodeTags(targets.map((entry) => entry.value), existingNames)
  let next = text
  for (let index = targets.length - 1; index >= 0; index -= 1) {
    const entry = targets[index]
    next = replaceLine(next, entry.lineStart, entry.lineEnd, `${tags[index]}: ${quote(entry.value)}`)
  }
  return next
}
