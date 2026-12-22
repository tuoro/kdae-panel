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

export interface ConnectionPathOptions {
  limit?: number
  id?: string
  /** 单条断开走 /connections/{id}，不带查询条件。 */
  single?: boolean
}

/** 读取列表、按条件断开和单条断开共用的地址；空条件自动省略。 */
export function connectionsPath(conditions: ConnectionConditions, options: ConnectionPathOptions = {}): string {
  const { limit, id, single } = options
  if (single) return id ? `/api/v1/connections/${encodeURIComponent(id)}` : '/api/v1/connections'
  const params = new URLSearchParams()
  const put = (key: string, value: string) => {
    const text = value.trim()
    if (text) params.set(key, text)
  }
  put('state', conditions.state)
  put('q', conditions.q)
  put('group', conditions.group)
  put('client', conditions.client)
  put('target', conditions.target)
  put('sort', conditions.sort)
  if (limit !== undefined) params.set('limit', String(limit))
  if (id) params.set('id', id)
  return `/api/v1/connections?${params.toString()}`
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
  let last = -1
  for (let index = latest.length - 1; index >= 0; index -= 1) {
    if (known.has(latest[index].id)) {
      last = index
      break
    }
  }
  return [
    ...shown.map((row) => fresh.get(row.id) ?? { ...row, uploadRate: undefined, downloadRate: undefined }),
    ...latest.slice(last + 1),
  ]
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

/** 速度：未知为「—」，0 写「0」，其余和概览共用 formatMetric。 */
export function connectionRate(value?: number): string {
  return value === 0 ? '0' : formatMetric(value, '/s')
}

/** 目标 host；IPv6 带端口时加方括号。 */
export function connectionTargetHost(row: Pick<ConnectionEntry, 'host' | 'port'>): string {
  if (!row.host) return '多个目标'
  if (row.port !== undefined && row.port !== 443 && row.host.includes(':') && !row.host.startsWith('[')) return `[${row.host}]`
  return row.host
}

export function connectionTargetText(row: Pick<ConnectionEntry, 'host' | 'port'>): string {
  if (!row.host) return '多个目标'
  if (row.port === undefined || row.port === 443) return row.host
  return `${connectionTargetHost(row)}:${row.port}`
}

export interface ConnectionFast {
  text: string
  muted: boolean
}

/** 手机行右上角：较快的方向；都是 0 是空闲；速度未知时 UDP 写 UDP，TCP 写「—」。 */
export function connectionMobileFast(row: Pick<ConnectionEntry, 'network' | 'uploadRate' | 'downloadRate'>): ConnectionFast {
  const up = row.uploadRate
  const down = row.downloadRate
  if (up === undefined || down === undefined) return { text: row.network === 'udp' ? 'UDP' : '—', muted: true }
  if (up === 0 && down === 0) return { text: '空闲', muted: true }
  if (up > down) return { text: `↑ ${connectionRate(up)}`, muted: false }
  return { text: `↓ ${connectionRate(down)}`, muted: false }
}

/** 时长与概览共用格式；时钟偏差导致结束早于开始时按 0 秒算。 */
export function connectionDurationText(start: string, endedAt?: string, now = Date.now()): string {
  const from = Date.parse(start)
  const to = endedAt ? Date.parse(endedAt) : now
  if (!Number.isFinite(from) || !Number.isFinite(to)) return '—'
  return formatElapsedSeconds(Math.max(0, Math.floor((to - from) / 1000)))
}
