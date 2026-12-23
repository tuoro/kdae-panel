import type { ConnectionsResponse } from '../types/api'
import { logLevelBelow } from './loglevel'

export interface ConnectionNotice {
  type: 'warning' | 'info'
  text: string
  to?: string
  action?: string
}

/**
 * 没有连接时页面该补充的原因。采集失败、日志级别不够、dae 未运行或有连接时
 * 返回 null，由现有状态提示负责，避免不同说明互相覆盖。
 */
export function emptyConnectionNotice(data: ConnectionsResponse | null): ConnectionNotice | null {
  if (!data || !data.serviceRunning || !data.logsOk) return null
  if (data.source === 'log' && logLevelBelow(data.logLevel, data.requiredLogLevel)) return null
  if (data.summary.windowEvents > 0 || (data.summary.activeConnections ?? 0) > 0 || (data.entries?.length ?? 0) > 0) return null
  if (data.interfaceBound === false) {
    return {
      type: 'warning',
      text: 'dae 没有绑定网卡，流量不会经过它。请在全局设置里设置局域网接口（lan_interface）或广域网接口（wan_interface）。',
      to: '/global',
      action: '去设置网卡',
    }
  }
  if (data.interfaceBound === true) {
    return { type: 'info', text: '命中直连的流量由 dae 在内核里直接转发，不会出现在这里。' }
  }
  return null
}
