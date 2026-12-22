import { describe, expect, it } from 'vitest'
import type { ConnectionsResponse } from '../types/api'
import { emptyConnectionNotice } from './connectionNotice'

function response(overrides: Partial<ConnectionsResponse> = {}): ConnectionsResponse {
  return {
    snapshotAt: '2026-08-01T00:00:00Z',
    snapshotOk: true,
    serviceRunning: true,
    socketWindowSeconds: 30,
    source: 'log',
    nativeApi: { supported: false, enabled: false, reachable: false },
    logsOk: true,
    logLevel: 'debug',
    requiredLogLevel: 'debug',
    interfaceBound: true,
    summary: {
      outboundTcp: 0,
      udpSockets: 0,
      sampledTcpPeak: 0,
      sampledUdpPeak: 0,
      windowEvents: 0,
      windowClients: 0,
      windowTargets: 0,
    },
    series: [],
    facets: { targets: [], clients: [], nodes: [], groups: [] },
    endpoints: [],
    entries: [],
    ...overrides,
  }
}

describe('emptyConnectionNotice', () => {
  it('没绑网卡且运行中、没有连接时提示没绑网卡和入口', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: false }))).toEqual({
      type: 'warning',
      text: 'dae 没有绑定网卡，流量不会经过它。请在代理配置里设置局域网接口（lan_interface）或广域网接口（wan_interface）。',
      to: '/proxy',
      action: '去设置网卡',
    })
  })
  it('绑了网卡且采集正常、没有连接时说明直连不上报', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: true }))).toEqual({
      type: 'info',
      text: '命中直连的流量由 dae 在内核里直接转发，不会出现在这里。',
    })
  })
  it('有连接时不提示', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: false, summary: { ...response().summary, windowEvents: 1 } }))).toBeNull()
    expect(emptyConnectionNotice(response({ interfaceBound: false, summary: { ...response().summary, activeConnections: 1 } }))).toBeNull()
    expect(emptyConnectionNotice(response({ interfaceBound: true, entries: [{} as ConnectionsResponse['entries'][number]] }))).toBeNull()
  })
  it('采集失败、dae 未运行时返回 null，优先展示已有状态', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: false, logsOk: false }))).toBeNull()
    expect(emptyConnectionNotice(response({ interfaceBound: false, serviceRunning: false }))).toBeNull()
  })
  it('日志级别不足时返回 null，不盖住原有提示', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: false, logLevel: 'info' }))).toBeNull()
  })
  it('API 来源不受日志级别影响', () => {
    expect(emptyConnectionNotice(response({ source: 'api', logLevel: 'info', interfaceBound: false }))?.type).toBe('warning')
  })
  it('无法判断是否绑定网卡时不猜', () => {
    expect(emptyConnectionNotice(response({ interfaceBound: undefined }))).toBeNull()
    expect(emptyConnectionNotice(null)).toBeNull()
  })
})
