import type { DaeGroup, DaeNode, DaeProbeResult } from '../types/api'

export type NodeSortMode = 'name' | 'latency'

export interface DisplayMeasurement {
  state: 'healthy' | 'unavailable'
  latencyMs: number | null
  at: number | null
  error: string
  source: 'health' | 'probe'
}

export interface GroupCurrent {
  different: boolean
  tcpName: string
  udpName: string
  name: string
  latency: string
}

const nameCollator = new Intl.Collator('zh-Hans-CN')

function isRandomPolicy(policy: string): boolean {
  return policy === 'random' || policy.startsWith('random(')
}

export function displayTcp(node: DaeNode, probes: Record<string, DaeProbeResult>): DisplayMeasurement | null {
  const health = node.tcp
  const probe = probes[node.id]
  if (probe && probe.state !== 'unknown' && probe.at !== null && (health?.at == null || probe.at > health.at)) {
    return {
      state: probe.state,
      latencyMs: probe.latencyMs,
      at: probe.at,
      error: probe.error,
      source: 'probe',
    }
  }
  if (!health) return null
  return { state: health.state, latencyMs: health.latencyMs, at: health.at, error: '', source: 'health' }
}

export function latencyText(measurement: DisplayMeasurement | null): string {
  if (!measurement) return '未检测'
  if (measurement.state === 'unavailable') return '不可用'
  if (measurement.latencyMs == null || !Number.isFinite(measurement.latencyMs)) return '未检测'
  return `${Math.round(measurement.latencyMs)} ms`
}

export function isUnavailable(node: DaeNode, probes: Record<string, DaeProbeResult>): boolean {
  return displayTcp(node, probes)?.state === 'unavailable'
}

export function unavailableCount(nodes: readonly DaeNode[], probes: Record<string, DaeProbeResult>): number {
  return nodes.filter((node) => isUnavailable(node, probes)).length
}

export function nodeCountText(nodes: readonly DaeNode[], probes: Record<string, DaeProbeResult>): string {
  const count = nodes.length
  const unavailable = unavailableCount(nodes, probes)
  return unavailable > 0 ? `${count} 个节点，${unavailable} 个不可用` : `${count} 个节点`
}

export function mergeProbeResults(
  current: Record<string, DaeProbeResult>,
  incoming: readonly DaeProbeResult[],
): Record<string, DaeProbeResult> {
  let next: Record<string, DaeProbeResult> | null = null
  for (const result of incoming) {
    if (result.state === 'unknown' || result.at == null) continue
    const existing = (next ?? current)[result.id]
    if (existing?.at != null && existing.at >= result.at) continue
    if (!next) next = { ...current }
    next[result.id] = result
  }
  return next ?? current
}

export function pruneProbeResults(
  current: Record<string, DaeProbeResult>,
  nodes: readonly DaeNode[],
): Record<string, DaeProbeResult> {
  const ids = new Set(nodes.map((node) => node.id))
  const keys = Object.keys(current)
  if (keys.every((id) => ids.has(id))) return current
  const next: Record<string, DaeProbeResult> = {}
  for (const id of keys) {
    if (ids.has(id)) next[id] = current[id]
  }
  return next
}

export function reconcileOrder(previous: readonly string[], members: readonly string[]): string[] {
  const present = new Set(members)
  const kept = previous.filter((id) => present.has(id))
  const keptSet = new Set(kept)
  return [...kept, ...members.filter((id) => !keptSet.has(id))]
}

export function visibleNodeIds(
  ids: readonly string[],
  nodesById: Map<string, DaeNode>,
  query: string,
): string[] {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return [...ids]
  return ids.filter((id) => (nodesById.get(id)?.name ?? '').toLocaleLowerCase().includes(needle))
}

export function sortNodeIds(
  ids: readonly string[],
  nodesById: Map<string, DaeNode>,
  mode: NodeSortMode,
  probes: Record<string, DaeProbeResult>,
): string[] {
  return [...ids].sort((leftId, rightId) => {
    const left = nodesById.get(leftId)
    const right = nodesById.get(rightId)
    if (!left || !right) return 0
    if (mode === 'latency') {
      const leftValue = latencyRank(left, probes)
      const rightValue = latencyRank(right, probes)
      if (leftValue !== rightValue) {
        if (leftValue === null) return 1
        if (rightValue === null) return -1
        return leftValue - rightValue
      }
    }
    return nameCollator.compare(left.name, right.name)
  })
}

function latencyRank(node: DaeNode, probes: Record<string, DaeProbeResult>): number | null {
  const measurement = displayTcp(node, probes)
  if (!measurement || measurement.state !== 'healthy' || measurement.latencyMs == null) return null
  return Number.isFinite(measurement.latencyMs) ? measurement.latencyMs : null
}

export function groupKindLabel(group: DaeGroup): string {
  if (group.kind === 'select') return '手动选择'
  if (group.kind === 'pin') {
    if (group.pinned) return '已固定'
    return isRandomPolicy(group.policy) ? '随机' : '自动选择'
  }
  return '固定节点'
}

export function groupCurrent(
  group: DaeGroup,
  nodesById: Map<string, DaeNode>,
  probes: Record<string, DaeProbeResult>,
): GroupCurrent {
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
    latency: latencyText(displayTcp(node, probes)),
  }
}

export function groupStatusParts(
  group: DaeGroup,
  nodes: readonly DaeNode[],
  probes: Record<string, DaeProbeResult>,
): string[] {
  if (group.pinned) return ['重载后恢复自动选择']
  if (group.kind === 'none') return ['在配置里指定']
  const counts = nodeCountText(nodes, probes)
  if (group.kind === 'pin' && isRandomPolicy(group.policy)) {
    return ['每条连接随机用一个节点', counts]
  }
  return [counts]
}
