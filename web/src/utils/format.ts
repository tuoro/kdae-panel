/**
 * 按 1000 进位的字节显示，概览页的内存、速度、累计流量共用一种单位。
 * suffix 传 '/s' 表示速度。
 */
export function formatMetric(value?: number, suffix = ''): string {
  if (value === undefined) return '—'
  if (value < 1000) return `${Math.round(value)} B${suffix}`
  const units = ['KB', 'MB', 'GB', 'TB']
  let current = value
  let index = -1
  do {
    current /= 1000
    index += 1
  } while (current >= 1000 && index < units.length - 1)
  const fixed = current >= 100 ? current.toFixed(0) : current.toFixed(1)
  const text = suffix.endsWith('/s') ? fixed.replace(/\.0$/, '') : fixed
  return `${text} ${units[index]}${suffix}`
}

export function formatBytes(value?: number, precision?: number): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  if (value < 1024) return `${value} B`
  const units = ['KiB', 'MiB', 'GiB', 'TiB']
  let current = value / 1024
  let unit = units[0]
  for (let index = 1; index < units.length && current >= 1024; index += 1) {
    current /= 1024
    unit = units[index]
  }
  return `${current.toFixed(precision ?? (current >= 100 ? 0 : 1))} ${unit}`
}

/** 把已经算好的非负秒数写成「天/小时/分/秒」；分和秒不补零。 */
export function formatElapsedSeconds(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remaining = seconds % 60
  if (days > 0) return `${days} 天 ${Math.floor((seconds % 86400) / 3600)} 小时`
  if (hours > 0) return `${hours} 小时 ${minutes} 分`
  if (minutes > 0) return `${minutes} 分 ${remaining} 秒`
  return `${remaining} 秒`
}

export function formatElapsedSince(value?: string, now = Date.now()): string {
  if (!value || !Number.isFinite(now)) return '—'
  const startedAt = Date.parse(value)
  if (!Number.isFinite(startedAt) || startedAt > now) return '—'
  return formatElapsedSeconds(Math.floor((now - startedAt) / 1000))
}

export function formatDateTime(value?: string): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function shortHash(value?: string): string {
  return value ? value.slice(0, 12) : '—'
}

/** 保存时间和备份列表用：今天/昨天显示相对日期，其余显示月-日（跨年带年份）。 */
export function formatRecentTime(value?: string, now = Date.now()): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || !Number.isFinite(now)) return '—'
  const pad = (part: number) => String(part).padStart(2, '0')
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const today = new Date(now)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((start - day) / 86400000)
  if (days === 0) return `今天 ${time}`
  if (days === 1) return `昨天 ${time}`
  if (date.getFullYear() === today.getFullYear()) return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
}

/** 登录有效期这类将来的时间：今天/明天说相对日期，其余给日期。 */
export function formatDueTime(value?: string, now = Date.now()): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime()) || !Number.isFinite(now)) return '—'
  const pad = (part: number) => String(part).padStart(2, '0')
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const today = new Date(now)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((day - start) / 86400000)
  if (days === 0) return `今天 ${time}`
  if (days === 1) return `明天 ${time}`
  const monthDay = `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
  return date.getFullYear() === today.getFullYear() ? monthDay : `${date.getFullYear()}-${monthDay}`
}

/** 自动更新的间隔：每 30 分钟、每小时、每天、每 2 周；除不尽就用小一级的单位。 */
export function formatInterval(minutes: number): string {
  const [size, unit] = ([[10080, '周'], [1440, '天'], [60, '小时']] as const).find(([each]) => minutes % each === 0) ?? [1, '分钟'] as const
  const count = minutes / size
  return count === 1 ? `每${unit}` : `每 ${count} ${unit}`
}
