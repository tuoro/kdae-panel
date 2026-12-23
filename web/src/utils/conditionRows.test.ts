import { describe, expect, it } from 'vitest'
import { checkRows, newRow, toCondition, toRow, type ConditionRow } from './conditionRows'
import { GROUP_KINDS } from './group'
import { requestRules } from './dns'

describe('条件行', () => {
  it('新行按种类取默认值，pick 种类用空文本', () => {
    expect(newRow({ name: 'a', label: 'A' })).toEqual({ name: 'a', not: false, text: '', error: '' })
    expect(newRow({ name: 'b', label: 'B', options: [{ value: 'x', label: 'X' }] }).text).toBe('x')
    expect(newRow(GROUP_KINDS[1]).text).toBe('')
  })
  it('行和条件互相转换，whole 不拆逗号，普通种类仍按换行和逗号拆', () => {
    const row = { name: 'name', not: true, text: "a.com\nb.com", error: '' }
    expect(toCondition(row, GROUP_KINDS)).toEqual({ name: 'name', not: true, values: ['a.com', 'b.com'] })
    expect(toRow({ name: 'name', not: false, values: ['a', 'b'] })).toEqual({ name: 'name', not: false, text: 'a\nb', error: '' })
    const keyword = { name: 'keyword', not: false, text: '新加坡, 日本\n台湾', error: '' }
    expect(toCondition(keyword, GROUP_KINDS).values).toEqual(['新加坡, 日本', '台湾'])
    const kinds = requestRules(['upstream']).kinds
    const domain = { name: kinds[0].name, not: false, text: 'a.com, b.com', error: '' }
    expect(toCondition(domain, kinds).values).toEqual(['a.com', 'b.com'])
  })
  it('空值、坏正则写到行上并阻止提交；修好后恢复', () => {
    const rows: ConditionRow[] = [
      { name: 'name', not: false, text: '', error: '' },
      { name: 'regex', not: false, text: '[', error: '' },
    ]
    expect(checkRows(rows, GROUP_KINDS)).toBe(false)
    expect(rows[0].error).toContain('这里还没有填')
    expect(rows[1].error).toContain('正则写法不对')
    rows[0].text = 'hk01'
    rows[1].text = '^(?!.*过期).*$'
    expect(checkRows(rows, GROUP_KINDS)).toBe(true)
    expect(rows.every((row) => row.error === '')).toBe(true)
  })
})
