import type { ConnectionEntry } from '../types/api'

export type ConnectionState = 'active' | 'closed'
export type ConnectionSort = 'recent' | 'speed' | 'traffic'

/** 连接页的筛选条件；state / sort 是视图状态，不参与“有筛选”的判断。 */
export interface ConnectionConditions {
  state: ConnectionState
  q: string
  group: string
  client: string
  target: string
  sort: ConnectionSort
}

export function defaultConnectionConditions(): ConnectionConditions {
  return { state: 'active', q: '', group: '', client: '', target: '', sort: 'recent' }
}

export function hasConnectionFilters(conditions: ConnectionConditions): boolean {
  return Boolean(conditions.q.trim() || conditions.group || conditions.client || conditions.target)
}

export function connectionConditionKey(conditions: ConnectionConditions): string {
  return [conditions.state, conditions.q.trim(), conditions.group, conditions.client, conditions.target, conditions.sort].join('\u0000')
}

/** 列表请求。默认顺序是 state, 筛选, sort(仅非默认), limit, id；首次请求就是 state=active&limit=200。 */
export function connectionQuery(conditions: ConnectionConditions, limit: number, selectedId?: string | null): string {
  const params = new URLSearchParams()
  params.set('state', conditions.state)
  const q = conditions.q.trim()
  if (q) params.set('q', q)
  if (conditions.group) params.set('group', conditions.group)
  if (conditions.client) params.set('client', conditions.client)
  if (conditions.target) params.set('target', conditions.target)
  if (conditions.state === 'active' && conditions.sort !== 'recent') params.set('sort', conditions.sort)
  params.set('limit', String(limit))
  if (selectedId) params.set('id', selectedId)
  return `/api/v1/connections?${params.toString()}`
}

/** DELETE /connections 只带和列表相同的筛选条件，不带 limit/id/sort/buckets。 */
export function connectionFilterQuery(conditions: ConnectionConditions): string {
  const params = new URLSearchParams()
  params.set('state', conditions.state)
  const q = conditions.q.trim()
  if (q) params.set('q', q)
  if (conditions.group) params.set('group', conditions.group)
  if (conditions.client) params.set('client', conditions.client)
  if (conditions.target) params.set('target', conditions.target)
  return params.toString()
}

export type ConnectionRowMode = 'replace' | 'poll' | 'append'

export interface ConnectionRowsUpdate {
  rows: ConnectionEntry[]
  /** 最新一份的编号和顺序是否和显示的不同（只比较当前已经显示的前缀）。 */
  banner: boolean
}

function samePrefix(displayed: readonly ConnectionEntry[], incoming: readonly ConnectionEntry[]): boolean {
  if (incoming.length < displayed.length) return false
  return displayed.every((row, index) => incoming[index]?.id === row.id)
}

/**
 * 行更新规则：
 * - replace：直接换成最新一份；
 * - poll：顺序不动，仍在最新一份里的行更新数字，消失的行速度变未知；
 * - append：在 poll 的基础上，把新出现的编号按最新顺序接在后面（翻到底加载更多）。
 * 行对象不原地修改。
 */
export function mergeConnectionRows(
  displayed: readonly ConnectionEntry[],
  incoming: readonly ConnectionEntry[],
  mode: ConnectionRowMode,
): ConnectionRowsUpdate {
  if (mode === 'replace' || displayed.length === 0) {
    return { rows: [...incoming], banner: false }
  }
  const latest = new Map(incoming.map((row) => [row.id, row]))
  const updated = displayed.map((row) => {
    const next = latest.get(row.id)
    return next ?? { ...row, uploadRate: undefined, downloadRate: undefined }
  })
  const banner = !samePrefix(displayed, incoming)
  if (mode === 'poll') return { rows: updated, banner }
  const seen = new Set(displayed.map((row) => row.id))
  return { rows: [...updated, ...incoming.filter((row) => !seen.has(row.id))], banner }
}

/** 后端在 selected 里找不到详情时，保留最后一份并标记结束。 */
export function markConnectionEnded(entry: ConnectionEntry, now = new Date().toISOString()): ConnectionEntry {
  return {
    ...entry,
    state: 'closed',
    endedAt: entry.endedAt ?? now,
    uploadRate: undefined,
    downloadRate: undefined,
  }
}

export function connectionTargetText(row: Pick<ConnectionEntry, 'host' | 'port'>): string {
  if (!row.host) return '多个目标'
  if (row.port === undefined || row.port === 443) return row.host
  const host = row.host.includes(':') && !row.host.startsWith('[') ? `[${row.host}]` : row.host
  return `${host}:${row.port}`
}

/** 连接页的流量使用 1024 进位、KB/MB/GB 后缀，和样稿一致；未知与 0 分开。 */
export function formatConnectionBytes(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  if (value < 1024) return `${Math.round(value)} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let current = value / 1024
  let index = 0
  while (current >= 1024 && index < units.length - 1) {
    current /= 1024
    index += 1
  }
  const decimals = current < 10 ? 2 : current < 100 ? 1 : 0
  const text = String(Number(current.toFixed(decimals)))
  return `${text} ${units[index]}`
}

export function formatConnectionRate(value?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  if (value < 1024) return `${Math.round(value)} B/s`
  const units = ['KB', 'MB', 'GB', 'TB']
  let current = value / 1024
  let index = 0
  while (current >= 1024 && index < units.length - 1) {
    current /= 1024
    index += 1
  }
  const decimals = current < 100 ? 1 : 0
  return `${String(Number(current.toFixed(decimals)))} ${units[index]}/s`
}

export interface ConnectionFast {
  text: string
  muted: boolean
}

/** 手机行右上角：较快的方向；都是 0 是空闲；不知道写 UDP。 */
export function connectionMobileFast(row: Pick<ConnectionEntry, 'uploadRate' | 'downloadRate'>): ConnectionFast {
  const up = row.uploadRate
  const down = row.downloadRate
  if (up === undefined || down === undefined) return { text: 'UDP', muted: true }
  if (up === 0 && down === 0) return { text: '空闲', muted: true }
  if (up > down) return { text: `↑ ${formatConnectionRate(up)}`, muted: false }
  return { text: `↓ ${formatConnectionRate(down)}`, muted: false }
}

export function connectionTimeText(value?: string): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return [date.getHours(), date.getMinutes(), date.getSeconds()].map((part) => String(part).padStart(2, '0')).join(':')
}

/** 时长：不足一秒按“不到 1 秒”，分钟后的秒补零；超过一小时只写到分钟。 */
export function connectionDurationText(start: string, endedAt?: string, now = Date.now()): string {
  const from = new Date(start).getTime()
  const to = endedAt ? new Date(endedAt).getTime() : now
  if (!Number.isFinite(from) || !Number.isFinite(to) || to < from) return '—'
  const total = Math.floor((to - from) / 1000)
  if (total < 1) return '不到 1 秒'
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (days > 0) return hours > 0 ? `${days} 天 ${hours} 小时` : `${days} 天`
  if (hours > 0) return minutes > 0 ? `${hours} 小时 ${String(minutes).padStart(2, '0')} 分` : `${hours} 小时`
  if (minutes > 0) return `${minutes} 分 ${String(seconds).padStart(2, '0')} 秒`
  return `${seconds} 秒`
}

export function connectionRouteText(row: Pick<ConnectionEntry, 'group' | 'node'>): string {
  return [row.group, row.node].filter(Boolean).join(' · ') || '—'
}
