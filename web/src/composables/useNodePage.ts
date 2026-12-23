import { computed, inject, onMounted, provide, ref, watch, type InjectionKey } from 'vue'
import { getJSON } from '../api/client'
import type { DaeNode, SubscriptionNodeSource } from '../types/api'
import { entryKey, parseGroups, readSection } from '../utils/daeconf'
import { groupMembers, readGroup, type NodeItem } from '../utils/group'
import { latencyText } from '../utils/nodeGroups'
import { isNodeLink, nodeName } from '../utils/nodelink'
import { injectConfigDraft } from './useConfigDraft'
import { useNodeGroups } from './useNodeGroups'

export interface PageNode extends NodeItem { latency: string }

export interface NodeSources {
  draft: string
  saved: string
  /** dae 现在的节点；读不到接口是 null，订阅的改用缓存。 */
  live: readonly DaeNode[] | null
  cache: readonly SubscriptionNodeSource[]
}

const entriesOf = (text: string, path: string) => readSection(text, path).entries.map((entry) => ({ ...entry, key: entryKey(entry) }))

/** 草稿保存以后会有哪些节点。complete 为 false：有的订阅还不知道有什么节点。 */
export function draftNodes({ draft, saved, live, cache }: NodeSources): { nodes: PageNode[]; complete: boolean } {
  const savedNodes = new Set(entriesOf(saved, 'node').map(({ key }) => key))
  const manual = entriesOf(draft, 'node').flatMap(({ key, ...entry }): PageNode[] => {
    const name = nodeName(entry)
    const known = savedNodes.has(key) ? live?.find((node) => !node.subscription && node.name === name) : undefined
    return known || isNodeLink(entry.value) ? [{ name, subscription: '', latency: known ? latencyText(known.tcp) : '' }] : []
  })

  const subscriptions = entriesOf(draft, 'subscription')
  const savedSubscriptions = entriesOf(saved, 'subscription')
  const removed = new Set(savedSubscriptions.map(({ tag }) => tag))
  for (const { tag } of subscriptions) removed.delete(tag)
  const downloaded = live
    ? live.filter(({ subscription }) => subscription).map(({ name, subscription, tcp }) => ({ name, subscription, latency: latencyText(tcp) }))
    : cache.flatMap(({ tag, nodes }) => nodes.map(({ name }) => ({ name, subscription: tag, latency: '' })))

  const savedKeys = new Set(savedSubscriptions.map(({ key }) => key))
  return {
    nodes: [...manual, ...downloaded.filter(({ subscription }) => !removed.has(subscription))],
    complete: subscriptions.every(({ tag, key }) => savedKeys.has(key) && (live || cache.some((source) => source.tag === tag && source.nodes.length))),
  }
}

/** 列表里的一句「用在哪些分组」。成员算不出来的分组是 null。 */
export function describeUse(groups: readonly { name: string; members: readonly NodeItem[] | null }[], isIt: (node: NodeItem) => boolean): string {
  const names = groups.filter(({ members }) => members?.some(isIt)).map(({ name }) => name)
  if (!names.length) return groups.every(({ members }) => members) ? '没有用到' : ''
  return `用在 ${names.length > 3 ? `${names.slice(0, 2).join('、')} 等 ${names.length} 个分组` : names.join('、')}`
}

type NodePage = ReturnType<typeof provideNodePage>
const nodePageKey: InjectionKey<NodePage> = Symbol('nodePage')

/** 「节点」页的几个标签页共用一份数据，每 10 秒更新。 */
export function provideNodePage() {
  const draft = injectConfigDraft()
  const live = useNodeGroups()
  const cache = ref<SubscriptionNodeSource[]>([])
  const saved = computed(() => draft.document.value?.content ?? '')
  const known = computed(() => draftNodes({ draft: draft.content.value, saved: saved.value, live: live.loaded.value ? live.nodes.value : null, cache: cache.value }))
  const nodes = computed(() => known.value.nodes)
  const complete = computed(() => known.value.complete)
  const subscriptions = computed(() => [...new Set(readSection(draft.content.value, 'subscription').entries.flatMap(({ tag }) => tag ?? []))])

  const groups = computed(() => parseGroups(draft.content.value).map((group) => {
    const form = readGroup(group)
    return { name: group.name, members: form && groupMembers(form.filters, nodes.value) }
  }))
  /** 还不知道有什么节点的订阅，也不知道用在哪里。 */
  const usedIn = (isIt: (node: NodeItem) => boolean) => nodes.value.some(isIt) ? describeUse(groups.value, isIt) : ''

  async function readCache(): Promise<void> {
    // 只在读不到接口时用来估算成员，读不到就当没有
    cache.value = await getJSON<{ sources: SubscriptionNodeSource[] }>('/api/v1/subscriptions/nodes').then(({ sources }) => sources, () => [])
  }
  watch([() => live.failure.value !== null || live.notice.value !== '', saved], ([failed]) => { if (failed) void readCache() })
  // 保存并重载以后，不等下一个 10 秒
  watch(() => draft.status.value.kind, (kind) => { if (kind === 'saved') void live.reload() })
  onMounted(live.start)

  const page = { live, nodes, complete, subscriptions, saved, cache, usedIn }
  provide(nodePageKey, page)
  return page
}

export function injectNodePage(): NodePage {
  const page = inject(nodePageKey)
  if (!page) throw new Error('节点数据只能在「节点」页里用')
  return page
}
