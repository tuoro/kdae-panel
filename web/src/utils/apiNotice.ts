import type { NativeAPIPrompt } from '../composables/useNativeAPI'
import type { ConnectionsResponse } from '../types/api'

export interface APIProblem {
  code: string
  message: string
}

export type APINoticeReason = 'checking' | 'stopped' | 'disabled' | 'restart' | 'unsupported' | 'failed'

export interface APINotice {
  text: string
  action?: 'enable' | 'retry'
  reason: APINoticeReason
}

export interface APINoticeOptions {
  /** 读不到接口时，还剩下什么能做的。 */
  without: string
  /** 这个版本的 dae 没有这个接口时的整句话。 */
  unsupported: string
  /** 其他失败时那句话的开头，后面接「：原因」。 */
  failed: string
  /** 还没问到 dae 的状态时说的话；省略时用通用的。 */
  checking?: string
}

const DEFAULT_CHECKING = '正在检查 dae 的 API…'

/** 这些错误需要先问一下 dae 状态，再决定怎么说明；其他错误直接显示接口返回的原因。 */
export function isAPINoticeProblem(problem: APIProblem | null | undefined): problem is APIProblem {
  return Boolean(problem && (problem.code === 'dae_api_disabled' || problem.code === 'dae_api_unreachable' || problem.code === 'dae_api_unsupported'))
}

/**
 * 读不到 dae 的接口时该说哪句话，要不要给「开启 API」或「重试」。
 * connections 没读到以前是 undefined，读取失败是 null。
 */
export function apiNotice(
  problem: APIProblem | null,
  connections: ConnectionsResponse | null | undefined,
  prompt: NativeAPIPrompt,
  options: APINoticeOptions,
): APINotice | null {
  if (!problem) return null
  const { without, unsupported, failed, checking = DEFAULT_CHECKING } = options
  if (problem.code === 'dae_api_unsupported') return { text: unsupported, reason: 'unsupported' }
  if (problem.code === 'dae_api_disabled' || problem.code === 'dae_api_unreachable') {
    if (connections === undefined) return { text: checking, reason: 'checking' }
    if (connections && !connections.serviceRunning) return { text: `dae 没有运行，${without}`, reason: 'stopped' }
    if (prompt === 'offer') return { text: `dae 的 API 没有开启，${without}`, action: 'enable', reason: 'disabled' }
    if (prompt === 'restart') return { text: `配置里已经开启 API，重启 dae 后生效。现在${without}`, action: 'enable', reason: 'restart' }
    // supported 只在没开启时才探测，开了以后固定是 false，不能当成不支持
    if (connections?.nativeApi && !connections.nativeApi.enabled) return { text: unsupported, reason: 'unsupported' }
  }
  return { text: `${failed}：${problem.message}`, action: 'retry', reason: 'failed' }
}
