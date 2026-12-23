import { describe, expect, it } from 'vitest'
import type { ScheduleStatus } from '../types/api'
import { SUBSCRIPTION_UPDATE_OPTIONS, autoUpdateOptions, autoUpdatePayload } from './autoUpdate'

function schedule(patch: Partial<ScheduleStatus> = {}): ScheduleStatus {
  return { enabled: true, intervalMinutes: 60, ...patch }
}

describe('自动更新选项', () => {
  it('订阅页的 6 个间隔和文字保持不变', () => {
    expect(SUBSCRIPTION_UPDATE_OPTIONS.map((option) => option.label)).toEqual([
      '每 30 分钟', '每小时', '每 6 小时', '每 12 小时', '每天', '每周',
    ])
    expect(SUBSCRIPTION_UPDATE_OPTIONS.map((option) => option.value)).toEqual([30, 60, 360, 720, 1440, 10080])
  })

  it('组件自己加「不自动更新」，放在最前', () => {
    const options = autoUpdateOptions(schedule(), SUBSCRIPTION_UPDATE_OPTIONS)
    expect(options[0]).toEqual({ value: '', label: '不自动更新' })
    expect(options).toHaveLength(SUBSCRIPTION_UPDATE_OPTIONS.length + 1)
    expect(options[1]).toEqual({ value: '30', label: '每 30 分钟' })
  })

  it('未开启时选「不自动更新」，开启时选当前分钟数', () => {
    expect(autoUpdateOptions(schedule({ enabled: false }), SUBSCRIPTION_UPDATE_OPTIONS)[0].value).toBe('')
    expect(autoUpdateOptions(schedule({ enabled: true }), SUBSCRIPTION_UPDATE_OPTIONS)[0].value).toBe('')
  })

  it('服务端存着的未知分钟数也会显示出来', () => {
    const options = autoUpdateOptions(schedule({ intervalMinutes: 45 }), SUBSCRIPTION_UPDATE_OPTIONS)
    expect(options[1]).toEqual({ value: '45', label: '每 45 分钟' })
  })
})

describe('自动更新保存的请求体', () => {
  it('开启时用选中的分钟数', () => {
    expect(autoUpdatePayload('30', schedule())).toEqual({ enabled: true, intervalMinutes: 30 })
  })

  it('停用时保留原来的 intervalMinutes', () => {
    expect(autoUpdatePayload('', schedule({ intervalMinutes: 720 }))).toEqual({ enabled: false, intervalMinutes: 720 })
  })
})
