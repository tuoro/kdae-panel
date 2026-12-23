import { describe, expect, it } from 'vitest'
import type { PanelUpdateCheck, PanelUpdatePayload, PanelUpdateStatus } from '../types/api'
import { panelReleaseUrl, panelUpdateView } from './panelUpdate'

const view = (check: Partial<PanelUpdateCheck> = {}, status: Partial<PanelUpdateStatus> | null = {}, error?: string) => panelUpdateView({
  check: { current: 'v1.0.0', latest: 'v1.1.0', updateAvailable: true, checkedAt: '2026-12-23T10:03:00Z', ...check },
  status: status ? { current: 'v1.0.0', binaryPath: '/usr/bin/kdae-panel', platform: 'linux/amd64', enabled: true, channel: 'stable', updatable: true, ...status } : undefined,
} as PanelUpdatePayload, error)

describe('panelUpdateView', () => {
  it('有新版本：带版本号，能更新', () => {
    expect(view()).toMatchObject({ word: '有新版本', dot: 'warn', title: '有新版本 v1.1.0', version: 'v1.1.0', blocked: false })
    expect(view().notes).toHaveLength(1)
    expect(view().notes[0]).toMatch(/^现在是 v1\.0\.0，.+ 检查$/)
  })

  it('有新版本但不能在网页上更新：说明原因', () => {
    expect(view({}, { updatable: false, problem: '/usr/bin 不可写' })).toMatchObject({ version: 'v1.1.0', blocked: true })
    expect(view({}, { updatable: false, problem: '/usr/bin 不可写' }).notes[1]).toBe('/usr/bin 不可写')
    expect(view({}, null)).toMatchObject({ blocked: true })
    expect(view({}, null).notes[1]).toBeTruthy()
  })

  it('已是最新时不给版本号', () => {
    expect(view({ latest: 'v1.0.0', updateAvailable: false })).toMatchObject({ word: '已是最新', dot: 'ok' })
    expect(view({ latest: 'v1.0.0', updateAvailable: false }).version).toBeUndefined()
  })

  it('检查失败和请求失败都写原因，也不给更新', () => {
    expect(view({ error: 'GitHub 限流' })).toMatchObject({ word: '检查失败', dot: 'err', title: '检查失败：GitHub 限流' })
    expect(view({ error: 'GitHub 限流' }).version).toBeUndefined()
    expect(view({}, {}, '连接不上')).toMatchObject({ word: '检查失败', title: '检查失败：连接不上' })
    expect(panelUpdateView(undefined, '连接不上')).toMatchObject({ word: '检查失败', notes: [] })
  })

  it('没有最新版本时分清开发版和关掉检查', () => {
    expect(view({ current: 'dev', latest: undefined, updateAvailable: false }).word).toBe('开发版')
    expect(view({ current: 'v1.0.0', latest: undefined, updateAvailable: false }).word).toBe('不检查')
  })

  it('还没读到时不下结论', () => {
    expect(panelUpdateView()).toMatchObject({ word: '—' })
    expect(panelUpdateView().dot).toBeUndefined()
  })
})

it('发布说明指向这个版本而不是 latest', () => {
  expect(panelReleaseUrl('v2.1.0-rc.1')).toMatch(/\/releases\/tag\/v2\.1\.0-rc\.1$/)
})
