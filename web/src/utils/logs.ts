import type { LogEntry } from '../types/api'
export type LogTone = 'error' | 'warning' | 'info' | 'debug'
export type LogLevelFilter = 'all' | LogTone
export const LOG_PAGE_SIZE = 200
export const MAX_LOG_LIMIT = 500
export interface LogRow {
  key: string
  entry: LogEntry
}
export interface LogSegment {
  text: string
  key: boolean
}
const LEVEL_PREFIX = /^(?:\s*\[[^\]]+\])?\s*(?:(?:PANIC|FATAL|CRITICAL|ERROR|WARN|WARNING|NOTICE|INFO|DEBUG|TRACE)\b[:\s-]*)+/
const FIELD = /([A-Za-z_][\w.-]*=)(\S+)/g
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
// key=value 的键标成次要色，值和其他正文保持原样；拼回去必须与去掉前缀后的正文逐字相同。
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
// 今天只写时分秒；跨天补上月日，保留秒，便于和 journald 对齐。
export function formatLogTime(value: string, now = new Date()): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  const today = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  return today ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`
}
export function logEntryKey(entry: LogEntry): string {
  return [entry.timestamp, entry.priority, entry.level, entry.unit ?? '', entry.pid ?? '', entry.message].join('\u0001')
}
export function sortLogEntries(entries: readonly LogEntry[]): LogEntry[] {
  return [...entries].sort((left, right) => {
    const timeDiff = Date.parse(right.timestamp) - Date.parse(left.timestamp)
    if (timeDiff !== 0 && !Number.isNaN(timeDiff)) return timeDiff
    return String(right.priority ?? 0).localeCompare(String(left.priority ?? 0))
  })
}
export function toLogRows(entries: readonly LogEntry[]): LogRow[] {
  const seen = new Map<string, number>()
  return sortLogEntries(entries).map((entry) => {
    const base = logEntryKey(entry)
    const occurrence = seen.get(base) ?? 0
    seen.set(base, occurrence + 1)
    return { key: occurrence ? `${base}\u0002${occurrence}` : base, entry }
  })
}
// 没有新行时返回原数组引用，避免整表重渲染。
export function mergeLogEntries(current: readonly LogEntry[], incoming: readonly LogEntry[]): { entries: LogEntry[]; added: number; changed: boolean } {
  const currentRows = toLogRows(current)
  const nextRows = toLogRows(incoming)
  if (nextRows.length === currentRows.length && nextRows.every((row, index) => row.key === currentRows[index]?.key)) {
    return { entries: current as LogEntry[], added: 0, changed: false }
  }
  const currentKeys = new Set(currentRows.map((row) => row.key))
  const added = nextRows.reduce((count, row) => count + (currentKeys.has(row.key) ? 0 : 1), 0)
  return { entries: nextRows.map((row) => row.entry), added, changed: true }
}
export function countNewEntries(current: readonly LogEntry[], incoming: readonly LogEntry[]): number {
  const currentKeys = new Set(toLogRows(current).map((row) => row.key))
  return toLogRows(incoming).reduce((count, row) => count + (currentKeys.has(row.key) ? 0 : 1), 0)
}
