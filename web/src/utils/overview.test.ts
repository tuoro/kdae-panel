import { describe, expect, it } from 'vitest'
import type { ConnectionBucket, TrafficBucket, TrafficOutbound } from '../types/api'
import {
  connectionCurve,
  formatRate,
  formatTrafficBytes,
  niceCeiling,
  trafficChart,
  trafficShare,
  trafficTimeLabels,
} from './overview'

function bucket(overrides: Partial<TrafficBucket> = {}): TrafficBucket {
  return { at: 1_700_000_000, upload: 0, download: 0, seconds: 150, ...overrides }
}

function outbound(overrides: Partial<TrafficOutbound> = {}): TrafficOutbound {
  return { name: '代理', active: 0, upload: 0, download: 0, ...overrides }
}

describe('流量图刻度与柱高', () => {
  it('刻度向上取 1、2、5 乘十的幂', () => {
    expect(niceCeiling(0)).toBe(1)
    expect(niceCeiling(0.9)).toBe(1)
    expect(niceCeiling(1.1)).toBe(2)
    expect(niceCeiling(2.1)).toBe(5)
    expect(niceCeiling(5.1)).toBe(10)
    expect(niceCeiling(4_666_666)).toBe(5_000_000)
  })

  it('柱高是总字节除以观测秒数，两条网格线落在 1、2、5 序列上', () => {
    const chart = trafficChart([
      bucket({ upload: 150_000_000, download: 300_000_000, seconds: 150 }),
      bucket({ download: 1_050_000_000, seconds: 150 }),
      bucket({ upload: 1, download: 1, seconds: 0 }),
    ])
    // 3 MB/s、7 MB/s、未知；最大值 7 MB/s 按 15 MB/s 顶画，刻度是 5 / 10 MB/s
    expect(chart.maxRate).toBe(7_000_000)
    expect(chart.max).toBe(15_000_000)
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['5 MB/s', '10 MB/s'])
    expect(chart.ticks[0].bottom).toBeCloseTo(100 / 3)
    expect(chart.ticks[1].bottom).toBeCloseTo(200 / 3)
    expect(chart.bars[0]).toEqual({ height: 20, live: false })
    expect(chart.bars[1]).toEqual({ height: 140 / 3, live: false })
    expect(chart.bars[2]).toEqual({ height: null, live: true })
    expect(chart.hasKnown).toBe(true)
  })

  it('步进落在 2×10ⁿ 时下一条线取 5×10ⁿ，避免出现 4 的刻度', () => {
    // 4 MB/s ÷ 3 = 1.33…，步进取 2 MB/s；两条线是 2 和 5
    const chart = trafficChart([bucket({ upload: 600_000_000, seconds: 150 })])
    expect(chart.maxRate).toBe(4_000_000)
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['2 MB/s', '5 MB/s'])
    expect(chart.max).toBe(6_000_000)
    expect(chart.bars[0].height).toBeCloseTo(2 / 3 * 100)
  })

  it('全部秒数为 0 时没有已知柱子，不画成最矮的柱子', () => {
    const chart = trafficChart([bucket({ upload: 999, download: 999, seconds: 0 }), bucket({ seconds: 0 })])
    expect(chart.hasKnown).toBe(false)
    expect(chart.maxRate).toBeNull()
    expect(chart.bars.every((bar) => bar.height === null)).toBe(true)
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['1 B/s', '2 B/s'])
  })
})

describe('流量格式', () => {
  it('速度在 <100 时保留一位，整十的 10 不写成 10.0', () => {
    expect(formatRate(5_900_000)).toBe('5.9 MB/s')
    expect(formatRate(10_000_000)).toBe('10 MB/s')
    expect(formatRate(1_800_000)).toBe('1.8 MB/s')
    expect(formatRate(0)).toBe('0 B/s')
    expect(formatRate(Number.NaN)).toBe('—')
  })

  it('累计字节保留一位小数', () => {
    expect(formatTrafficBytes(68_100_000_000)).toBe('68.1 GB')
    expect(formatTrafficBytes(24_000_000_000)).toBe('24.0 GB')
    expect(formatTrafficBytes(3_800_000_000)).toBe('3.8 GB')
    expect(formatTrafficBytes(999)).toBe('999 B')
  })
})

describe('流量分布', () => {
  const items = [
    outbound({ name: 'A', upload: 10, download: 50 }), // 60
    outbound({ name: 'B', upload: 0, download: 30 }), // 30
    outbound({ name: 'C', upload: 0, download: 10 }), // 10
    outbound({ name: 'D', upload: 0, download: 0 }),
    outbound({ name: 'E', upload: 0, download: 0 }),
    outbound({ name: 'F', upload: 0, download: 5 }), // 第 6 个有流量的出站，被截掉
  ]

  it('只列有流量的前 5 个，百分比分母包含全部出站', () => {
    const result = trafficShare(items)
    expect(result.total).toBe(105)
    expect(result.rows.map((row) => row.name)).toEqual(['A', 'B', 'C', 'F'])
    expect(result.rows.map((row) => row.percent)).toEqual([(60 / 105) * 100, (30 / 105) * 100, (10 / 105) * 100, (5 / 105) * 100])
  })

  it('第 6 个有流量的出站只进分母，不列出来', () => {
    const many = Array.from({ length: 6 }, (_, index) => outbound({ name: `${index}`, download: 6 - index }))
    const result = trafficShare(many)
    expect(result.total).toBe(21)
    expect(result.rows).toHaveLength(5)
    expect(result.rows.map((row) => row.name)).toEqual(['0', '1', '2', '3', '4'])
    expect(result.rows[0].percent).toBeCloseTo((6 / 21) * 100)
  })

  it('全部为零时没有行', () => {
    expect(trafficShare([outbound(), outbound()])).toEqual({ rows: [], total: 0 })
    expect(trafficShare([])).toEqual({ rows: [], total: 0 })
  })
})

describe('连接曲线', () => {
  const series: ConnectionBucket[] = Array.from({ length: 24 }, (_, index) => ({
    at: new Date(Date.UTC(2026, 0, 1, 10, 0, index * 37)).toISOString(),
    count: index,
  }))

  it('seriesSince 之前的桶不画线，位置保留', () => {
    const since = new Date(Date.UTC(2026, 0, 1, 10, 0, 37 * 10)).toISOString()
    const curve = connectionCurve(series, since)
    expect(curve.coveredCount).toBe(14)
    // 第一个画出来的点 x 仍是第 10 个桶的位置，不是 0
    expect(curve.line.startsWith(`M${(10 * 1000 / 23).toFixed(1)} `)).toBe(true)
    expect(curve.line).not.toContain('M0.0')
    expect(curve.area.endsWith('Z')).toBe(true)
  })

  it('只有一个覆盖点时没有面积，也没有折线路径', () => {
    const curve = connectionCurve(series, series[23].at)
    expect(curve.coveredCount).toBe(1)
    expect(curve.line).toBe('M1000.0 6.0')
    expect(curve.area).toBe('')
  })

  it('空序列返回空路径', () => {
    expect(connectionCurve([])).toEqual({ line: '', area: '', coveredCount: 0, width: 1000, height: 132 })
  })

  it('没有 seriesSince 时整段时间都算已覆盖，全零也画在底部', () => {
    const zeros = series.map((item) => ({ ...item, count: 0 }))
    const curve = connectionCurve(zeros)
    expect(curve.coveredCount).toBe(24)
    expect(curve.line).toContain('1000.0 126.0')
  })
})

describe('流量时间刻度', () => {
  it('取第 1、7、13、19 根和最后，最后一项是「现在」', () => {
    const buckets = Array.from({ length: 24 }, (_, index) => ({
      at: Math.floor(new Date(2026, 0, 1, 10, 0, 0).getTime() / 1000) + index * 150,
    }))
    const labels = trafficTimeLabels(buckets)
    expect(labels.map((label) => label.index)).toEqual([0, 6, 12, 18, 23])
    expect(labels[0].text).toBe('10:00')
    expect(labels.at(-1)?.text).toMatch(/^现在 \d\d:\d\d$/)
    expect(labels.find((label) => label.index === 18)?.wide).toBe(true)
  })
})
