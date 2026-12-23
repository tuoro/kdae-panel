import { describe, expect, it } from 'vitest'
import { lineDiff } from './lineDiff'

describe('lineDiff', () => {
  it('相同内容没有改动', () => {
    expect(lineDiff('a\nb\n', 'a\nb\n')).toEqual({ lines: [], changes: 0 })
  })
  it('相邻改行只算一处，并给出上下文、行号和方向', () => {
    const result = lineDiff('a\nb\nc\nd\ne', 'a\nB\nC\nd\ne')
    expect(result?.changes).toBe(1)
    expect(result?.lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'context', oldLine: 1, newLine: 1, text: 'a' }),
      expect.objectContaining({ kind: 'remove', oldLine: 2, text: 'b' }),
      expect.objectContaining({ kind: 'add', newLine: 2, text: 'B' }),
      expect.objectContaining({ kind: 'remove', oldLine: 3, text: 'c' }),
      expect.objectContaining({ kind: 'add', newLine: 3, text: 'C' }),
    ]))
  })
  it('隔开的两处改动算两处，长段未变折成 skip', () => {
    const before = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join('\n')
    const after = before.replace('line 2', 'changed 2').replace('line 19', 'changed 19')
    const result = lineDiff(before, after)
    expect(result?.changes).toBe(2)
    expect(result?.lines.some((line) => line.kind === 'skip' && line.text === '未变内容')).toBe(true)
  })
  it('头部和尾部插入各算一处', () => {
    const result = lineDiff('a\nb', 'top\na\nb\nend')
    expect(result?.changes).toBe(2)
    expect(result?.lines.some((line) => line.kind === 'add' && line.text === 'top')).toBe(true)
    expect(result?.lines.some((line) => line.kind === 'add' && line.text === 'end')).toBe(true)
  })
  it('插入段含空行、原文以换行结尾时仍只算一处', () => {
    const before = 'global {\n  wan_interface: auto\n}\n'
    const after = 'dns {\n  upstream {\n  }\n}\n'
    const withBlock = `${before}${after}`
    const result = lineDiff(before, withBlock)
    expect(result?.changes).toBe(1)
    expect(result?.lines.find((line) => line.kind === 'context')?.oldLine).toBe(1)
    expect(result?.lines.find((line) => line.kind === 'add' && line.text === 'dns {')?.newLine).toBe(4)
  })
  it('编辑距离超过 400 返回 null，调用方用「多处」兜底', () => {
    const before = Array.from({ length: 500 }, (_, index) => `old ${index}`).join('\n')
    const after = Array.from({ length: 500 }, (_, index) => `new ${index}`).join('\n')
    expect(lineDiff(before, after)).toBeNull()
  })
  it('3000 行首尾各改一处仍精确且不超上限', () => {
    const before = Array.from({ length: 3000 }, (_, index) => `line ${index + 1}`)
    const after = [...before]
    after[0] = 'changed start'
    after[2999] = 'changed end'
    const result = lineDiff(before.join('\n'), after.join('\n'))
    expect(result?.changes).toBe(2)
    expect(result?.lines.some((line) => line.text === 'changed start')).toBe(true)
  })
})
