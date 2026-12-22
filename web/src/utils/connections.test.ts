import { describe, expect, it } from 'vitest'
import type { ConnectionEntry } from '../types/api'
import {
  connectionConditionKey,
  connectionDurationText,
  connectionFilterQuery,
  connectionMobileFast,
  connectionQuery,
  connectionTargetText,
  defaultConnectionConditions,
  formatConnectionBytes,
  formatConnectionRate,
  hasConnectionFilters,
  markConnectionEnded,
  mergeConnectionRows,
} from './connections'

const at = '2026-08-01T14:20:01Z'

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

describe('connection queries', () => {
  it('首次请求只带 state 和 limit', () => {
    expect(connectionQuery(defaultConnectionConditions(), 200)).toBe('/api/v1/connections?state=active&limit=200')
  })
  it('条件与排序、limit、selected 一起发送，关闭页签不带 sort', () => {
    expect(connectionQuery({
      state: 'active', q: '  GitHub  ', group: '代理', client: '192.0.2.1', target: 'github.com', sort: 'speed',
    }, 400, 'c_f_1')).toBe(
      '/api/v1/connections?state=active&q=GitHub&group=%E4%BB%A3%E7%90%86&client=192.0.2.1&target=github.com&sort=speed&limit=400&id=c_f_1',
    )
    expect(connectionQuery({ ...defaultConnectionConditions(), state: 'closed', sort: 'traffic' }, 200)).toBe(
      '/api/v1/connections?state=closed&limit=200',
    )
  })
  it('断开条件不带排序和翻页参数', () => {
    expect(connectionFilterQuery({
      state: 'active', q: 'api ', group: '代理', client: '192.0.2.1', target: 'api.example.com', sort: 'traffic',
    })).toBe('state=active&q=api&group=%E4%BB%A3%E7%90%86&client=192.0.2.1&target=api.example.com')
  })
  it('搜索、去向、客户端、目标都算筛选；页签和排序不算', () => {
    const base = defaultConnectionConditions()
    expect(hasConnectionFilters(base)).toBe(false)
    expect(hasConnectionFilters({ ...base, state: 'closed', sort: 'speed' })).toBe(false)
    expect(hasConnectionFilters({ ...base, q: '  ' })).toBe(false)
    for (const patch of [{ q: 'a' }, { group: 'g' }, { client: 'c' }, { target: 't' }]) {
      expect(hasConnectionFilters({ ...base, ...patch })).toBe(true)
    }
    expect(connectionConditionKey(base)).toBe(connectionConditionKey({ ...base, q: '  ' }))
  })
})

describe('mergeConnectionRows', () => {
  it('顶部或条件刚变直接换成最新一份', () => {
    expect(mergeConnectionRows([row('a'), row('b')], [row('c'), row('a')], 'replace')).toEqual({
      rows: [row('c'), row('a')], banner: false,
    })
    expect(mergeConnectionRows([], [row('a')], 'poll')).toEqual({ rows: [row('a')], banner: false })
  })
  it('往下翻时顺序不动、在的行更新数字、不在的速度未知，并报告顺序变化', () => {
    const displayed = [row('a', { download: 20 }), row('b', { download: 30 })]
    const incoming = [row('c'), row('a', { download: 99, downloadRate: 8 })]
    const result = mergeConnectionRows(displayed, incoming, 'poll')
    expect(result.banner).toBe(true)
    expect(result.rows.map((item) => item.id)).toEqual(['a', 'b'])
    expect(result.rows[0]).toMatchObject({ download: 99, downloadRate: 8 })
    expect(result.rows[1]).toMatchObject({ uploadRate: undefined, downloadRate: undefined, download: 30 })
    expect(displayed[1]?.downloadRate).toBe(2)
  })
  it('编号和顺序一致时不出提示，只更新数字', () => {
    const result = mergeConnectionRows([row('a'), row('b')], [row('a', { uploadRate: 5 }), row('b')], 'poll')
    expect(result.banner).toBe(false)
    expect(result.rows[0]?.uploadRate).toBe(5)
  })
  it('加载更多时保留已有行和顺序，新编号接在后面', () => {
    const result = mergeConnectionRows([row('a'), row('b')], [row('b', { download: 7 }), row('c'), row('a')], 'append')
    expect(result.rows.map((item) => item.id)).toEqual(['a', 'b', 'c'])
    expect(result.rows[0]?.download).toBe(20)
    expect(result.rows[1]?.download).toBe(7)
    expect(result.banner).toBe(true)
    expect(mergeConnectionRows([row('a')], [row('a'), row('b')], 'append')).toMatchObject({ banner: false })
  })
})

describe('connection display helpers', () => {
  it('目标带端口，443 不写；没有目标显示多个目标', () => {
    expect(connectionTargetText({ host: 'github.com', port: 443 })).toBe('github.com')
    expect(connectionTargetText({ host: 'time.apple.com', port: 123 })).toBe('time.apple.com:123')
    expect(connectionTargetText({ host: '2001:db8::1', port: 8080 })).toBe('[2001:db8::1]:8080')
    expect(connectionTargetText({})).toBe('多个目标')
  })
  it('字节、速度、0 和未知分开', () => {
    expect(formatConnectionBytes(undefined)).toBe('—')
    expect(formatConnectionBytes(0)).toBe('0 B')
    expect(formatConnectionBytes(14 * 1024)).toBe('14 KB')
    expect(formatConnectionBytes(5 * 1024 * 1024)).toBe('5 MB')
    expect(formatConnectionBytes(1.84 * 1024 ** 3)).toBe('1.84 GB')
    expect(formatConnectionBytes(100 * 1024)).toBe('100 KB')
    expect(formatConnectionRate(0)).toBe('0')
    expect(formatConnectionRate(undefined)).toBe('—')
    expect(formatConnectionRate(52 * 1024)).toBe('52 KB/s')
  })
  it('手机右上角较快方向、空闲和未知', () => {
    expect(connectionMobileFast({ uploadRate: 1024, downloadRate: 5 * 1024 }) ).toEqual({ text: '↓ 5 KB/s', muted: false })
    expect(connectionMobileFast({ uploadRate: 5 * 1024, downloadRate: 1024 })).toEqual({ text: '↑ 5 KB/s', muted: false })
    expect(connectionMobileFast({ uploadRate: 0, downloadRate: 0 })).toEqual({ text: '空闲', muted: true })
    expect(connectionMobileFast({ uploadRate: undefined, downloadRate: undefined })).toEqual({ text: 'UDP', muted: true })
  })
  it('时长格式', () => {
    expect(connectionDurationText(at, at)).toBe('不到 1 秒')
    expect(connectionDurationText(at, '2026-08-01T14:20:02Z')).toBe('1 秒')
    expect(connectionDurationText(at, '2026-08-01T14:25:03Z')).toBe('5 分 02 秒')
    expect(connectionDurationText(at, '2026-08-01T17:46:01Z')).toBe('3 小时 26 分')
    expect(connectionDurationText(at, undefined, new Date('2026-08-01T14:32:09Z').getTime())).toBe('12 分 08 秒')
    expect(connectionDurationText(at, 'invalid')).toBe('—')
  })
  it('详情找不到时保留最后一份并标已结束、速度未知', () => {
    const ended = markConnectionEnded(row('a'), '2026-08-01T14:21:00Z')
    expect(ended).toMatchObject({ id: 'a', state: 'closed', endedAt: '2026-08-01T14:21:00Z', uploadRate: undefined, downloadRate: undefined, download: 20 })
  })
})
