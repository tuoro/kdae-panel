import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'
import type { ConnectionsResponse } from '../types/api'

const { getJSON, postJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), postJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => ({ ...await importOriginal<typeof import('../api/client')>(), getJSON, postJSON }))

import { SLOW_POLL_TIMEOUT_MS } from '../api/client'
import { useConfirm } from './useConfirm'
import { useAPINotice } from './useAPINotice'

const options = {
  without: '无法测试，但仍可编辑。',
  unsupported: '当前 dae 不支持规则测试，无法测试，但仍可编辑。',
  failed: '测试规则失败',
  checking: '正在检查 dae 的规则测试接口…',
}

const connections = (overrides: Partial<ConnectionsResponse> = {}) =>
  ({ serviceRunning: true, source: 'log', nativeApi: { supported: true, enabled: false, reachable: false }, ...overrides }) as ConnectionsResponse

async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await Promise.resolve()
  await nextTick()
}

describe('useAPINotice', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })
  afterEach(() => {
    useConfirm().settle(false)
  })

  it('没有失败就没有说明，也不问 dae 状态', () => {
    const { notice } = useAPINotice(ref(null), vi.fn(async () => {}), options)
    expect(notice.value).toBeNull()
    expect(getJSON).not.toHaveBeenCalled()
  })

  it('每次读失败都重新问一次 dae 状态，先检查、再按结果给开启或重启按钮', async () => {
    const failure = ref<{ code: string; message: string } | null>(null)
    const reload = vi.fn(async () => {})
    vi.mocked(getJSON).mockResolvedValueOnce(connections())
    const { notice, actionLabel } = useAPINotice(failure, reload, options)
    expect(notice.value).toBeNull()

    failure.value = { code: 'dae_api_disabled', message: '没有开启' }
    await nextTick()
    expect(notice.value).toEqual({ text: options.checking, reason: 'checking' })
    await flush()
    expect(getJSON).toHaveBeenCalledExactlyOnceWith('/api/v1/connections', { timeoutMs: SLOW_POLL_TIMEOUT_MS })
    expect(notice.value).toEqual({ text: `dae 的 API 没有开启，${options.without}`, action: 'enable', reason: 'disabled' })
    expect(actionLabel.value).toBe('开启 API')

    vi.mocked(getJSON).mockResolvedValueOnce(connections({ nativeApi: { supported: false, enabled: true, reachable: false } }))
    failure.value = { code: 'dae_api_unreachable', message: '连不上' }
    await nextTick()
    await flush()
    expect(getJSON).toHaveBeenCalledTimes(2)
    expect(notice.value).toEqual({ text: `配置里已经开启 API，重启 dae 后生效。现在${options.without}`, action: 'enable', reason: 'restart' })
    expect(actionLabel.value).toBe('重启 dae')
  })

  it('问不到 dae 状态时写原因，给重试', async () => {
    const failure = ref<{ code: string; message: string } | null>(null)
    vi.mocked(getJSON).mockRejectedValueOnce(new Error('连不上'))
    const { notice } = useAPINotice(failure, vi.fn(async () => {}), options)
    failure.value = { code: 'dae_api_unreachable', message: '连接被拒绝' }
    await nextTick()
    await flush()
    expect(notice.value).toEqual({ text: `${options.failed}：连接被拒绝`, action: 'retry', reason: 'failed' })
  })

  it('确认开启后把失败原因交给 enableError，并重读一次', async () => {
    const failure = ref<{ code: string; message: string } | null>(null)
    const reload = vi.fn(async () => {})
    vi.mocked(getJSON).mockResolvedValueOnce(connections())
    const { notice, enableError, enabling, confirmEnable } = useAPINotice(failure, reload, options)
    failure.value = { code: 'dae_api_disabled', message: '没有开启' }
    await nextTick()
    await flush()
    expect(notice.value?.action).toBe('enable')

    vi.mocked(postJSON).mockRejectedValueOnce(new Error('dae 没能启动'))
    confirmEnable()
    useConfirm().settle(true)
    await flush()
    expect(enableError.value).toBe('dae 没能启动')
    expect(enabling.value).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
