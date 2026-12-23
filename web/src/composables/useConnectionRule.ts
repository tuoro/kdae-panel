import { computed, ref, watch } from 'vue'
import { APIError, SLOW_POLL_TIMEOUT_MS, postJSON } from '../api/client'
import type { ConnectionEntry, TraceRequest, TraceResponse, TraceResult } from '../types/api'
import { candidateText } from '../utils/ruleTest'
import { routingRules } from '../utils/routing'
import { isIP } from '../utils/settings'
import { parseTarget, traceOutcomes, type Candidate } from '../utils/trace'

const TRACE_PATH = '/api/v1/dae/trace'
/** 打开详情后先等一会儿：连着点几条连接时，只测最后停下来的那条。 */
export const RULE_DELAY_MS = 300
const NO_RULE = '现在的规则得不出这个去向'
const ROUTING = routingRules([])

type RuleState = { kind: 'idle' | 'pending' | 'none' | 'unsupported' } | { kind: 'hit'; candidate: Candidate } | { kind: 'error'; message: string }

/** 展平所有候选，和这条连接的去向相同的必须正好一个。 */
export function connectionRuleHit(results: readonly TraceResult[], group: string | undefined): Candidate | null {
  if (!group) return null
  const candidates = traceOutcomes(results).flatMap((outcome) => outcome.candidates)
  const matched = candidates.filter((candidate) => candidate.outbound === group)
  return matched.length === 1 ? matched[0] : null
}

/** 这条连接对应的 trace 参数：域名带解析出的 IP，IP 本身当目标地址。 */
export function connectionTraceRequest(entry: ConnectionEntry): TraceRequest {
  const host = entry.host ?? ''
  const parsed = parseTarget(entry.address ?? '')!
  return {
    network: entry.network, domain: isIP(host) ? '' : host, address: isIP(host) ? host : parsed.address!,
    port: entry.port ?? parsed.port, client: entry.client, clientPort: 0, process: entry.process ?? '',
  }
}

/** 连接详情的「命中规则」：换连接、关闭或卸载时取消计时器和在途请求；轮询同一条不重测。 */
export function useConnectionRule(entry: () => ConnectionEntry, api: () => boolean) {
  const state = ref<RuleState>({ kind: 'idle' })
  const visible = computed(() => Boolean(api() && entry().host && entry().address) && state.value.kind !== 'idle' && state.value.kind !== 'unsupported')
  const value = computed(() => state.value.kind === 'pending' ? '…' : state.value.kind === 'hit' ? candidateText(state.value.candidate, ROUTING).label : '—')
  const detail = computed(() => state.value.kind === 'hit' ? candidateText(state.value.candidate, ROUTING).detail : state.value.kind === 'none' ? NO_RULE : state.value.kind === 'error' ? state.value.message : '')
  const rule = computed(() => state.value.kind === 'hit' && state.value.candidate.index >= 0 ? state.value.candidate.text : '')
  const link = computed(() => rule.value ? `/rules?rule=${encodeURIComponent(rule.value)}` : '')

  async function load(current: ConnectionEntry, signal: AbortSignal): Promise<void> {
    try {
      const response = await postJSON<TraceResponse>(TRACE_PATH, connectionTraceRequest(current), { signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
      if (signal.aborted) return
      const candidate = connectionRuleHit(response.results, current.group)
      state.value = candidate ? { kind: 'hit', candidate } : { kind: 'none' }
    } catch (reason) {
      if (signal.aborted) return
      if (reason instanceof APIError && reason.code === 'dae_api_unsupported') state.value = { kind: 'unsupported' }
      else state.value = { kind: 'error', message: reason instanceof Error && reason.message ? reason.message : '规则测试失败' }
    }
  }

  watch(
    [() => entry().id, () => api(), () => entry().host, () => entry().address],
    (_, __, onCleanup) => {
      const current = entry()
      if (!api() || !current.host || !current.address) {
        state.value = { kind: 'idle' }
        return
      }
      state.value = { kind: 'pending' }
      const request = new AbortController()
      const timer = globalThis.setTimeout(() => { void load(current, request.signal) }, RULE_DELAY_MS)
      onCleanup(() => { globalThis.clearTimeout(timer); request.abort() })
    },
    { immediate: true },
  )

  return { visible, value, detail, rule, link }
}
