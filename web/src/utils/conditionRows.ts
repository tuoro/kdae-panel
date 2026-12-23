import { checkValues, splitValues, type Condition, type ConditionKind } from './rules'

/** 编辑栏里的一条条件；值一行一个，error 写在它下面。 */
export interface ConditionRow { name: string; not: boolean; text: string; error: string }

export const newRow = ({ name, options }: ConditionKind): ConditionRow => ({ name, not: false, text: options?.[0]?.value ?? '', error: '' })
export const toRow = ({ name, not, values }: Condition): ConditionRow => ({ name, not, text: values.join('\n'), error: '' })
export const toCondition = ({ name, not, text }: ConditionRow, kinds: readonly ConditionKind[]): Condition =>
  ({ name, not, values: splitValues(text, kinds.find((kind) => kind.name === name)?.whole) })

/** 把每条的问题写到 error 上，都没问题返回 true。 */
export function checkRows(rows: ConditionRow[], kinds: readonly ConditionKind[]): boolean {
  for (const row of rows) row.error = checkValues(toCondition(row, kinds).values, kinds.find((kind) => kind.name === row.name)?.check)
  return rows.every((row) => !row.error)
}
