import type { ScheduleStatus } from '../types/api'

/** 一个间隔选项：分钟数加显示文字。组件自己补上「不自动更新」。 */
export interface AutoUpdateOption {
  value: number
  label: string
}

/** 订阅自动刷新用的间隔；Geo 自动更新会在第 2 轮传自己的选项。 */
export const SUBSCRIPTION_UPDATE_OPTIONS: readonly AutoUpdateOption[] = [
  { value: 30, label: '每 30 分钟' },
  { value: 60, label: '每小时' },
  { value: 360, label: '每 6 小时' },
  { value: 720, label: '每 12 小时' },
  { value: 1440, label: '每天' },
  { value: 10080, label: '每周' },
]

/** 下拉选项：不自动更新在最前，服务端存着的未知分钟数也照样显示。 */
export function autoUpdateOptions(
  current: ScheduleStatus | null | undefined,
  options: readonly AutoUpdateOption[],
): { value: string; label: string }[] {
  const value = current?.enabled ? String(current.intervalMinutes) : ''
  const listed = options.map((option) => ({ value: String(option.value), label: option.label }))
  const unknown = value && !listed.some((option) => option.value === value)
    ? [{ value, label: `每 ${value} 分钟` }]
    : []
  return [{ value: '', label: '不自动更新' }, ...unknown, ...listed]
}

/** 停用时间隔留着不变，下次开启还是原来的节奏。 */
export function autoUpdatePayload(next: string, current: ScheduleStatus): { enabled: boolean; intervalMinutes: number } {
  return { enabled: next !== '', intervalMinutes: Number(next) || current.intervalMinutes }
}
