export interface Notice {
  /** 不写就是提醒色。 */
  tone?: 'err' | 'off'
  lines: string[]
  /** 按钮上的字；没有就没有按钮。 */
  action?: string
}
