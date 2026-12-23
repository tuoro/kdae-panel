import { computed, getCurrentInstance, inject, onMounted, ref, watch, type InjectionKey } from 'vue'
import { getJSON } from '../api/client'
import type { DaeNode, SubscriptionNodeSource } from '../types/api'
import type { ConfigDraft } from './useConfigDraft'
import type { NodeItem } from '../utils/group'
import { parseGroups, readSection } from '../utils/daeconf'
import { latencyText, unavailableCount } from '../utils/nodeGroups'
import { isKnownProtocol, parseNodeLink } from '../utils/nodelink'
import type { useNodeGroups } from './useNodeGroups'

export interface PageNode extends NodeItem {
  protocol: string
  latency: string
  unavailable: boolean
}

interface ManualEntry { tag: string; value: string; name: string; key: string }

function manualName(tag: string | null | undefined, value: string): string {
  const name = tag?.trim()
  if (name) return name
  const hash = value.indexOf('#')
  if (hash < 0) return ''
  const fragment = value.slice(hash + 1)
  try { return decodeURIComponent(fragment) } catch { return fragment }
}

function manualEntries(text: string): ManualEntry[] {
  return readSection(text, 'node').entries.map((entry) => ({
    tag: entry.tag ?? '', value: entry.value, name: manualName(entry.tag, entry.value), key: `${entry.tag ?? ''}\u0000${entry.value}`,
  }))
}

function recognized(entry: ManualEntry): boolean {
  if (!entry.name) return false
  const info = parseNodeLink(entry.value)
  return Boolean(info && isKnownProtocol(info.protocol) && info.host.trim() && info.port !== null && info.port > 0)
}

function pageNode(node: DaeNode): PageNode {
  return {
    name: node.name, subscription: node.subscription, protocol: node.protocol,
    latency: latencyText(node.tcp), unavailable: node.tcp?.state === 'unavailable',
  }
}

export interface NodeComposeInput {
  apiAvailable: boolean
  runtime: readonly DaeNode[]
  draftContent: string
  savedContent: string
  cacheSources: readonly SubscriptionNodeSource[]
}

/** 三个标签页共用：接口读得到时以 dae 的节点为准，读不到时退回草稿手动节点和订阅缓存。 */
export function composeNodeItems({ apiAvailable, runtime, draftContent, savedContent, cacheSources }: NodeComposeInput): PageNode[] {
  const draftEntries = manualEntries(draftContent)
  const draftKeys = new Set(draftEntries.map((entry) => entry.key))
  const diskEntries = manualEntries(savedContent)
  const diskKeys = new Set(diskEntries.map((entry) => entry.key))
  if (apiAvailable) {
    const removed = new Set(diskEntries.filter((entry) => !draftKeys.has(entry.key)).map((entry) => entry.name))
    const fromApi = runtime
      .filter((node) => !(node.subscription === '' && removed.has(node.name)))
      .map(pageNode)
    const changed = draftEntries
      .filter((entry) => !diskKeys.has(entry.key) && recognized(entry))
      .map((entry): PageNode => ({ name: entry.name, subscription: '', protocol: parseNodeLink(entry.value)?.protocol ?? '', latency: '—', unavailable: false }))
    return [...fromApi, ...changed]
  }
  const manual = draftEntries.map((entry): PageNode => ({
    name: entry.name, subscription: '', protocol: parseNodeLink(entry.value)?.protocol ?? '', latency: '—', unavailable: false,
  }))
  const cached = cacheSources.flatMap((source) => source.nodes.map((node): PageNode => ({
    name: node.name, subscription: source.tag, protocol: node.protocol ?? '', latency: '—', unavailable: false,
  })))
  return [...manual, ...cached]
}

export function useNodeData(state: ReturnType<typeof useNodeGroups>, draft: ConfigDraft) {
  const cacheSources = ref<SubscriptionNodeSource[]>([])
  const content = computed(() => draft.content.value)
  const saved = computed(() => draft.document.value?.content ?? '')
  const apiAvailable = computed(() => state.loaded.value && !state.failure.value && !state.notice.value)

  async function readCache(): Promise<void> {
    try {
      const data = await getJSON<{ sources: SubscriptionNodeSource[] }>('/api/v1/subscriptions/nodes')
      cacheSources.value = data.sources ?? []
    } catch {
      // 缓存读不到只影响接口也不可用时的本地预览，不占页面错误位。
    }
  }

  const nodes = computed<PageNode[]>(() => composeNodeItems({
    apiAvailable: apiAvailable.value, runtime: state.nodes.value,
    draftContent: content.value, savedContent: saved.value, cacheSources: cacheSources.value,
  }))

  const items = computed<NodeItem[]>(() => nodes.value.map(({ name, subscription }) => ({ name, subscription })))
  const latencies = computed(() => new Map(nodes.value.map((node) => [`${node.subscription}\u0000${node.name}`, node.latency])))
  const subscriptions = computed(() => {
    const configured = readSection(content.value, 'subscription').entries
      .map((entry) => entry.tag?.trim() ?? '').filter(Boolean)
    return [...new Set([...configured, ...nodes.value.map((node) => node.subscription).filter(Boolean)])]
  })
  const facts = computed(() => {
    const groups = parseGroups(content.value).length
    if (!apiAvailable.value) return { groups, nodes: nodes.value.length, unavailable: null as number | null }
    return { groups, nodes: state.nodes.value.length, unavailable: unavailableCount(state.nodes.value) }
  })

  if (getCurrentInstance()) {
    onMounted(() => { void readCache() })
    watch(() => draft.document.value?.hash, () => { void readCache() })
  }
  return { nodes, items, latencies, subscriptions, apiAvailable, facts, cacheSources, readCache }
}

export type NodeData = ReturnType<typeof useNodeData>
export const nodeDataKey: InjectionKey<NodeData> = Symbol('nodeData')
export function injectNodeData(): NodeData {
  const data = inject(nodeDataKey)
  if (!data) throw new Error('节点数据只能在节点页中使用')
  return data
}
export type NodeState = ReturnType<typeof useNodeGroups>
export const nodeStateKey: InjectionKey<NodeState> = Symbol('nodeState')
export function injectNodeState(): NodeState {
  const state = inject(nodeStateKey)
  if (!state) throw new Error('节点接口状态只能在节点页中使用')
  return state
}
