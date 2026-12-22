import type { ConnectionsResponse, DaeGroup, DaeNode, DaeNodeHealth, DaeProbeResult } from '../types/api'

export type NodeSortMode = 'name' | 'latency'

export interface GroupCurrent {
  different: boolean
  tcpName: string
  udpName: string
  name: string
  latency: string
}

export interface NodePageProblem {
  code: string
  message: string
}

export interface NodePageEmptyState {
  title: string
  desc: string
  action?: boolean
  retry?: boolean
}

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

export function groupKindLabel(group: DaeGroup): string {
  if (group.kind === 'select') return '手动选择'
  if (group.kind === 'pin') {
    if (group.pinned) return '已固定'
    return isRandomPolicy(group.policy) ? '随机' : '自动选择'
  }
  return '固定节点'
}

export function groupCurrent(group: DaeGroup, nodesById: ReadonlyMap<string, DaeNode>): GroupCurrent {
  const tcp = group.tcp ? nodesById.get(group.tcp) : undefined
  const udp = group.udp ? nodesById.get(group.udp) : undefined
  if (group.tcp && group.udp && group.tcp !== group.udp) {
    return {
      different: true,
      tcpName: tcp?.name ?? '未知节点',
      udpName: udp?.name ?? '未知节点',
      name: '',
      latency: '',
    }
  }
  const node = tcp ?? udp
  if (!node) {
    return { different: false, tcpName: '', udpName: '', name: '未选择节点', latency: '' }
  }
  return {
    different: false,
    tcpName: tcp?.name ?? '',
    udpName: udp?.name ?? '',
    name: node.name,
    latency: latencyText(node.tcp),
  }
}

export function groupStatusParts(group: DaeGroup, nodes: readonly DaeNode[]): string[] {
  if (group.pinned) return ['重载后恢复自动选择']
  if (group.kind === 'none') return ['在配置里指定']
  const counts = nodeCountText(nodes)
  if (isRandomGroup(group)) return ['每条连接随机用一个节点', counts]
  return [counts]
}

export function nodePageEmptyState(
  problem: NodePageProblem | null,
  connections: ConnectionsResponse | null,
  prompt: 'offer' | 'restart' | 'none',
  readingConnections: boolean,
): NodePageEmptyState | null {
  if (!problem) return null
  if (problem.code === 'dae_api_unsupported') {
    return { title: '当前 dae 不支持节点分组', desc: '请升级到支持节点分组 API 的 dae 或 kdae 内核。' }
  }
  if (problem.code === 'dae_api_disabled' || problem.code === 'dae_api_unreachable') {
    if (readingConnections && !connections) {
      return { title: '正在检查 dae API', desc: '稍等，面板正在确认 dae 的 API 状态。' }
    }
    if (connections && !connections.serviceRunning) {
      return { title: '连不上 dae API', desc: 'dae 没有在运行；请先启动 dae，再刷新本页。', retry: true }
    }
    if (prompt === 'offer') {
      return { title: 'dae API 没有开启', desc: '节点页需要 dae 原生 API 才能读取和切换节点。', action: true }
    }
    if (prompt === 'restart') {
      return { title: 'dae API 还没有生效', desc: '配置里已经开启 API，重启 dae 后生效；重启会断开现有连接几秒。', action: true }
    }
    // supported 只在未开启时探测；已开启时它固定为 false，不能据此说不支持。
    if (connections?.nativeApi && !connections.nativeApi.enabled && !connections.nativeApi.supported) {
      return { title: '当前 dae 不支持节点分组', desc: '请升级到支持节点分组 API 的 dae 或 kdae 内核。' }
    }
    if (problem.code === 'dae_api_unreachable') {
      return { title: '连不上 dae API', desc: '请确认 dae 正在运行，且 api.listen 可从面板访问。', retry: true }
    }
    return { title: '无法读取节点', desc: problem.message, retry: true }
  }
  if (problem.code === 'dae_api_unauthorized') {
    return { title: 'dae API 拒绝了当前密钥', desc: problem.message }
  }
  return { title: '读取节点失败', desc: problem.message, retry: true }
}
