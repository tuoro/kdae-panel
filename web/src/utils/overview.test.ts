import { describe, expect, it } from 'vitest'
import type { ConnectionBucket, ConnectionsResponse, ServiceStatus, TrafficBucket, TrafficOutbound } from '../types/api'
import {
  connectionCurve,
  kernelVersion,
  niceCeiling,
  settledForAction,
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
    expect(niceCeiling(0.9)).toBe(1)
    expect(niceCeiling(1.1)).toBe(2)
    expect(niceCeiling(2.1)).toBe(5)
    expect(niceCeiling(5.1)).toBe(10)
    expect(niceCeiling(4_666_666)).toBe(5_000_000)
  })

  it('柱高是总字节除以观测秒数，两条网格线落在步长的 1 倍和 2 倍', () => {
    const chart = trafficChart([
      bucket({ upload: 150_000_000, download: 300_000_000, seconds: 150 }),
      bucket({ download: 1_050_000_000, seconds: 150 }),
      bucket({ upload: 1, download: 1, seconds: 0 }),
    ])
    expect(chart.maxRate).toBe(7_000_000)
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['5 MB/s', '10 MB/s'])
    expect(chart.ticks[0].bottom).toBeCloseTo(100 / 3)
    expect(chart.ticks[1].bottom).toBeCloseTo(200 / 3)
    expect(chart.bars[0]).toEqual({ at: 1_700_000_000, height: 20, live: false })
    expect(chart.bars[1]).toEqual({ at: 1_700_000_000, height: 140 / 3, live: false })
    expect(chart.bars[2]).toEqual({ at: 1_700_000_000, height: null, live: true })
    expect(chart.hasKnown).toBe(true)
  })

  it('步进落在 2×10ⁿ 时两条线是 2 和 4，顶是 6', () => {
    const chart = trafficChart([bucket({ upload: 600_000_000, seconds: 150 })])
    expect(chart.maxRate).toBe(4_000_000)
    expect(chart.ticks.map((tick) => tick.label)).toEqual(['2 MB/s', '4 MB/s'])
    expect(chart.ticks[0].bottom).toBeCloseTo(100 / 3)
    expect(chart.ticks[1].bottom).toBeCloseTo(200 / 3)
    expect(chart.bars[0].height).toBeCloseTo(2 / 3 * 100)
  })

  it('没有流量时步长最小 1 KB/s，不出现 1 B/s、2 B/s', () => {
    const knownZero = trafficChart([bucket({ seconds: 150 })])
    expect(knownZero.ticks.map((tick) => tick.label)).toEqual(['1 KB/s', '2 KB/s'])
    expect(knownZero.hasKnown).toBe(true)
    expect(knownZero.bars[0].height).toBe(0)
    const unknown = trafficChart([bucket({ upload: 999, download: 999, seconds: 0 })])
    expect(unknown.ticks.map((tick) => tick.label)).toEqual(['1 KB/s', '2 KB/s'])
    expect(unknown.hasKnown).toBe(false)
    expect(unknown.bars[0].height).toBeNull()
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
    const rows = trafficShare(items)
    expect(rows.map((row) => row.name)).toEqual(['A', 'B', 'C', 'F'])
    expect(rows.map((row) => row.percent)).toEqual([(60 / 105) * 100, (30 / 105) * 100, (10 / 105) * 100, (5 / 105) * 100])
  })

  it('第 6 个有流量的出站只进分母，不列出来，保持后端给的顺序', () => {
    const many = Array.from({ length: 6 }, (_, index) => outbound({ name: `${index}`, download: 6 - index }))
    const rows = trafficShare([many[2], many[0], many[1], ...many.slice(3)])
    expect(rows).toHaveLength(5)
    expect(rows.map((row) => row.name)).toEqual(['2', '0', '1', '3', '4'])
    expect(rows[1].percent).toBeCloseTo((6 / 21) * 100)
  })

  it('全部为零时没有行', () => {
    expect(trafficShare([outbound(), outbound()])).toEqual([])
    expect(trafficShare([])).toEqual([])
  })
})

describe('连接曲线', () => {
  const series: ConnectionBucket[] = Array.from({ length: 24 }, (_, index) => ({
    at: new Date(Date.UTC(2026, 0, 1, 10, 0, index * 37)).toISOString(),
    count: index,
  }))

  it('seriesSince 之前的桶不画线，位置保留，相邻点用平滑曲线', () => {
    const since = new Date(Date.UTC(2026, 0, 1, 10, 0, 37 * 10)).toISOString()
    const curve = connectionCurve(series, since)
    expect(curve.line.startsWith(`M${(10 * 1000 / 23).toFixed(1)} `)).toBe(true)
    expect(curve.line).not.toContain('M0.0')
    expect(curve.line).toContain('C')
    expect(curve.area.endsWith('Z')).toBe(true)
    expect(curve.area).toContain('C')
  })

  it('只有一个覆盖点时没有面积', () => {
    const curve = connectionCurve(series, series[23].at)
    expect(curve.line).toBe('M1000.0 6.0')
    expect(curve.area).toBe('')
  })

  it('空序列返回空路径', () => {
    expect(connectionCurve([])).toEqual({ line: '', area: '', width: 1000, height: 132 })
  })

  it('没有 seriesSince 时整段时间都算已覆盖，全零也画在底部', () => {
    const zeros = series.map((item) => ({ ...item, count: 0 }))
    const curve = connectionCurve(zeros)
    expect(curve.line.startsWith('M0.0 126.0')).toBe(true)
    expect(curve.line.endsWith('1000.0 126.0')).toBe(true)
    expect(curve.line).toContain('C')
  })
})

describe('流量时间刻度', () => {
  it('取前四个标注和最后，最后只写「现在」', () => {
    const buckets = Array.from({ length: 24 }, (_, index) => ({
      at: Math.floor(new Date(2026, 0, 1, 10, 0, 0).getTime() / 1000) + index * 150,
    }))
    const labels = trafficTimeLabels(buckets)
    expect(labels.map((label) => label.index)).toEqual([0, 6, 12, 18, 23])
    expect(labels[0].text).toBe('10:00')
    expect(labels.at(-1)?.text).toBe('现在')
    expect(labels.at(-1)?.left).toBe(100)
    expect(labels.find((label) => label.index === 18)?.wide).toBe(true)
  })
})

describe('内核版本', () => {
  it('unstable 只取 rNNNN，正式版保持原样', () => {
    expect(kernelVersion('unstable-20261218.r1635.dd083f')).toBe('r1635')
    expect(kernelVersion('unstable-20261218.r1635')).toBe('r1635')
    expect(kernelVersion('dae version v1.0.6')).toBe('v1.0.6')
    expect(kernelVersion('kdae r1635')).toBe('kdae r1635')
  })
})

describe('操作后的就绪判断', () => {
  function service(activeState = 'active'): ServiceStatus {
    return { name: 'dae.service', activeState }
  }
  function connections(overrides: Partial<ConnectionsResponse> = {}): ConnectionsResponse {
    return {
      serviceRunning: true,
      source: 'log',
      nativeApi: { supported: false, enabled: true, reachable: false },
      ...overrides,
    } as ConnectionsResponse
  }

  it('supported 为 false、enabled 为 true 且还读着日志时算未就绪', () => {
    expect(settledForAction(false, service(), connections())).toBe(false)
  })

  it('API 没开或来源已经是 api 时算就绪', () => {
    expect(settledForAction(false, service(), connections({ nativeApi: { supported: true, enabled: false, reachable: false } }))).toBe(true)
    expect(settledForAction(false, service(), connections({ source: 'api' }))).toBe(true)
  })

  it('过渡态 reloading、activating、deactivating 都继续等', () => {
    for (const state of ['reloading', 'activating', 'deactivating']) {
      expect(settledForAction(false, service(state), connections({ source: 'api' }))).toBe(false)
    }
  })

  it('停止要等到 inactive，不能把还没停下来当成已生效', () => {
    expect(settledForAction(true, service('active'), connections({ source: 'api' }))).toBe(false)
    expect(settledForAction(true, service('deactivating'), connections())).toBe(false)
    expect(settledForAction(true, service('inactive'), undefined)).toBe(true)
  })

  it('服务 failed 时立刻停，未运行或没有服务时不算就绪', () => {
    expect(settledForAction(false, service('failed'), undefined)).toBe(true)
    expect(settledForAction(false, service('inactive'), connections())).toBe(false)
    expect(settledForAction(false, undefined, connections())).toBe(false)
  })
})
