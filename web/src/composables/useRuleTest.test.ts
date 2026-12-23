import { afterEach, describe, expect, it, vi } from 'vitest'
import { APIError } from '../api/client'
import type { TraceResponse } from '../types/api'

const { getJSON, postJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), postJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON, postJSON }
})

import { useRuleTest } from './useRuleTest'
import { routingRules } from '../utils/routing'
import { ruleTestView } from '../utils/ruleTest'

const emptyTrace: TraceResponse = { results: [], lookups: [] }

afterEach(() => {
  vi.clearAllMocks()
})

describe('useRuleTest', () => {
  it('看不懂的输入不发请求', async () => {
    const test = useRuleTest()
    test.target.value = 'http://'
    await test.run()
    expect(test.invalid.value).toBe(true)
    expect(postJSON).not.toHaveBeenCalled()
    expect(test.loading.value).toBe(false)
  })

  it('一次测试发 trace 和 groups，带上输入和客户端 IP', async () => {
    postJSON.mockResolvedValue(emptyTrace)
    getJSON.mockResolvedValue({ groups: [], nodes: [], subscriptions: [] })
    const test = useRuleTest()
    test.target.value = 'https://example.com:8443/a'
    test.clientIp.value = '192.0.2.10'
    await test.run()
    expect(postJSON).toHaveBeenCalledWith('/api/v1/dae/trace', {
      network: 'tcp', domain: 'example.com', address: '', port: 8443, client: '192.0.2.10', clientPort: 0, process: '',
    }, expect.objectContaining({ signal: expect.any(AbortSignal), timeoutMs: expect.any(Number) }))
    expect(getJSON).toHaveBeenCalledWith('/api/v1/dae/groups', expect.objectContaining({ timeoutMs: expect.any(Number) }))
    expect(test.result.value).toEqual({ trace: emptyTrace, target: { domain: 'example.com', port: 8443 } })
    expect(test.failure.value).toBeNull()
  })

  it('换测试内容会清掉客户端 IP', async () => {
    postJSON.mockResolvedValue(emptyTrace)
    getJSON.mockResolvedValue({ groups: [], nodes: [], subscriptions: [] })
    const test = useRuleTest()
    test.target.value = 'example.com'
    test.clientIp.value = '192.0.2.10'
    await test.run()
    test.target.value = 'example.org'
    expect(test.clientIp.value).toBe('')
  })

  it('关掉或取消后旧响应不写回', async () => {
    let resolve!: (value: TraceResponse) => void
    postJSON.mockReturnValue(new Promise<TraceResponse>((done) => { resolve = done }))
    getJSON.mockResolvedValue({ groups: [], nodes: [], subscriptions: [] })
    const test = useRuleTest()
    test.target.value = 'example.com'
    const pending = test.run()
    expect(test.loading.value).toBe(true)
    test.cancel()
    expect(test.loading.value).toBe(false)
    resolve(emptyTrace)
    await pending
    expect(test.result.value).toBeNull()
    expect(test.failure.value).toBeNull()
  })

  it('请求失败写接口说明；groups 失败不影响结果', async () => {
    postJSON.mockRejectedValueOnce(new APIError(502, { error: { code: 'dae_api_error', message: 'dae API 返回错误，请稍后重试' } }))
    getJSON.mockResolvedValue({ groups: [], nodes: [], subscriptions: [] })
    const test = useRuleTest()
    test.target.value = 'example.com'
    await test.run()
    expect(test.failure.value).toEqual({ code: 'dae_api_error', message: 'dae API 返回错误，请稍后重试' })
    expect(test.result.value).toBeNull()

    postJSON.mockResolvedValueOnce(emptyTrace)
    getJSON.mockRejectedValueOnce(new Error('groups down'))
    await test.run()
    expect(test.result.value).toEqual({ trace: emptyTrace, target: { domain: 'example.com', port: 443 } })
    expect(test.failure.value).toBeNull()
  })

  it('结果跟着测过的目标走，不跟着输入框变', async () => {
    const trace: TraceResponse = {
      results: [{ address: '192.0.2.1', outbound: 'direct', missing: [], rules: [{ index: 0, text: 'dip(geoip:cn) -> direct', matched: true }] }],
      lookups: [{ type: 'A', status: 'NOERROR', upstream: 'udp://192.0.2.53:53', addresses: ['192.0.2.1'] }],
    }
    postJSON.mockResolvedValueOnce(trace)
    getJSON.mockResolvedValueOnce({ groups: [], nodes: [], subscriptions: [] })
    const test = useRuleTest()
    test.target.value = 'example.com'
    await test.run()
    test.target.value = '192.0.2.1:53'
    expect(test.result.value?.target).toEqual({ domain: 'example.com', port: 443 })
    const view = ruleTestView(test.result.value!.trace, null, routingRules([]), test.result.value!.target, new Map([['udp://192.0.2.53:53', 'googledns']]))
    expect(view.kind).toBe('conclusion')
    if (view.kind === 'conclusion') expect(view.parse?.text).toBe('192.0.2.1')
  })
})
