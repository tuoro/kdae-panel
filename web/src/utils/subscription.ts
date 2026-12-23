import type { ManagedSubscription, ManagedSubscriptionDefinition } from '../types/api'
import { checkName, isQuotable, readSection, type Entry } from './daeconf'
import { explain } from './configValidation'
import { formatRecentTime } from './format'

/** 面板下载时常用的 UA。 */
export const AGENTS = [{ value: 'Shadowrocket', label: 'Shadowrocket' }, { value: 'clash-verge', label: 'Clash Verge' }, { value: 'FlClash', label: 'FlClash' }]

export interface SubscriptionForm {
  name: string
  url: string
  /** 面板下载时用的 UA，空的就是 dae 下载。 */
  agent: string
  /** dae 下载时留着上次成功的内容，写成 https-file://。 */
  cache: boolean
}

const CACHED = /^(https?)-file(?=:\/\/)/i

/** 配置里的地址，或者用户粘贴的 `https-file://`。 */
export const splitCache = (value: string) => ({ url: value.replace(CACHED, '$1'), cache: CACHED.test(value) })
export const joinCache = ({ url, cache }: Pick<SubscriptionForm, 'url' | 'cache'>) => cache ? url.replace(/^https?(?=:\/\/)/i, '$&-file') : url

/** 面板下载的，配置里写的是下载好的本机文件。 */
export function readSubscription({ tag, value }: Entry, source?: ManagedSubscription): SubscriptionForm {
  const name = tag ?? ''
  return source ? { name, url: source.url, agent: source.userAgent, cache: true } : { name, agent: '', ...splitCache(value) }
}

function checkURL(url: string): string {
  if (!isQuotable(url) || /\s/.test(url)) return '地址里不能有空格，也不能同时有单引号和双引号'
  const file = /^file:\/\/(.*)$/i.exec(url)?.[1]
  if (file === undefined) return /^https?:\/\/[^/?#]/i.test(url) ? '' : '格式应为 https://、http:// 或 file://my.sub'
  return file && !file.startsWith('/') && !file.split('/').includes('..') ? '' : '文件要和配置文件放在一起，格式为 file://my.sub'
}

/** 原来就没有名称的可以不填；要缓存或者让面板下载就必须有。 */
export function checkSubscription({ name, url, agent, cache }: SubscriptionForm, others: readonly string[], old?: SubscriptionForm): Record<'name' | 'url', string> {
  const kept = name === old?.name && (name || !(cache || agent))
  return {
    name: kept ? '' : checkName(name, others, '订阅'),
    url: checkURL(url),
  }
}

/** 列表里写的来源；完整地址里常有密钥，只写主机名。 */
export function sourceText(url: string): string {
  const [, scheme = '', rest = url] = /^([\w+.-]+):\/\/(.*)$/.exec(url) ?? []
  return scheme.toLowerCase() === 'file' ? `本机文件 ${rest}` : /^(?:[^/?#]*@)?(\[[^\]]*\]|[^/?#:]*)/.exec(rest)![1]
}

export interface KnownSubscription { nodes: number; updatedAt: string; error: string }

/** 列表右边两样，和失败时下面的两行小字。面板下载的，时间和原因看面板的。 */
export function describeSubscription(known?: KnownSubscription, source?: ManagedSubscription) {
  const reason = source?.lastError || known?.error
  const time = source?.updatedAt || known?.updatedAt
  return {
    nodes: known ? `${known.nodes} 个节点` : '',
    updated: time ? formatRecentTime(time) : '',
    problem: !reason ? '' : known?.nodes ? '更新失败，仍在使用之前的节点' : '下载失败，现在没有节点',
    reason: explain(reason ?? ''),
  }
}

/** 草稿里还用到的才交给面板。 */
export function managedDefinitions(text: string, items: readonly ManagedSubscription[]): ManagedSubscriptionDefinition[] {
  const used = new Set(readSection(text, 'subscription').entries.map(({ value }) => value))
  return items.filter(({ localUrl }) => used.has(localUrl)).map(({ tag, url, userAgent }) => ({ tag, url, userAgent }))
}
