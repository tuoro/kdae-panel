// 来源仓库：tuoro/kixdns-panel（web/src/ui/digits.ts）；GPL-3.0。
export interface DigitCell {
  char: string
  changed: boolean
}

/**
 * 按右对齐逐位比较两次显示的数字，标出变了的那几位。
 *
 * 数字刷新时只让变了的位滚动，没变的不动；右对齐是因为数字从个位开始变，
 * 位数增加时左边多出来的位一律算变了。第一次显示没有「上一次」，一位都不动。
 *
 * Compare two renderings of a number right-aligned and mark the positions
 * that changed. On refresh only the changed positions roll; alignment is
 * from the right because numbers change from the units up, and positions
 * added on the left when the number grows all count as changed. The first
 * rendering has nothing to compare against, so nothing moves.
 */
export function diffDigits(previous: string | null, next: string): DigitCell[] {
  if (previous === null) return [...next].map((char) => ({ char, changed: false }))
  const before = [...previous]
  const after = [...next]
  const offset = before.length - after.length
  return after.map((char, index) => ({ char, changed: before[index + offset] !== char }))
}

/**
 * 数字是不是变大了：变大往上滚，变小往下滚。只比较单位相同的两次（千分位、小数点、空格不算单位）；
 * 单位变了（「9,999 万」到「1 亿」）或读不出数时按变大算，计数类的数字几乎只会变大。
 *
 * Whether the number grew: it rolls up when it grows and down when it shrinks. Only two renderings with the
 * same unit are compared (grouping commas, decimal points and spaces are not units); a changed unit (9,999 万
 * to 1 亿) or an unreadable value counts as growing, since counters almost only grow.
 */
export function rollsUp(previous: string, next: string): boolean {
  const unit = (text: string) => text.replace(/[\d.,\s]/g, '')
  const amount = (text: string) => Number(text.replace(/[^\d.]/g, ''))
  return unit(previous) !== unit(next) || !(amount(next) < amount(previous))
}
