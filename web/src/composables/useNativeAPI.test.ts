import { describe, expect, it } from 'vitest'
import type { ConnectionsResponse } from '../types/api'
import { nativeAPIPrompt } from './useNativeAPI'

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
