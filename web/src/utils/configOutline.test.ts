import { describe, expect, it } from 'vitest'
import { flattenOutline, outlineSections } from './configOutline'
import type { DaeOutline } from '../types/api'

const outline: DaeOutline = {
  version: 'v1.0.6',
  leaves: [],
  structure: [
    {
      name: 'Global', mapping: 'global', structure: [
        { name: 'LogLevel', mapping: 'log_level', type: 'string', defaultValue: 'info' },
        { name: 'Flags', mapping: 'flags', structure: [{ name: 'Extra', mapping: 'extra', required: true, isArray: true }] },
      ],
    },
    { name: 'Routing', mapping: 'routing', structure: [{ name: 'Fallback', mapping: 'fallback', desc: 'fallback outbound' }] },
  ],
}
describe('configOutline', () => {
  it('拍平嵌套路径并保留必填/可重复', () => {
    const rows = flattenOutline(outline)
    expect(rows.map((row) => row.path)).toEqual(['log_level', 'flags', 'flags.extra', 'fallback'])
    expect(rows.find((row) => row.path === 'flags.extra')?.type).toBe('必填 · 可重复')
  })
  it('global 段用中文名称和说明，其他段保留 dae 原文', () => {
    const rows = flattenOutline(outline)
    expect(rows.find((row) => row.path === 'log_level')?.name).toBe('日志级别')
    expect(rows.find((row) => row.path === 'fallback')?.description).toBe('fallback outbound')
  })
  it('段列表来自顶层 mapping', () => {
    expect(outlineSections(outline)).toEqual([{ value: 'global', label: 'global' }, { value: 'routing', label: 'routing' }])
  })
})
