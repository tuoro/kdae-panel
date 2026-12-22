import { describe, expect, it } from 'vitest'
import type { ConnectionEntry } from '../types/api'
import { formatElapsedSeconds, formatMetric } from './format'
import {
  connectionDurationText,
  connectionMobileFast,
  connectionRate,
  connectionTargetHost,
  connectionTargetText,
  connectionsPath,
  hasConnectionFilters,
  holdRows,
  markConnectionEnded,
} from './connections'

const at = '2026-08-01T14:20:01Z'
const baseConditions = { state: 'active' as const, q: '', group: '', client: '', target: '', sort: '' as const }

function row(id: string, overrides: Partial<ConnectionEntry> = {}): ConnectionEntry {
  return {
    id,
    state: 'active',
    at,
    network: 'tcp',
    client: '192.0.2.10',
    host: `${id}.example.com`,
    port: 443,
    upload: 10,
    download: 20,
    uploadRate: 1,
    downloadRate: 2,
    ...overrides,
  }
}

describe('connection paths and filters', () => {
  it('首次请求只有 state 和 limit，空条件与空 sort 省略', () => {
    expect(connectionsPath(baseConditions, { limit: 200 })).toBe('/api/v1/connections?state=active&limit=200')
  })
  it('条件、排序、limit、selected 共用一个地址，单条断开走路径', () => {
    expect(connectionsPath({
      state: 'active', q: '  GitHub  ', group: '代理', client: '192.0.2.1', target: 'github.com', sort: 'speed',
    }, { limit: 400, id: 'c_f_1' })).toBe(
      '/api/v1/connections?state=active&q=GitHub&group=%E4%BB%A3%E7%90%86&client=192.0.2.1&target=github.com&sort=speed&limit=400&id=c_f_1',
    )
    expect(connectionsPath({ ...baseConditions, state: 'closed', sort: 'traffic' }, { limit: 200 })).toBe(
      '/api/v1/connections?state=closed&sort=traffic&limit=200',
    )
    expect(connectionsPath(baseConditions)).toBe('/api/v1/connections?state=active')
  })
  it('断开复用同一地址，单条用编码后的路径', () => {
    expect(connectionsPath({ ...baseConditions, q: 'api ', group: '代理', client: '192.0.2.1', target: 'api.example.com', sort: 'traffic' })).toBe(
      '/api/v1/connections?state=active&q=api&group=%E4%BB%A3%E7%90%86&client=192.0.2.1&target=api.example.com&sort=traffic',
    )
    expect(connectionsPath(baseConditions, { id: 'c_f_1', single: true })).toBe('/api/v1/connections/c_f_1')
    expect(connectionsPath(baseConditions, { id: 'a/b', single: true })).toBe('/api/v1/connections/a%2Fb')
  })
  it('搜索、去向、客户端、目标都算筛选；页签和排序不算', () => {
    expect(hasConnectionFilters(baseConditions)).toBe(false)
    expect(hasConnectionFilters({ ...baseConditions, state: 'closed', sort: 'speed' })).toBe(false)
    expect(hasConnectionFilters({ ...baseConditions, q: '  ' })).toBe(false)
    for (const patch of [{ q: 'a' }, { group: 'g' }, { client: 'c' }, { target: 't' }]) {
      expect(hasConnectionFilters({ ...baseConditions, ...patch })).toBe(true)
    }
  })
})

describe('holdRows', () => {
  it('顺序不动、在的行更新数字、不在的速度未知并报告最新前缀变化', () => {
    const shown = [row('a', { download: 20 }), row('b', { download: 30 })]
    const latest = [row('c'), row('a', { download: 99, downloadRate: 8 })]
    const result = holdRows(shown, latest)
    expect(result.map((item) => item.id)).toEqual(['a', 'b'])
    expect(result[0]).toMatchObject({ download: 99, downloadRate: 8 })
    expect(result[1]).toMatchObject({ uploadRate: undefined, downloadRate: undefined, download: 30 })
    expect(shown[1]?.downloadRate).toBe(2)
  })
  it('加载更多时把最后已显示行之后的新行接到末尾，不把顶部新连接接过去', () => {
    const shown = [row('a'), row('b')]
    const latest = [row('new'), row('a', { download: 7 }), row('b', { download: 8 }), row('c'), row('d')]
    const result = holdRows(shown, latest)
    expect(result.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(result[0]?.download).toBe(7)
    expect(result[1]?.download).toBe(8)
  })
  it('空列表直接取最新一份', () => {
    expect(holdRows([], [row('a'), row('b')]).map((item) => item.id)).toEqual(['a', 'b'])
  })
})

describe('connection display helpers', () => {
  it('速度和字节与概览的 formatMetric 一致，0 单独写 0', () => {
    expect(connectionRate(0)).toBe('0')
    expect(connectionRate(undefined)).toBe('—')
    expect(connectionRate(1_008_000)).toBe(formatMetric(1_008_000, '/s'))
    expect(connectionRate(1_008_000)).toBe('1 MB/s')
    expect(connectionRate(52 * 1024)).toBe(formatMetric(52 * 1024, '/s'))
  })
  it('目标带端口，443 不写；IPv6 行和 title 都加方括号', () => {
    expect(connectionTargetText({ host: 'github.com', port: 443 })).toBe('github.com')
    expect(connectionTargetText({ host: 'time.apple.com', port: 123 })).toBe('time.apple.com:123')
    expect(connectionTargetText({ host: '2001:db8::1', port: 5228 })).toBe('[2001:db8::1]:5228')
    expect(connectionTargetHost({ host: '2001:db8::1', port: 5228 })).toBe('[2001:db8::1]')
    expect(connectionTargetHost({ host: '2001:db8::1', port: 443 })).toBe('2001:db8::1')
    expect(connectionTargetText({})).toBe('多个目标')
  })
  it('手机右上角较快方向、空闲，未知按协议显示 UDP 或 —', () => {
    expect(connectionMobileFast({ network: 'tcp', uploadRate: 1000, downloadRate: 5000 })).toEqual({ text: '↓ 5 KB/s', muted: false })
    expect(connectionMobileFast({ network: 'tcp', uploadRate: 5000, downloadRate: 1000 })).toEqual({ text: '↑ 5 KB/s', muted: false })
    expect(connectionMobileFast({ network: 'tcp', uploadRate: 0, downloadRate: 0 })).toEqual({ text: '空闲', muted: true })
    expect(connectionMobileFast({ network: 'tcp', uploadRate: undefined, downloadRate: undefined })).toEqual({ text: '—', muted: true })
    expect(connectionMobileFast({ network: 'udp', uploadRate: undefined, downloadRate: undefined })).toEqual({ text: 'UDP', muted: true })
  })
  it('时长与现有格式一致（分秒不补零），负数按 0', () => {
    expect(formatElapsedSeconds(62)).toBe('1 分 2 秒')
    expect(connectionDurationText(at, at)).toBe('0 秒')
    expect(connectionDurationText(at, '2026-08-01T14:20:02Z')).toBe('1 秒')
    expect(connectionDurationText(at, '2026-08-01T14:25:03Z')).toBe('5 分 2 秒')
    expect(connectionDurationText(at, '2026-08-01T17:46:01Z')).toBe('3 小时 26 分')
    expect(connectionDurationText(at, '2026-08-01T14:19:59Z')).toBe('0 秒')
    expect(connectionDurationText(at, undefined, new Date('2026-08-01T14:32:09Z').getTime())).toBe('12 分 8 秒')
    expect(connectionDurationText(at, 'invalid')).toBe('—')
  })
  it('详情找不到时保留最后一份并标已结束、速度未知', () => {
    const ended = markConnectionEnded(row('a'), '2026-08-01T14:21:00Z')
    expect(ended).toMatchObject({ id: 'a', state: 'closed', endedAt: '2026-08-01T14:21:00Z', uploadRate: undefined, downloadRate: undefined, download: 20 })
  })
})
