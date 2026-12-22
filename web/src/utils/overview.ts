import type { ConnectionBucket, ConnectionsResponse, ServiceStatus, TrafficBucket, TrafficOutbound } from '../types/api'
import { formatMetric } from './format'

export interface TrafficChart {
  bars: Array<{ at: number; height: number | null; live: boolean }>
  ticks: Array<{ label: string; bottom: number }>
  maxRate: number | null
  hasKnown: boolean
}

export interface ConnectionCurve {
  line: string
  area: string
  width: number
  height: number
}

export interface TrafficTimeLabel {
  index: number
  text: string
  left: number
  wide: boolean
}

export const CONNECTION_CURVE_WIDTH = 1000
export const CONNECTION_CURVE_HEIGHT = 132

/** 向上取到 1、2、5 乘十的幂。0 返回 1。 */
export function niceCeiling(value: number): number {
  if (value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const base = 10 ** exponent
  const normalized = value / base
  if (normalized <= 1 + 1e-12) return base
  if (normalized <= 2 + 1e-12) return 2 * base
  if (normalized <= 5 + 1e-12) return 5 * base
  return 10 * base
}

/**
 * 柱高 = (上传 + 下载) ÷ seconds；seconds 为 0 的位置留空。
 * 两条等距网格线画在步长的 1 倍和 2 倍处，图顶是 3 倍。
 */
export function trafficChart(buckets: readonly TrafficBucket[]): TrafficChart {
  const rates = buckets.map((bucket) => bucket.seconds > 0
    ? (bucket.upload + bucket.download) / bucket.seconds
    : null)
  const known = rates.filter((rate): rate is number => rate !== null)
  const hasKnown = known.length > 0
  const maxRate = hasKnown ? Math.max(...known) : null
  // 没有流量时也不要出现 1 B/s、2 B/s 的刻度。
  const step = Math.max(1000, niceCeiling((maxRate ?? 0) / 3))
  const top = step * 3
  const ticks = [step, step * 2].map((value) => ({
    label: formatMetric(value, '/s'),
    bottom: (value / top) * 100,
  }))
  const last = buckets.length - 1
  return {
    bars: rates.map((rate, index) => ({
      at: buckets[index].at,
      height: rate === null ? null : (rate / top) * 100,
      live: index === last,
    })),
    ticks,
    maxRate,
    hasKnown,
  }
}

/** 流量分布只列有流量的前 5 个出站，百分比分母是全部出站；后端已经排好序。 */
export function trafficShare(outbounds: readonly TrafficOutbound[]) {
  const total = outbounds.reduce((sum, outbound) => sum + outbound.upload + outbound.download, 0)
  if (total === 0) return []
  return outbounds
    .filter((outbound) => outbound.upload + outbound.download > 0)
    .slice(0, 5)
    .map((outbound) => {
      const bytes = outbound.upload + outbound.download
      return { name: outbound.name, bytes, percent: (bytes / total) * 100 }
    })
}

function clockText(at: number): string {
  const date = new Date(at * 1000)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 时间标在第 1、7、13、19 根（这里按 0 开始就是 0、6、12、18）和最后；最后只写「现在」。 */
export function trafficTimeLabels(buckets: readonly Pick<TrafficBucket, 'at'>[]): TrafficTimeLabel[] {
  if (buckets.length === 0) return []
  const indexes = [0, 6, 12, 18, buckets.length - 1]
    .filter((index, position, all) => index >= 0 && index < buckets.length && all.indexOf(index) === position)
  const last = buckets.length - 1
  return indexes.map((index) => ({
    index,
    text: index === last ? '现在' : clockText(buckets[index].at),
    left: buckets.length > 1 ? (index / (buckets.length - 1)) * 100 : 0,
    wide: index === 18,
  }))
}

/**
 * 曲线只画 seriesSince 之后的桶；之前的 x 位置保有空隙，不把不知道的时间画成 0。
 * 相邻点用水平切线的三次贝塞尔曲线连接，和样稿一致。
 */
export function connectionCurve(series: readonly ConnectionBucket[], seriesSince?: string): ConnectionCurve {
  const width = CONNECTION_CURVE_WIDTH
  const height = CONNECTION_CURVE_HEIGHT
  if (series.length === 0) return { line: '', area: '', width, height }
  const since = seriesSince ? Date.parse(seriesSince) : Number.NaN
  const peak = Math.max(1, ...series.map((bucket) => bucket.count))
  const step = series.length > 1 ? width / (series.length - 1) : width
  const covered = series
    .map((bucket, index) => ({
      x: index * step,
      y: height - (bucket.count / peak) * (height - 12) - 6,
      covered: Number.isNaN(since) || Date.parse(bucket.at) >= since,
    }))
    .filter((point) => point.covered)
  const line = covered.map((point, index) => {
    if (index === 0) return `M${point.x.toFixed(1)} ${point.y.toFixed(1)}`
    const previous = covered[index - 1]
    const middle = ((previous.x + point.x) / 2).toFixed(1)
    return `C${middle} ${previous.y.toFixed(1)} ${middle} ${point.y.toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`
  }).join(' ')
  const area = covered.length > 1
    ? `${line} L${covered[covered.length - 1].x.toFixed(1)} ${height} L${covered[0].x.toFixed(1)} ${height} Z`
    : ''
  return { line, area, width, height }
}

/** 内核版本只显示 rNNNN；正式版本号保持原样。 */
export function kernelVersion(version?: string): string {
  const text = (version ?? '').replace(/^dae\s+version\s+/i, '').trim()
  const match = text.match(/(?:^|[.-])(r\d+)(?=[.-]|$)/)
  return match ? match[1] : text
}

/** 操作后等待的条件：服务跑起来了，且 API 没开或连接来源已经是 API；failed 也立刻停。 */
export function settledForAction(
  service: ServiceStatus | undefined,
  connections: ConnectionsResponse | undefined,
): boolean {
  if (!service) return false
  if (service.activeState === 'failed') return true
  if (service.activeState !== 'active' || !connections) return false
  return !connections.nativeApi.enabled || connections.source === 'api'
}
