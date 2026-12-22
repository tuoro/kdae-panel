import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../types/api'
import {
  countNewEntries,
  formatLogTime,
  mergeLogEntries,
  normalizeLogLevel,
  segmentLogMessage,
  stripLogLevelPrefix,
  toLogRows,
} from './logs'

const entry = (overrides: Partial<LogEntry> = {}): LogEntry => ({
  timestamp: '2026-10-13T07:53:07.000Z',
  priority: 6,
  level: 'info',
  message: 'INFO Started dae',
  unit: 'dae.service',
  pid: '100',
  ...overrides,
})

describe('日志分级', () => {
  it('把后端级别归到五个筛选项的四个档位', () => {
    expect(normalizeLogLevel('critical')).toBe('error')
    expect(normalizeLogLevel('error')).toBe('error')
    expect(normalizeLogLevel('warn')).toBe('warning')
    expect(normalizeLogLevel('warning')).toBe('warning')
    expect(normalizeLogLevel('notice')).toBe('info')
    expect(normalizeLogLevel('info')).toBe('info')
    expect(normalizeLogLevel('debug')).toBe('debug')
    expect(normalizeLogLevel('trace')).toBe('debug')
  })
})

describe('日志时间格式', () => {
  const now = new Date(2026, 9, 13, 16, 0, 0)
  it('今天只写时分秒', () => {
    expect(formatLogTime(new Date(2026, 9, 13, 8, 9, 10).toISOString(), now)).toBe('08:09:10')
  })
  it('跨天补上月日', () => {
    expect(formatLogTime(new Date(2026, 9, 12, 23, 59, 1).toISOString(), now)).toBe('10-12 23:59:01')
  })
  it('无法解析时保留原文', () => {
    expect(formatLogTime('not-a-date', now)).toBe('not-a-date')
  })
})

describe('消息去前缀和键值拆分', () => {
  it('去掉开头重复的级别词', () => {
    expect(stripLogLevelPrefix('DEBUG INFO DEBUG token=a=b status=ok')).toBe('token=a=b status=ok')
    expect(stripLogLevelPrefix('INFO Started dae')).toBe('Started dae')
    expect(stripLogLevelPrefix('plain INFO message')).toBe('plain INFO message')
  })

  it('只标出 key= 的键，拼回去逐字不变', () => {
    const message = stripLogLevelPrefix('DEBUG request completed pipeline=default elapsed_ms=9 token=a=b')
    const segments = segmentLogMessage(message)
    expect(segments.filter((part) => part.key).map((part) => part.text)).toEqual(['pipeline=', 'elapsed_ms=', 'token='])
    expect(segments.map((part) => part.text).join('')).toBe(message)
    expect(segments.map((part) => part.text).join('')).toBe(stripLogLevelPrefix('DEBUG request completed pipeline=default elapsed_ms=9 token=a=b'))
  })

  it('数字开头的词不当作键，空值不吞等号', () => {
    const message = '9=nine trailing= next=ok'
    const segments = segmentLogMessage(message)
    expect(segments.filter((part) => part.key).map((part) => part.text)).toEqual(['next='])
    expect(segments.map((part) => part.text).join('')).toBe(message)
  })
})

describe('攒新日志', () => {
  const older = entry({ timestamp: '2026-10-13T07:00:00.000Z', message: 'older', pid: '100' })
  const current = [entry({ timestamp: '2026-10-13T07:53:00.000Z', message: 'latest', pid: '100' }), older]

  it('没有新行时返回原数组引用', () => {
    const result = mergeLogEntries(current, [...current].reverse())
    expect(result.changed).toBe(false)
    expect(result.entries).toBe(current)
    expect(result.added).toBe(0)
  })

  it('有新行时按最新在前，并给出新增数量', () => {
    const fresh = entry({ timestamp: '2026-10-13T07:55:00.000Z', message: 'newest', pid: '200' })
    const result = mergeLogEntries(current, [older, fresh])
    expect(result.changed).toBe(true)
    expect(result.added).toBe(1)
    expect(result.entries[0]?.message).toBe('newest')
    expect(countNewEntries(current, [older, fresh])).toBe(1)
  })

  it('重复内容用出现次数生成稳定且不冲突的 key', () => {
    const duplicate = entry({ timestamp: '2026-10-13T07:53:00.000Z', message: 'latest', pid: '100' })
    const rows = toLogRows([...current, duplicate])
    expect(rows.map((row) => row.key).length).toBe(3)
    expect(new Set(rows.map((row) => row.key)).size).toBe(3)
    expect(rows.find((row) => row.entry.message === 'older')?.key).toBe(toLogRows(current).find((row) => row.entry.message === 'older')?.key)
    expect(rows[0]?.key).toBe(toLogRows(current)[0]?.key)
  })
})
