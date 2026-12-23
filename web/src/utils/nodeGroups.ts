import type { NativeAPIPrompt } from '../composables/useNativeAPI'
import type { ConnectionsResponse, DaeGroup, DaeNode, DaeNodeHealth, DaeProbeResult } from '../types/api'

export type NodeSortMode = 'name' | 'latency'

const nameCollator = new Intl.Collator('zh-Hans-CN', { numeric: true })

function isRandomPolicy(policy: string): boolean {
  return policy === 'random' || policy.startsWith('random(')
}

export function isRandomGroup(group: DaeGroup): boolean {
  return group.kind === 'pin' && !group.pinned && isRandomPolicy(group.policy)
}

export function latencyText(health: DaeNodeHealth | null): string {
  if (!health) return '未检测'
  if (health.state === 'unavailable') return '不可用'
  if (health.latencyMs == null || !Number.isFinite(health.latencyMs)) return '未检测'
  return `${Math.round(health.latencyMs)} ms`
}

export function isUnavailable(node: DaeNode): boolean {
  return node.tcp?.state === 'unavailable'
}

export function unavailableCount(nodes: readonly DaeNode[]): number {
  return nodes.filter(isUnavailable).length
}

export function nodeCountText(nodes: readonly DaeNode[]): string {
  const count = nodes.length
  const unavailable = unavailableCount(nodes)
  return unavailable > 0 ? `${count} 个节点，${unavailable} 个不可用` : `${count} 个节点`
}

export function applyProbeResults(
  nodesById: Map<string, DaeNode>,
  results: readonly DaeProbeResult[],
): Map<string, DaeNode> {
  let next: Map<string, DaeNode> | null = null
  for (const result of results) {
    if (result.state === 'unknown' || result.at == null) continue
    const node = (next ?? nodesById).get(result.id)
    if (!node) continue
    if (node.tcp?.at != null && node.tcp.at >= result.at) continue
    if (!next) next = new Map(nodesById)
    next.set(result.id, {
      ...node,
      tcp: { state: result.state, latencyMs: result.latencyMs, at: result.at },
    })
  }
  return next ?? nodesById
}

export function mergeHealthNodes(
  previous: ReadonlyMap<string, DaeNode>,
  incoming: readonly DaeNode[],
): Map<string, DaeNode> {
  const next = new Map<string, DaeNode>()
  for (const node of incoming) {
    const old = previous.get(node.id)
    next.set(node.id, old ? { ...node, tcp: newerHealth(old.tcp, node.tcp) } : node)
  }
  return next
}

function newerHealth(existing: DaeNodeHealth | null, incoming: DaeNodeHealth | null): DaeNodeHealth | null {
  if (!existing) return incoming
  if (!incoming) return existing
  if (existing.at != null && (incoming.at == null || existing.at > incoming.at)) return existing
  return incoming
}

export function reconcileOrder(previous: readonly string[], members: readonly string[]): string[] {
  const present = new Set(members)
  const kept = previous.filter((id) => present.has(id))
  const keptSet = new Set(kept)
  return [...kept, ...members.filter((id) => !keptSet.has(id))]
}

export function visibleNodeIds(
  ids: readonly string[],
  nodesById: ReadonlyMap<string, DaeNode>,
  query: string,
): string[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return [...ids]
  return ids.filter((id) => (nodesById.get(id)?.name ?? '').toLocaleLowerCase().includes(needle))
}

export function sortNodeIds(
  ids: readonly string[],
  nodesById: ReadonlyMap<string, DaeNode>,
  mode: NodeSortMode,
): string[] {
  return [...ids].sort((leftId, rightId) => {
    const left = nodesById.get(leftId)
    const right = nodesById.get(rightId)
    if (!left || !right) return 0
    if (mode === 'latency') {
      const leftValue = latencyRank(left)
      const rightValue = latencyRank(right)
      if (leftValue !== rightValue) {
        if (leftValue === null) return 1
        if (rightValue === null) return -1
        return leftValue - rightValue
      }
    }
    return nameCollator.compare(left.name, right.name)
  })
}

function latencyRank(node: DaeNode): number | null {
  if (!node.tcp || node.tcp.state !== 'healthy' || node.tcp.latencyMs == null) return null
  return Number.isFinite(node.tcp.latencyMs) ? node.tcp.latencyMs : null
}

/** 按配置里的写法说是哪一类；固定了就是「已固定」。 */
export function groupKindLabel({ policy, pinned }: Pick<DaeGroup, 'policy' | 'pinned'>): string {
  if (pinned) return '已固定'
  const [kind] = policy.split('(')
  return { select: '手动选择', fixed: '固定节点', random: '随机' }[kind] ?? '自动选择'
}

export function groupStatusParts(group: DaeGroup, nodes: readonly DaeNode[]): string[] {
  if (group.pinned) return ['重载后恢复自动选择']
  if (group.kind === 'none') return ['在配置里指定']
  const counts = nodeCountText(nodes)
  if (isRandomGroup(group)) return ['每条连接随机用一个节点', counts]
  return [counts]
}

/** 读不到 dae 的节点接口时，标签页下面的那句话；要不要给「开启 API」或「重试」。connections 没读到以前是 undefined，读取失败是 null。 */
export function nodesNotice(
  problem: { code: string; message: string } | null,
  connections: ConnectionsResponse | null | undefined,
  prompt: NativeAPIPrompt,
): { text: string; action?: 'enable' | 'retry' } | null {
  if (!problem) return null
  const without = '看不到延迟，也不能切换和测速。分组照样能改。'
  const unsupported = { text: `现在的 dae 没有节点接口，${without}` }
  if (problem.code === 'dae_api_unsupported') return unsupported
  if (problem.code === 'dae_api_disabled' || problem.code === 'dae_api_unreachable') {
    if (connections === undefined) return { text: '正在检查 dae 的节点接口…' }
    if (connections && !connections.serviceRunning) return { text: `dae 没有在运行，${without}` }
    if (prompt === 'offer') return { text: `dae 的 API 没有开启，${without}`, action: 'enable' }
    if (prompt === 'restart') return { text: `配置里开了 API，重启 dae 以后才有用。现在${without}`, action: 'enable' }
    // supported 只在没开启时才探测，开了以后固定是 false，不能当成不支持
    if (connections?.nativeApi && !connections.nativeApi.enabled) return unsupported
  }
  return { text: `读取节点失败：${problem.message}`, action: 'retry' }
}
