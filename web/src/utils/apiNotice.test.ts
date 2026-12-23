import { describe, expect, it } from 'vitest'
import type { ConnectionsResponse } from '../types/api'
import { apiNotice, type APINoticeOptions } from './apiNotice'

const options: APINoticeOptions = {
  without: '无法测试，但仍可编辑。',
  unsupported: '当前 dae 不支持规则测试，无法测试，但仍可编辑。',
  failed: '测试规则失败',
  checking: '正在检查 dae 的规则测试接口…',
}

const connections = (overrides: Partial<ConnectionsResponse> = {}) =>
  ({ serviceRunning: true, source: 'log', nativeApi: { supported: true, enabled: false, reachable: false }, ...overrides }) as ConnectionsResponse

describe('apiNotice', () => {
  it('没问题就没有', () => expect(apiNotice(null, undefined, 'none', options)).toBeNull())

  it('这个版本没有接口：直接说不支持', () => {
    expect(apiNotice({ code: 'dae_api_unsupported', message: '原因' }, undefined, 'none', options)).toEqual({ text: options.unsupported })
    expect(apiNotice({ code: 'dae_api_disabled', message: '原因' }, connections({ nativeApi: { supported: false, enabled: false, reachable: false } }), 'none', options)).toEqual({ text: options.unsupported })
  })

  it('还没问到 dae 状态先说正在检查；没给检查中文案时用通用的', () => {
    expect(apiNotice({ code: 'dae_api_disabled', message: '原因' }, undefined, 'none', options)).toEqual({ text: options.checking })
    const { without, unsupported, failed } = options
    expect(apiNotice({ code: 'dae_api_unreachable', message: '原因' }, undefined, 'none', { without, unsupported, failed })).toEqual({ text: '正在检查 dae 的 API…' })
  })

  it('dae 没有运行：不给按钮', () => {
    expect(apiNotice({ code: 'dae_api_unreachable', message: '原因' }, connections({ serviceRunning: false }), 'none', options)).toEqual({ text: `dae 没有运行，${options.without}` })
  })

  it('没开启、开了没重启：给开启或重启的按钮', () => {
    expect(apiNotice({ code: 'dae_api_disabled', message: '原因' }, connections(), 'offer', options)).toEqual({ text: `dae 的 API 没有开启，${options.without}`, action: 'enable' })
    expect(apiNotice({ code: 'dae_api_unreachable', message: '原因' }, connections({ nativeApi: { supported: false, enabled: true, reachable: false } }), 'restart', options)).toEqual({ text: `配置里已经开启 API，重启 dae 后生效。现在${options.without}`, action: 'enable' })
  })

  it('问不到状态或者别的错：写原因，给重试', () => {
    expect(apiNotice({ code: 'dae_api_unreachable', message: '连接被拒绝' }, null, 'none', options)).toEqual({ text: '测试规则失败：连接被拒绝', action: 'retry' })
    expect(apiNotice({ code: 'dae_api_timeout', message: '超时' }, undefined, 'none', options)).toEqual({ text: '测试规则失败：超时', action: 'retry' })
  })
})
