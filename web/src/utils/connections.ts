import type { ConnectionEntry } from '../types/api'
import { formatElapsedSeconds, formatMetric } from './format'

export type ConnectionState = 'active' | 'closed'
export type ConnectionSort = '' | 'speed' | 'traffic'

/** 连接页的筛选条件；state / sort 是视图状态，不参与“有筛选”的判断。 */
export interface ConnectionConditions {
  state: ConnectionState
  q: string
  group: string
  client: string
  target: string
  sort: ConnectionSort
}

/** 读取列表和按条件断开共用的地址；空值省略。 */
export function connectionsPath(conditions: ConnectionConditions, options: { limit?: number; id?: string } = {}): string {
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries({ ...conditions, q: conditions.q.trim(), ...options })) {
    if (value) query.set(name, String(value))
  }
  return `/api/v1/connections?${query}`
}

export function hasConnectionFilters(conditions: ConnectionConditions): boolean {
  return Boolean(conditions.q.trim() || conditions.group || conditions.client || conditions.target)
}

/**
 * 行更新只有一条规则：已显示的行留在原位更新数字；最新一份里排在最后一个
 * 已显示行之后的，接到末尾。加载更多和平时轮询都成立。
 */
export function holdRows(shown: readonly ConnectionEntry[], latest: readonly ConnectionEntry[]): ConnectionEntry[] {
  const fresh = new Map(latest.map((row) => [row.id, row]))
  const known = new Set(shown.map((row) => row.id))
  return [
    ...shown.map((row) => fresh.get(row.id) ?? { ...row, uploadRate: undefined, downloadRate: undefined }),
    ...latest.slice(latest.findLastIndex((row) => known.has(row.id)) + 1),
  ]
}

/** 详情的最新一份。后端不再返回就算已结束；dae 不给已结束连接的流量，所以留着最后看到的。 */
export function latestDetail(shown: ConnectionEntry, latest?: ConnectionEntry): ConnectionEntry {
  if (latest && latest.state !== 'closed') return latest
  return { ...shown, state: 'closed', endedAt: shown.endedAt ?? new Date().toISOString(), ...latest }
}

/** 速度：未知为「—」，0 写「0」，其余和概览共用 formatMetric。 */
export function connectionRate(value?: number): string {
  return value === 0 ? '0' : formatMetric(value, '/s')
}

/** 目标分成主机和端口两段：443 不写端口，IPv6 带端口时加方括号。 */
export function connectionTarget({ host, port }: Pick<ConnectionEntry, 'host' | 'port'>): [host: string, port: string] {
  if (!host) return ['多个目标', '']
  if (!port || port === 443) return [host, '']
  return [host.includes(':') ? `[${host}]` : host, `:${port}`]
}

/** 手机行右上角：较快的方向；都是 0 写空闲；不知道时 UDP 写协议名，TCP 写「—」。 */
export function connectionFast({ network, uploadRate: up, downloadRate: down }: Pick<ConnectionEntry, 'network' | 'uploadRate' | 'downloadRate'>): string {
  if (up === undefined || down === undefined) return network === 'udp' ? 'UDP' : '—'
  if (!up && !down) return '空闲'
  return up > down ? `↑ ${connectionRate(up)}` : `↓ ${connectionRate(down)}`
}

/** 时长与概览共用格式；时钟偏差导致结束早于开始时按 0 秒算。 */
export function connectionDurationText(start: string, endedAt?: string, now = Date.now()): string {
  const from = Date.parse(start)
  const to = endedAt ? Date.parse(endedAt) : now
  if (!Number.isFinite(from) || !Number.isFinite(to)) return '—'
  return formatElapsedSeconds(Math.max(0, Math.floor((to - from) / 1000)))
}
