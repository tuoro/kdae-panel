import { describe, expect, it } from 'vitest'
import { formatBytes, formatElapsedSince, formatInterval, formatMetric, formatRecentTime } from './format'

describe('formatBytes', () => {
  it('允许运行指标保留固定精度', () => {
    expect(formatBytes(150.74 * 1024 * 1024)).toBe('151 MiB')
    expect(formatBytes(150.74 * 1024 * 1024, 1)).toBe('150.7 MiB')
  })
})

describe('formatMetric', () => {
  it('内存、速度、累计流量统一按 1000 进位', () => {
    expect(formatMetric(86 * 1000 * 1000)).toBe('86.0 MB')
    expect(formatMetric(5_900_000, '/s')).toBe('5.9 MB/s')
    expect(formatMetric(10_000_000, '/s')).toBe('10 MB/s')
    expect(formatMetric(68_100_000_000)).toBe('68.1 GB')
    expect(formatMetric(24_000_000_000)).toBe('24.0 GB')
    expect(formatMetric(999)).toBe('999 B')
  })

  it('内存缺失时保留破折号', () => {
    expect(formatMetric(undefined)).toBe('—')
  })
})

describe('formatElapsedSince', () => {
  it('按本次启动时间计算持续时长', () => {
    const startedAt = '2026-08-01T10:00:00Z'
    expect(formatElapsedSince(startedAt, Date.parse('2026-08-01T10:00:09Z'))).toBe('9 秒')
    expect(formatElapsedSince(startedAt, Date.parse('2026-08-01T11:02:03Z'))).toBe('1 小时 2 分')
    expect(formatElapsedSince(startedAt, Date.parse('2026-08-03T13:00:00Z'))).toBe('2 天 3 小时')
  })

  it('拒绝缺失、非法或未来的启动时间', () => {
    const now = Date.parse('2026-08-01T10:00:00Z')
    expect(formatElapsedSince(undefined, now)).toBe('—')
    expect(formatElapsedSince('不是时间', now)).toBe('—')
    expect(formatElapsedSince('2026-08-01T10:00:01Z', now)).toBe('—')
  })
})

describe('formatRecentTime', () => {
  it('昨天、今天、明天说相对日期，其余给日期，跨年带年份', () => {
    const now = new Date(2026, 11, 30, 10, 0).getTime()
    const at = (year: number, month: number, day: number) => formatRecentTime(new Date(year, month - 1, day, 6, 3).toISOString(), now)
    expect([at(2026, 12, 28), at(2026, 12, 29), at(2026, 12, 30), at(2026, 12, 31), at(2027, 1, 1)])
      .toEqual(['12-28 06:03', '昨天 06:03', '今天 06:03', '明天 06:03', '2027-01-01 06:03'])
  })

  it('缺失或非法时间给破折号', () => {
    expect([formatRecentTime(undefined), formatRecentTime('不是时间')]).toEqual(['—', '—'])
  })
})

describe('formatInterval', () => {
  it('用能除尽的最大单位', () => {
    expect([30, 60, 90, 360, 1440, 4320, 10080, 20160, 43200].map(formatInterval)).toEqual(['每 30 分钟', '每小时', '每 90 分钟', '每 6 小时', '每天', '每 3 天', '每周', '每 2 周', '每 30 天'])
  })
})
