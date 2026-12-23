import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { postJSON } from '../api/client'
import type { ConnectionsResponse } from '../types/api'
import { nativeAPIPrompt, useNativeAPI } from './useNativeAPI'

vi.mock('../api/client', () => ({ postJSON: vi.fn() }))

function response(overrides: Partial<ConnectionsResponse>): ConnectionsResponse {
  return {
    serviceRunning: true,
    source: 'log',
    nativeApi: { supported: true, enabled: false, reachable: false },
    ...overrides,
  } as ConnectionsResponse
}

describe('nativeAPIPrompt', () => {
  it('有 API 但没开启时提示开启', () => {
    expect(nativeAPIPrompt(response({}))).toBe('offer')
  })
  it('旧版没有 API 时不提示', () => {
    expect(nativeAPIPrompt(response({ nativeApi: { supported: false, enabled: false, reachable: false } }))).toBe('none')
  })
  it('配置里开了、还读着日志时提示重启', () => {
    expect(nativeAPIPrompt(response({ nativeApi: { supported: false, enabled: true, reachable: false } }))).toBe('restart')
  })
  it('已经在用 API 时，短暂连不上也不催着重启', () => {
    expect(nativeAPIPrompt(response({ source: 'api', nativeApi: { supported: false, enabled: true, reachable: false } }))).toBe('none')
  })
  it('dae 没运行或还没读到数据时不提示', () => {
    expect(nativeAPIPrompt(response({ serviceRunning: false }))).toBe('none')
    expect(nativeAPIPrompt(null)).toBe('none')
  })
})

describe('useNativeAPI', () => {
  it('没成功时说原因，重试先清掉上一次的；成败都重读一次', async () => {
    const shown: string[] = []
    const reload = vi.fn(async () => {})
    const { enable, enabling } = useNativeAPI(ref(null), reload, (message) => { shown.push(message) })
    vi.mocked(postJSON)
      .mockRejectedValueOnce(new Error('dae 没能启动'))
      .mockResolvedValueOnce({ reachable: false, deferred: false, message: 'API 还没有响应' })
      .mockResolvedValueOnce({ reachable: true, deferred: false, message: '' })
    for (const expected of [['', 'dae 没能启动'], ['', 'API 还没有响应'], ['']]) {
      shown.length = 0
      await enable()
      expect(shown).toEqual(expected)
      expect(enabling.value).toBe(false)
    }
    expect(reload).toHaveBeenCalledTimes(3)
  })
})
