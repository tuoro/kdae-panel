import type { LogEntry } from '../types/api'

export type LogTone = 'error' | 'warning' | 'info' | 'debug'
export type LogLevelFilter = 'all' | LogTone

export interface LogSegment {
  text: string
  key: boolean
}

export interface LogRow {
  key: string
  cursor: string
  tone: LogTone
  time: string
  message: string
  segments: LogSegment[]
  unit: string
  pid: string
  search: string
}

const LEVEL_PREFIX = /^(?:\s*\[[^\]]+\])?\s*(?:(?:PANIC|FATAL|CRITICAL|ERROR|WARN|WARNING|NOTICE|INFO|DEBUG|TRACE)\b[:\s-]*)+/
// 等号后允许空值：`pname= policy=fixed` 里的 pname= 也是键，不能让正则跳过它。
const FIELD = /([A-Za-z_][\w.-]*=)(\S*)/g

export function normalizeLogLevel(level: string): LogTone {
  const value = level.toLowerCase()
  if (value === 'critical' || value === 'fatal' || value === 'panic' || value === 'error' || value === 'err') return 'error'
  if (value === 'warn' || value === 'warning') return 'warning'
  if (value === 'debug' || value === 'trace') return 'debug'
  return 'info'
}

export function stripLogLevelPrefix(message: string): string {
  return message.replace(LEVEL_PREFIX, '')
}

export function segmentLogMessage(message: string): LogSegment[] {
  const segments: LogSegment[] = []
  let cursor = 0
  for (const match of message.matchAll(FIELD)) {
    const start = match.index
    const key = match[1] || ''
    const value = match[2] || ''
    if (start > cursor) segments.push({ text: message.slice(cursor, start), key: false })
    segments.push({ text: key, key: true })
    segments.push({ text: value, key: false })
    cursor = start + key.length + value.length
  }
  if (cursor < message.length) segments.push({ text: message.slice(cursor), key: false })
  return segments
}

const pad = (value: number) => String(value).padStart(2, '0')

export function formatLogTime(value: string, now = new Date()): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  const today = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  return today ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
}

// 行在收到时一次算好，模板只渲染结果；cursor 是 journald 游标，也是稳定的列表 key。
export function prepareLogRow(entry: LogEntry, now = new Date()): LogRow {
  const message = stripLogLevelPrefix(entry.message)
  return {
    key: entry.cursor,
    cursor: entry.cursor,
    tone: normalizeLogLevel(entry.level),
    time: formatLogTime(entry.timestamp, now),
    message,
    segments: segmentLogMessage(message),
    unit: entry.unit ?? '',
    pid: entry.pid ?? '',
    search: `${message} ${entry.unit ?? ''} ${entry.pid ?? ''}`.toLowerCase(),
  }
}
