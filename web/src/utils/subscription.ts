// 订阅条目的读写、校验与状态展示。面板代为下载的订阅（托管订阅）在配置里
// 写成 `file://managed.d/...`，靠 localUrl 认出来，再把表单还原成用户填的地址。
import type {
  DaeSubscription,
  ManagedSubscription,
  ManagedSubscriptionDefinition,
  SubscriptionNodeSource,
} from '../types/api'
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

/** 面板代为下载时假装成的客户端；value 原样写进 User-Agent 请求头。 */
export const AGENTS: readonly { value: string; label: string }[] = [
  { value: 'Shadowrocket', label: 'Shadowrocket' },
  { value: 'Clash Verge', label: 'Clash Verge' },
  { value: 'FlClash', label: 'FlClash' },
]

export interface SubscriptionForm {
  name: string
  url: string
  /** 空 = dae 下载。 */
  agent: string
  /** 缓存（持久化缓存），或者面板下载的本地文件。 */
  cache: boolean
}

export interface SubscriptionProblems {
  name: string
  url: string
  agent: string
}

export interface SubscriptionState {
  nodes: string
  /** ISO 时间或 ''；界面自己格式化。 */
  updated: string
  problem: string
  reason: string
}

export interface SubscriptionStateInput {
  /** entry 为 null 或没有名称的条目没有状态可显示。 */
  entry: Entry | null
  /** 条目是否已经在存盘配置里；新加但还没保存的显示「保存后读取」。 */
  saved?: boolean
  /** dae 接口读到的订阅列表；读不到接口时为 null，退回 cache。 */
  live?: readonly DaeSubscription[] | null
  managed?: readonly ManagedSubscription[]
  cache?: readonly SubscriptionNodeSource[]
}

/** 面板下载并托管的订阅里，localUrl 与 entry.value 相同的那一条。 */
function managedFor(entry: Entry, managed: readonly ManagedSubscription[]): ManagedSubscription | undefined {
  return managed.find((item) => item.localUrl === entry.value)
}

export function readSubscription(entry: Entry, managed: readonly ManagedSubscription[]): SubscriptionForm {
  const name = entry.tag ?? ''
  const item = managedFor(entry, managed)
  if (item) return { name, url: item.url, agent: item.userAgent, cache: true }
  const persistent = /^(https?)-file:\/\/(.*)$/i.exec(entry.value)
  if (persistent) {
    return { name, url: `${persistent[1].toLowerCase()}://${persistent[2]}`, agent: '', cache: true }
  }
  return { name, url: entry.value, agent: '', cache: false }
}

/** `https-file://` 是 dae 的持久化缓存写法；用户贴进来时也按 https + 缓存处理。 */
function stripPersistent(url: string): string {
  return url.replace(/^(https?)-file:\/\//i, '$1://')
}

function checkSubscriptionUrl(url: string): string {
  if (url === '') return '请填写订阅地址'
  if (!isQuotable(url)) return '地址不能同时包含单引号和双引号，也不能以反斜杠结尾或换行'
  if (/^https?:\/\//i.test(url) || /^https?-file:\/\//i.test(url)) {
    try {
      const parsed = new URL(stripPersistent(url))
      if (parsed.hostname === '') return '请填写完整的订阅地址'
    } catch {
      return '请填写完整的订阅地址'
    }
    return ''
  }
  if (/^file:\/\//i.test(url)) {
    const path = url.slice('file://'.length)
    if (path === '' || path.startsWith('/') || path.split('/').includes('..')) {
      return '要和配置文件放在一起，写成 file://my.sub'
    }
    return ''
  }
  return '订阅地址只支持 http://、https:// 或 file://'
}

/**
 * 表单校验。`others` 是其他订阅的名称（不含当前正在改的这条）。
 * 名称可以空着继续用（旧配置允许无名称订阅）；但要缓存或用面板下载时必须有名字。
 */
export function checkSubscription(form: SubscriptionForm, others: readonly string[] = []): SubscriptionProblems {
  const name = form.name.trim()
  const agent = form.agent.trim()
  const problems: SubscriptionProblems = { name: '', url: checkSubscriptionUrl(form.url.trim()), agent: '' }

  if (name === '') {
    if (form.cache || agent !== '') problems.name = '用面板下载或缓存时，要填写名称'
  } else if (!isValidTag(name)) {
    problems.name = `订阅名${BAD_NAME}`
  } else if (others.includes(name)) {
    problems.name = `已经有「${name}」这个订阅`
  }

  if (form.agent !== '' && agent === '') problems.agent = 'UA 不能空'
  else if (agent.length > 256) problems.agent = 'UA 不能超过 256 个字'
  else if (/[\r\n]/.test(agent)) problems.agent = 'UA 不能换行'

  return problems
}

function localFileName(url: string): string {
  const path = url.replace(/^file:\/\//i, '').split(/[?#]/, 1)[0]
  const name = path.split('/').filter(Boolean).at(-1) ?? ''
  try {
    return decodeURIComponent(name)
  } catch {
    return name
  }
}

/**
 * 列表里那一小行来源。远程订阅只露出主机名，不显示路径、查询串和密钥；
 * 本机文件取文件名。解析不了的地址原样返回，不能因此显示不出来。
 */
export function sourceText(url: string): string {
  const trimmed = url.trim()
  if (trimmed === '') return ''
  if (/^file:\/\//i.test(trimmed)) {
    const name = localFileName(trimmed)
    return name === '' ? '本机文件' : `本机文件 ${name}`
  }
  try {
    const hostname = new URL(trimmed).hostname
    if (hostname !== '') return hostname
  } catch {
    // 非标准地址原样显示
  }
  return trimmed
}

/** 表单要写的值：面板下载好的 localUrl 优先；否则按下载方式还原成配置里的写法。 */
function subscriptionValue(form: SubscriptionForm, value?: string): string {
  const local = value?.trim() ?? ''
  if (local !== '') return local
  const url = form.url.trim()
  if (form.agent.trim() !== '') return url
  if (form.cache) return url.replace(/^(https?):\/\//i, '$1-file://')
  return url
}

export function saveSubscription(
  text: string,
  form: SubscriptionForm,
  value?: string,
  old?: Entry,
): string {
  const name = form.name.trim()
  const url = subscriptionValue(form, value)
  const line = name === '' ? quote(url) : `${name}: ${quote(url)}`
  if (!old) return appendToSection(text, 'subscription', [line])
  if (!old.editable) return text
  let next = replaceLine(text, old.lineStart, old.lineEnd, line)
  const previous = old.tag ?? ''
  if (previous !== '' && name !== '' && previous !== name) {
    next = renameReferences(next, 'subscription', previous, name)
  }
  return next
}

function isoDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

function unixDate(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return ''
  const date = new Date(seconds * 1000)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

/**
 * 列表/编辑栏里一条订阅的显示状态。
 * - 没有名称的条目不显示任何状态；
 * - saved=false（还没保存的草稿）→ nodes='保存后读取'；
 * - live 为 null（接口读不到）时退回 cache；live 里没有该 tag → '重载后读取'；
 * - updated 是 ISO 时间或 ''，由界面格式化；reason 是后端清洗过的 error 原文。
 */
export function subscriptionState({
  entry,
  saved = true,
  live = null,
  managed = [],
  cache = [],
}: SubscriptionStateInput): SubscriptionState {
  const empty: SubscriptionState = { nodes: '', updated: '', problem: '', reason: '' }
  if (!entry) return empty
  const tag = entry.tag ?? ''
  if (tag === '') return empty
  if (!saved) return { ...empty, nodes: '保存后读取' }

  const item = managedFor(entry, managed)
  const liveItem = live === null ? undefined : live.find((candidate) => candidate.tag === tag)
  if (live !== null && liveItem === undefined) return { ...empty, nodes: '重载后读取' }

  const cached = cache.find((candidate) => candidate.tag === tag)
  let updated = isoDate(item?.updatedAt)
  if (updated === '') {
    if (liveItem !== undefined) updated = unixDate(liveItem.updatedAt)
    else if (cached) updated = isoDate(cached.cachedAt)
  }

  if (liveItem === undefined) {
    if (!cached) return empty
    return {
      nodes: `${cached.nodes.length} 个节点`,
      updated,
      problem: cached.problem ?? '',
      reason: '',
    }
  }

  const failed = liveItem.error !== ''
  return {
    nodes: `${liveItem.nodes} 个节点`,
    updated,
    problem: failed
      ? (liveItem.nodes > 0 ? '没有更新成功，还在用之前的节点' : '没有下载成功，现在没有节点')
      : '',
    reason: failed ? liveItem.error : '',
  }
}

/** 当前配置里引用了哪些面板托管订阅：按 tag 与 localUrl 都在才提交给后端。 */
export function managedDefinitions(text: string, items: readonly ManagedSubscription[]): ManagedSubscriptionDefinition[] {
  const entries = readSection(text, 'subscription').entries
  return items
    .filter((item) => entries.some((entry) => entry.tag === item.tag && entry.value === item.localUrl))
    .map(({ tag, url, userAgent }) => ({ tag, url, userAgent }))
}

export { checkNode, importNodes, nameNodes, readNodeLinks, saveNode } from './nodelink'
export type { NodeCheckOld, NodeForm, NodeLinkReadResult } from './nodelink'
