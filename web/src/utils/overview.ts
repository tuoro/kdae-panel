import type { ConnectionBucket, TrafficBucket, TrafficOutbound } from '../types/api'

export interface TrafficBar {
  /** 柱子相对图高的百分比；null 表示这个桶的 seconds 是 0，画不出来。 */
  height: number | null
  live: boolean
}

export interface TrafficTick {
  value: number
  label: string
  /** 距图底边的百分比。 */
  bottom: number
}

export interface TrafficChart {
  bars: TrafficBar[]
  ticks: TrafficTick[]
  /** 图的顶对应多少字节/秒。 */
  max: number
  maxRate: number | null
  hasKnown: boolean
}

export interface TrafficShareRow {
  name: string
  bytes: number
  /** 0–100，分母是全部出站的累计字节。 */
  percent: number
}

export interface TrafficTimeLabel {
  index: number
  text: string
  wide: boolean
}

export interface ConnectionCurve {
  line: string
  area: string
  coveredCount: number
  width: number
  height: number
}

export const CONNECTION_CURVE_WIDTH = 1000
export const CONNECTION_CURVE_HEIGHT = 132

function isFiniteNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0
}

function trailingZero(text: string): string {
  return text.replace(/\.0$/, '')
}

/** 字节/秒，按 1000 进位；给图上的刻度和右上角速度共用。 */
export function formatRate(value: number): string {
  if (!isFiniteNonNegative(value)) return '—'
  if (value < 1000) return `${Math.round(value)} B/s`
  const units = ['KB/s', 'MB/s', 'GB/s', 'TB/s']
  let current = value
  let index = -1
  do {
    current /= 1000
    index += 1
  } while (current >= 1000 && index < units.length - 1)
  const text = current >= 100 ? current.toFixed(0) : trailingZero(current.toFixed(1))
  return `${text} ${units[index]}`
}

/** 流量分布的累计字节，按 1000 进位，保留一位小数（24.0 GB 这种也保留）。 */
export function formatTrafficBytes(value: number): string {
  if (!isFiniteNonNegative(value)) return '—'
  if (value < 1000) return `${Math.round(value)} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let current = value
  let index = -1
  do {
    current /= 1000
    index += 1
  } while (current >= 1000 && index < units.length - 1)
  const text = current >= 100 ? current.toFixed(0) : current.toFixed(1)
  return `${text} ${units[index]}`
}

/** 向上取到 1、2、5 乘十的幂。0 返回 1。 */
export function niceCeiling(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1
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
 * 两条网格线的刻度都取 1、2、5 乘十的幂；图的顶留出足够空间，
 * 所以最高的柱子不会顶到卡边。
 */
export function trafficChart(buckets: readonly TrafficBucket[]): TrafficChart {
  const rates = buckets.map((bucket) => {
    if (!Number.isFinite(bucket.seconds) || bucket.seconds <= 0) return null
    if (!isFiniteNonNegative(bucket.upload) || !isFiniteNonNegative(bucket.download)) return null
    return (bucket.upload + bucket.download) / bucket.seconds
  })
  const known = rates.filter((rate): rate is number => rate !== null)
  const hasKnown = known.length > 0
  const maxRate = hasKnown ? Math.max(...known) : null
  const step = niceCeiling((maxRate ?? 0) / 3)
  const base = 10 ** Math.floor(Math.log10(step))
  const mantissa = Math.round(step / base)
  // 2×10ⁿ 的下一条 1/2/5 序列是 5×10ⁿ；用 6×10ⁿ 做顶，5×10ⁿ 仍在图内。
  const [lower, upper, max] = mantissa === 2
    ? [2 * base, 5 * base, 6 * base]
    : mantissa === 5
      ? [5 * base, 10 * base, 15 * base]
      : [base, 2 * base, 3 * base]
  const ticks: TrafficTick[] = [lower, upper].map((value) => ({
    value,
    label: formatRate(value),
    bottom: (value / max) * 100,
  }))
  const last = buckets.length - 1
  return {
    bars: rates.map((rate, index) => ({
      height: rate === null ? null : (rate / max) * 100,
      live: index === last,
    })),
    ticks,
    max,
    maxRate,
    hasKnown,
  }
}

/** 流量分布只列有流量的前 5 个出站，百分比分母是全部出站。 */
export function trafficShare(outbounds: readonly TrafficOutbound[]): { rows: TrafficShareRow[]; total: number } {
  const all = outbounds.map((outbound) => ({
    name: outbound.name,
    bytes: outbound.upload + outbound.download,
  }))
  const total = all.reduce((sum, outbound) => sum + (isFiniteNonNegative(outbound.bytes) ? outbound.bytes : 0), 0)
  if (total <= 0) return { rows: [], total: 0 }
  const rows = all
    .filter((outbound) => isFiniteNonNegative(outbound.bytes) && outbound.bytes > 0)
    .sort((left, right) => right.bytes - left.bytes || left.name.localeCompare(right.name))
    .slice(0, 5)
    .map((outbound) => ({ ...outbound, percent: (outbound.bytes / total) * 100 }))
  return { rows, total }
}

function clockText(at: number): string {
  const date = new Date(at * 1000)
  if (Number.isNaN(date.getTime())) return '—'
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 时间标在第 1、7、13、19 根（这里按 0 开始就是 0、6、12、18）和最后。 */
export function trafficTimeLabels(buckets: readonly Pick<TrafficBucket, 'at'>[]): TrafficTimeLabel[] {
  if (buckets.length === 0) return []
  const indexes = [0, 6, 12, 18, buckets.length - 1]
    .filter((index, position, all) => index >= 0 && index < buckets.length && all.indexOf(index) === position)
  return indexes.map((index) => ({
    index,
    text: index === buckets.length - 1 ? `现在 ${clockText(buckets[index].at)}` : clockText(buckets[index].at),
    wide: index === 18,
  }))
}

/**
 * 曲线只画 seriesSince 之后的桶；之前的 x 位置保有空隙，不把不知道的时间画成 0。
 * 返回的 line/area 是给 viewBox 1000×132 的 SVG path。
 */
export function connectionCurve(series: readonly ConnectionBucket[], seriesSince?: string): ConnectionCurve {
  const width = CONNECTION_CURVE_WIDTH
  const height = CONNECTION_CURVE_HEIGHT
  if (series.length === 0) return { line: '', area: '', coveredCount: 0, width, height }
  const since = seriesSince ? Date.parse(seriesSince) : Number.NaN
  const peak = Math.max(1, ...series.map((bucket) => bucket.count))
  const step = series.length > 1 ? width / (series.length - 1) : width
  const points = series.map((bucket, index) => ({
    x: index * step,
    y: height - (bucket.count / peak) * (height - 12) - 6,
    covered: Number.isNaN(since) || Date.parse(bucket.at) >= since,
  }))
  const covered = points.filter((point) => point.covered)
  const line = covered.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
  const area = covered.length > 1
    ? `${line} L${covered[covered.length - 1].x.toFixed(1)} ${height} L${covered[0].x.toFixed(1)} ${height} Z`
    : ''
  return { line, area, coveredCount: covered.length, width, height }
}
