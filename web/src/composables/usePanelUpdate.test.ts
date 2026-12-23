import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRenderer, defineComponent, h, provide } from 'vue'
import type { PanelUpdateCheck, PanelUpdatePayload, PanelUpdateStatus } from '../types/api'

const { getJSON, postJSON, putJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), postJSON: vi.fn(), putJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON, postJSON, putJSON }
})

import {
  PANEL_RESTART_INTERVAL_MS, PANEL_RESTART_TIMEOUT_MS, injectPanelUpdate, isPrereleaseVersion,
  panelCheckOutcome, panelReleaseUrl, panelUpdateBlocked, panelUpdateKey, usePanelUpdate,
} from './usePanelUpdate'

const check = (overrides: Partial<PanelUpdateCheck> = {}): PanelUpdateCheck => ({
  current: 'v1.0.0', latest: 'v1.1.0', updateAvailable: true, checkedAt: '2026-12-23T10:03:00Z', ...overrides,
})
const status = (overrides: Partial<PanelUpdateStatus> = {}): PanelUpdateStatus => ({
  current: 'v1.0.0', binaryPath: '/usr/bin/kdae-panel', platform: 'linux/amd64', enabled: true, channel: 'stable', updatable: true, ...overrides,
})
const payload = (patch: Partial<PanelUpdatePayload> = {}): PanelUpdatePayload => ({ check: check(), status: status(), ...patch })

describe('panelCheckOutcome', () => {
  it('有新版本才归类为 available，并带上最新版本号', () => {
    expect(panelCheckOutcome(check())).toEqual({ kind: 'available', version: 'v1.1.0' })
    expect(panelCheckOutcome(check({ latest: 'v1.0.0', updateAvailable: false })).kind).toBe('latest')
  })

  it('检查失败原样给出原因', () => {
    expect(panelCheckOutcome(check({ updateAvailable: false, error: 'GitHub 限流' }))).toEqual({ kind: 'failed', reason: 'GitHub 限流' })
  })

  it('没有 latest 时区分开发版本和关掉检查', () => {
    expect(panelCheckOutcome(check({ current: 'dev', latest: undefined, updateAvailable: false })).kind).toBe('dev')
    expect(panelCheckOutcome(check({ current: 'v1.0.0', latest: undefined, updateAvailable: false })).kind).toBe('disabled')
    expect(panelCheckOutcome(undefined).kind).toBe('unknown')
  })
})

describe('panelUpdateBlocked', () => {
  it('能更新时不阻挡', () => {
    expect(panelUpdateBlocked(status())).toBe('')
  })

  it('部署配置关掉更新时不能更新，给出的说明和一般部署问题不同', () => {
    const disabled = panelUpdateBlocked(status({ enabled: false, updatable: false }))
    expect(disabled).not.toBe('')
    expect(disabled).not.toBe(panelUpdateBlocked(status({ updatable: false })))
    expect(panelUpdateBlocked(undefined)).not.toBe('')
  })

  it('其他不能更新的原因用后端原话', () => {
    expect(panelUpdateBlocked(status({ updatable: false, problem: '回滚副本路径已存在且不是普通文件' })))
      .toBe('回滚副本路径已存在且不是普通文件')
  })
})

describe('update helpers', () => {
  it('发布说明链接指向这个版本而不是 latest', () => {
    const url = panelReleaseUrl('v2.1.0-rc.1')
    expect(url.endsWith('/releases/tag/v2.1.0-rc.1')).toBe(true)
    expect(url).not.toContain('/latest')
  })

  it('只把预发布版本号认作预发布', () => {
    expect(isPrereleaseVersion('v1.0.0-rc.1')).toBe(true)
    expect(isPrereleaseVersion('v1.0.0')).toBe(false)
    expect(isPrereleaseVersion('dev')).toBe(false)
  })
})

describe('usePanelUpdate', () => {
  let reload: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-23T10:00:00Z'))
    getJSON.mockReset()
    postJSON.mockReset()
    putJSON.mockReset()
    reload = vi.fn()
    vi.stubGlobal('window', { location: { reload } })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('读取失败留下原因，重试成功后清掉', async () => {
    const update = usePanelUpdate()
    getJSON.mockRejectedValueOnce(new Error('连接不上'))
    await update.load()
    expect(update.loadError.value).toBe('连接不上')
    getJSON.mockResolvedValueOnce(payload())
    await update.load()
    expect(update.loadError.value).toBe('')
    expect(update.payload.value?.check.current).toBe('v1.0.0')
  })

  it('检查更新用检查接口的结果替换整份 payload，失败时留下原因', async () => {
    const update = usePanelUpdate()
    const checked = payload({ check: check({ latest: 'v2.0.0' }) })
    postJSON.mockResolvedValueOnce(checked)
    await update.check()
    expect(postJSON).toHaveBeenCalledWith('/api/v1/panel/update/check')
    expect(update.payload.value).toEqual(checked)

    postJSON.mockRejectedValueOnce(new Error('GitHub 限流'))
    await update.check()
    expect(update.checkError.value).toBe('GitHub 限流')
    expect(update.payload.value).toEqual(checked)
  })

  it('改更新通道立即保存并重新检查', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    const preview = payload({ status: status({ channel: 'preview' }) })
    putJSON.mockResolvedValueOnce({ status: preview.status })
    postJSON.mockResolvedValueOnce(preview)
    await update.setChannel('preview')
    expect(putJSON).toHaveBeenCalledWith('/api/v1/panel/update/preference', { channel: 'preview' })
    expect(postJSON).toHaveBeenCalledWith('/api/v1/panel/update/check')
    expect(update.payload.value?.status?.channel).toBe('preview')
  })

  it('改更新通道保存失败写原因且不改状态', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    putJSON.mockRejectedValueOnce(new Error('保存失败'))
    await update.setChannel('preview')
    expect(update.channelError.value).toBe('保存失败')
    expect(update.payload.value?.status?.channel).toBe('stable')
    expect(postJSON).not.toHaveBeenCalled()
  })

  it('不能更新时不发更新请求', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload({ status: status({ enabled: false, updatable: false }) })
    await update.startUpdate()
    expect(postJSON).not.toHaveBeenCalled()
    expect(update.run.value.kind).toBe('idle')
  })

  it('更新请求失败时把原因写进更新状态', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    postJSON.mockRejectedValueOnce(new Error('当前已经是 v1.1.0'))
    await update.startUpdate()
    expect(update.run.value).toEqual({ kind: 'failed', reason: '当前已经是 v1.1.0' })
  })

  it('下载完再等面板重启，健康接口报出目标版本后才刷新页面', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    postJSON.mockResolvedValueOnce({ job: { phase: 'downloading' } })
    await update.startUpdate()
    expect(update.run.value.kind).toBe('downloading')
    expect(postJSON).toHaveBeenCalledWith('/api/v1/panel/update', { version: 'v1.1.0' })

    getJSON.mockImplementation(async (path: string) => path === '/api/v1/health'
      ? { version: 'v1.0.0' }
      : payload({ job: { phase: 'applying' } }))
    await vi.advanceTimersByTimeAsync(PANEL_RESTART_INTERVAL_MS)
    expect(update.run.value.kind).toBe('restarting')
    expect(reload).not.toHaveBeenCalled()

    getJSON.mockImplementation(async (path: string) => path === '/api/v1/health' ? { version: 'v1.1.0' } : payload())
    await vi.advanceTimersByTimeAsync(PANEL_RESTART_INTERVAL_MS)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('更新任务失败保留原因并停止等待', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    postJSON.mockResolvedValueOnce({ job: { phase: 'downloading' } })
    await update.startUpdate()
    getJSON.mockImplementation(async (path: string) => path === '/api/v1/health'
      ? { version: 'v1.0.0' }
      : payload({ job: { phase: 'failed', error: '校验不过' } }))
    await vi.advanceTimersByTimeAsync(PANEL_RESTART_INTERVAL_MS)
    expect(update.run.value).toEqual({ kind: 'failed', reason: '校验不过' })
    const calls = getJSON.mock.calls.length
    await vi.advanceTimersByTimeAsync(PANEL_RESTART_TIMEOUT_MS)
    expect(getJSON).toHaveBeenCalledTimes(calls)
  })

  it('120 秒还没回来算等待超时', async () => {
    const update = usePanelUpdate()
    update.payload.value = payload()
    postJSON.mockResolvedValueOnce({ job: { phase: 'downloading' } })
    await update.startUpdate()
    getJSON.mockImplementation(async (path: string) => path === '/api/v1/health'
      ? { version: 'v1.0.0' }
      : payload())
    await vi.advanceTimersByTimeAsync(119_000)
    expect(update.run.value.kind).not.toBe('timeout')
    await vi.advanceTimersByTimeAsync(1_000)
    expect(update.run.value.kind).toBe('timeout')
    expect(reload).not.toHaveBeenCalled()
  })

  it('外壳挂载后 provide 的同一份状态被子组件直接拿到，并且只读取一次', async () => {
    getJSON.mockResolvedValue(payload())
    let shared: ReturnType<typeof usePanelUpdate> | undefined
    let provided: ReturnType<typeof usePanelUpdate> | undefined
    const child = defineComponent({
      setup() {
        shared = injectPanelUpdate()
        return () => h('span', 'child')
      },
    })
    const parent = defineComponent({
      setup() {
        provided = usePanelUpdate()
        provide(panelUpdateKey, provided)
        return () => h(child)
      },
    })
    // node 环境没有 DOM，用 Vue 的自定义渲染器挂载外壳，只看 provide/inject 和 onMounted。
    const renderer = createRenderer<any, any>({
      patchProp() {}, insert() {}, remove() {}, createElement: () => ({}), createText: () => ({}),
      createComment: () => ({}), setText() {}, setElementText() {}, parentNode: () => null, nextSibling: () => null,
    })
    const app = renderer.createApp(parent)
    app.mount({} as any)
    await Promise.resolve()
    await Promise.resolve()
    expect(shared).toBe(provided)
    expect(getJSON).toHaveBeenCalledTimes(1)
    app.unmount()
  })
})
