import { describe, expect, it } from 'vitest'
import type { LogEntry } from '../types/api'
import { formatLogTime, normalizeLogLevel, prepareLogRow, segmentLogMessage, stripLogLevelPrefix } from './logs'

const entry = (overrides: Partial<LogEntry> = {}): LogEntry => ({
  timestamp: '2026-10-13T07:53:07.000Z', priority: 6, level: 'info', message: 'INFO Started dae',
  unit: 'dae.service', pid: '100', cursor: 'c1', ...overrides,
})

describe('日志分级', () => {
  it('把后端级别归到筛选档位', () => {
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
  it('跨天补月日', () => {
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
  })

  it('空值的键也标出，数字开头不当作键', () => {
    const message = 'pname= policy=fixed 9=nine trailing='
    const segments = segmentLogMessage(message)
    expect(segments.filter((part) => part.key).map((part) => part.text)).toEqual(['pname=', 'policy=', 'trailing='])
    expect(segments.map((part) => part.text).join('')).toBe(message)
  })

  it('行在 prepare 时确定 key、时间、级别与分段', () => {
    const row = prepareLogRow(entry({ level: 'warning', message: 'WARN pname= policy=fixed' }), new Date(2026, 9, 13, 16, 0, 0))
    expect(row.key).toBe('c1')
    expect(row.tone).toBe('warning')
    expect(row.message).toBe('pname= policy=fixed')
    expect(row.segments.filter((part) => part.key)).toHaveLength(2)
  })
})
