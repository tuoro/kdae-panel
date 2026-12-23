import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import type { InstallJob, PanelUpdatePayload } from '../types/api'

const { getJSON, postJSON, putJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), postJSON: vi.fn(), putJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => ({ ...await importOriginal<typeof import('../api/client')>(), getJSON, postJSON, putJSON }))

import { APIError } from '../api/client'
import { useConfirm } from './useConfirm'
import { usePanelUpdate } from './usePanelUpdate'

const NEW = 'v1.1.0'
const payload = (job: Partial<InstallJob> = {}, latest = NEW): PanelUpdatePayload => ({
  check: { current: 'v1.0.0', latest, updateAvailable: true, checkedAt: '2026-12-23T10:03:00Z' },
  status: { current: 'v1.0.0', binaryPath: '/usr/bin/kdae-panel', platform: 'linux/amd64', enabled: true, channel: 'stable', updatable: true },
  job: { phase: 'idle', ...job },
})
const running = (phase: InstallJob['phase'], o: Partial<InstallJob> = {}) => payload({ phase, source: 'panel' as InstallJob['source'], ref: NEW, ...o })
const reload = vi.fn()
/** 服务端：health 是正在运行的版本，state 是更新接口的返回；undefined 就是连不上。 */
let health: string | undefined
let state: PanelUpdatePayload | undefined

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { location: { reload } })
  for (const mock of [getJSON, postJSON, putJSON, reload]) mock.mockReset()
  health = 'v1.0.0'
  state = payload()
  getJSON.mockImplementation(async (url: string) => {
    const body = url.endsWith('/health') ? health && { version: health } : state
    if (!body) throw new Error('连不上')
    return body
  })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

async function started() {
  const panel = usePanelUpdate()
  await panel.load()
  postJSON.mockResolvedValueOnce({ job: running('downloading').job })
  const done = panel.update()
  useConfirm().settle(true)
  await done
  return panel
}

describe('读取和检查', () => {
  it('读取失败写原因，再读到就清掉', async () => {
    const panel = usePanelUpdate()
    state = undefined
    await panel.load()
    expect(panel.view.value.title).toBe('检查失败：连不上')
    state = payload()
    await panel.load()
    expect(panel.view.value.version).toBe(NEW)
  })

  it('检查失败时留着上次的结果', async () => {
    const panel = usePanelUpdate()
    await panel.load()
    postJSON.mockRejectedValueOnce(new Error('限流'))
    await panel.check()
    expect(postJSON).toHaveBeenCalledWith('/api/v1/panel/update/check')
    expect(panel.error.value).toBe('限流')
    expect(panel.payload.value).toEqual(payload())
  })

  it('改通道后马上按新通道检查', async () => {
    const panel = usePanelUpdate()
    postJSON.mockResolvedValueOnce(payload({}, 'v1.2.0-rc.1'))
    await panel.setChannel('preview')
    expect(putJSON).toHaveBeenCalledWith('/api/v1/panel/update/preference', { channel: 'preview' })
    expect(panel.view.value.version).toBe('v1.2.0-rc.1')
  })

  it('改通道失败只写在通道那一行', async () => {
    const panel = usePanelUpdate()
    await panel.load()
    putJSON.mockRejectedValueOnce(new Error('写不进去'))
    await panel.setChannel('preview')
    expect([panel.channelError.value, panel.error.value]).toEqual(['写不进去', ''])
    expect(postJSON).not.toHaveBeenCalled()
  })
})

describe('更新', () => {
  it('不确认就什么都不做', async () => {
    const panel = usePanelUpdate()
    await panel.load()
    const done = panel.update()
    useConfirm().settle(false)
    await done
    expect(postJSON).not.toHaveBeenCalled()
    expect(panel.step.value).toBe('')
  })

  it('下载、重启，等健康接口报出新版本才刷新页面', async () => {
    const panel = await started()
    expect(postJSON).toHaveBeenCalledWith('/api/v1/panel/update', { version: NEW })
    expect(panel.step.value).toBe('downloading')
    state = running('applying')
    await vi.advanceTimersByTimeAsync(2_000)
    expect(panel.step.value).toBe('restarting')
    health = state = undefined
    await vi.advanceTimersByTimeAsync(4_000)
    expect(panel.step.value).toBe('restarting')
    expect(reload).not.toHaveBeenCalled()
    health = NEW
    await vi.advanceTimersByTimeAsync(2_000)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('下载多久都等，停在重启两分钟才放弃', async () => {
    const panel = await started()
    state = running('downloading')
    await vi.advanceTimersByTimeAsync(8 * 60_000)
    expect(panel.step.value).toBe('downloading')
    state = undefined
    await vi.advanceTimersByTimeAsync(110_000)
    expect(panel.step.value).toBe('restarting')
    await vi.advanceTimersByTimeAsync(14_000)
    expect(panel.step.value).toBe('')
    expect(panel.failure.value).toContain('刷新页面')
  })

  it('失败写原因，不再等', async () => {
    const panel = await started()
    state = running('failed', { error: '校验不过' })
    await vi.advanceTimersByTimeAsync(2_000)
    expect([panel.step.value, panel.failure.value]).toEqual(['', '校验不过'])
    const calls = getJSON.mock.calls.length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(getJSON).toHaveBeenCalledTimes(calls)
  })

  it('刷新页面后接着显示正在进行的更新和上次的失败', async () => {
    const panel = usePanelUpdate()
    state = running('downloading')
    await panel.load()
    expect(panel.step.value).toBe('downloading')
    health = NEW
    await vi.advanceTimersByTimeAsync(2_000)
    expect(reload).toHaveBeenCalledTimes(1)

    const other = usePanelUpdate()
    state = running('failed', { error: '校验不过' })
    await other.load()
    expect([other.step.value, other.failure.value]).toEqual(['', '校验不过'])
  })

  it('退出登录后不再等，也不刷新页面', async () => {
    const scope = effectScope()
    const panel = scope.run(usePanelUpdate)!
    state = running('downloading')
    await panel.load()
    scope.stop()
    health = NEW
    await vi.advanceTimersByTimeAsync(10_000)
    expect(reload).not.toHaveBeenCalled()
  })

  it('以前那个版本的失败不算在现在这个版本头上', async () => {
    const panel = usePanelUpdate()
    state = running('failed', { error: '校验不过', ref: 'v1.0.9' })
    await panel.load()
    expect(panel.failure.value).toBe('')
  })

  it('没能开始就写原因；别处已经在更新就接着显示它', async () => {
    const panel = usePanelUpdate()
    await panel.load()
    const ask = async () => { const done = panel.update(); useConfirm().settle(true); await done }
    postJSON.mockRejectedValueOnce(new APIError(503, { error: { code: 'x', message: '不能更新' } }))
    await ask()
    expect([panel.step.value, panel.failure.value]).toEqual(['', '不能更新'])
    postJSON.mockRejectedValueOnce(new APIError(409, { error: { code: 'x', message: '已有更新任务正在执行' } }))
    state = running('downloading')
    await ask()
    expect([panel.step.value, panel.failure.value]).toEqual(['downloading', ''])
  })
})
