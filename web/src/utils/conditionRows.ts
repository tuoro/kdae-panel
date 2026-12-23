import { checkValues, splitValues, type Condition, type ConditionKind } from './rules'

export interface ConditionRow { name: string; not: boolean; text: string; error: string }

export function newRow(kind: ConditionKind): ConditionRow {
  return { name: kind.name, not: false, text: kind.options?.[0]?.value ?? '', error: '' }
}

export function toRow(condition: Condition): ConditionRow {
  return { name: condition.name, not: condition.not, text: condition.values.join('\n'), error: '' }
}

export function toCondition(row: ConditionRow, kinds: readonly ConditionKind[]): Condition {
  const kind = kinds.find((item) => item.name === row.name)!
  return { name: row.name, not: row.not, values: splitValues(row.text, kind.whole) }
}

/** 把每行的问题写到 error 上，都没问题返回 true。 */
export function checkRows(rows: ConditionRow[], kinds: readonly ConditionKind[]): boolean {
  for (const row of rows) {
    const kind = kinds.find((item) => item.name === row.name)
    row.error = kind ? checkValues(toCondition(row, kinds).values, kind.check) : '不认识这种条件'
  }
  return rows.every((row) => row.error === '')
}
