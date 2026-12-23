import { computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue'
import { APIError, SLOW_POLL_TIMEOUT_MS, postJSON } from '../api/client'
import type { ConnectionEntry, TraceRequest, TraceResponse, TraceResult } from '../types/api'
import { describeConditions, readForm, singleRule } from '../utils/rules'
import { routingRules } from '../utils/routing'
import { hostOf, isIP } from '../utils/settings'
import { parseTarget, traceOutcomes, type Candidate } from '../utils/trace'

const TRACE_PATH = '/api/v1/dae/trace'
/** 打开详情后先等一会儿：连着点几条连接时，只测最后停下来的那条。 */
export const RULE_DELAY_MS = 300
const NO_RULE = '现在的规则得不出这个去向'
const FALLBACK_NOTE = '前面的规则都不符合'
const ROUTING = routingRules([])

type RuleStatus = 'idle' | 'pending' | 'hit' | 'none' | 'error' | 'unsupported'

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
  const address = entry.address ?? ''
  const parsed = parseTarget(address)
  const port = entry.port ?? parsed?.port ?? 443
  const shared = { network: entry.network, port, client: entry.client, clientPort: 0, process: entry.process ?? '' }
  if (isIP(host)) return { ...shared, domain: '', address: host }
  // parseTarget 去掉端口和 IPv6 的方括号；hostOf 兜底不带端口的地址。
  return { ...shared, domain: host, address: parsed?.address || hostOf(address) }
}

function conditionText(text: string): string {
  const form = readForm(singleRule(text), text, ROUTING)
  if (!form) return text
  return describeConditions(form.conditions, ROUTING.kinds).map(({ label, value }) => `${label} ${value}`).join(' 且 ')
}

/**
 * 连接详情的「命中规则」：打开后延迟请求 trace，只认唯一一条去向相同的候选。
 * 换连接、关闭详情或卸载时取消计时器和在途请求；同一条连接被轮询刷新不重测。
 */
export function useConnectionRule(entry: () => ConnectionEntry, api: () => boolean) {
  const status = ref<RuleStatus>('idle')
  const hit = ref<Candidate>()
  const error = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  let controller: AbortController | undefined
  let generation = 0
  let disposed = false

  const visible = computed(() => Boolean(api() && entry().host && entry().address)
    && status.value !== 'idle' && status.value !== 'unsupported')
  const value = computed(() => {
    if (status.value === 'pending') return '…'
    if (status.value === 'hit' && hit.value) return hit.value.index === -1 ? '其余流量' : `第 ${hit.value.index + 1} 条`
    return '—'
  })
  const detail = computed(() => {
    if (status.value === 'hit' && hit.value) return hit.value.index === -1 ? FALLBACK_NOTE : conditionText(hit.value.text)
    if (status.value === 'none') return NO_RULE
    if (status.value === 'error') return error.value
    return ''
  })
  /** 具体命中的规则原文；「其余流量」、没查到或失败时为空。 */
  const rule = computed(() => status.value === 'hit' && hit.value && hit.value.index >= 0 ? hit.value.text : '')
  const link = computed(() => rule.value ? `/rules?rule=${encodeURIComponent(rule.value)}` : '')

  function cancel(): void {
    generation += 1
    if (timer !== undefined) {
      globalThis.clearTimeout(timer)
      timer = undefined
    }
    controller?.abort()
    controller = undefined
  }

  function reset(): void {
    status.value = 'idle'
    hit.value = undefined
    error.value = ''
  }

  async function load(own: number): Promise<void> {
    const current = entry()
    if (disposed || own !== generation || !api() || !current.host || !current.address) return
    const request = new AbortController()
    controller = request
    try {
      const response = await postJSON<TraceResponse>(TRACE_PATH, connectionTraceRequest(current), {
        signal: request.signal,
        timeoutMs: SLOW_POLL_TIMEOUT_MS,
      })
      if (disposed || own !== generation || request.signal.aborted) return
      const candidate = connectionRuleHit(response.results, current.group)
      hit.value = candidate ?? undefined
      status.value = candidate ? 'hit' : 'none'
    } catch (reason) {
      if (disposed || own !== generation || request.signal.aborted) return
      if (reason instanceof APIError && reason.code === 'dae_api_unsupported') {
        hit.value = undefined
        error.value = ''
        status.value = 'unsupported'
        return
      }
      hit.value = undefined
      error.value = reason instanceof Error && reason.message ? reason.message : '规则测试失败'
      status.value = 'error'
    } finally {
      if (controller === request) controller = undefined
    }
  }

  function schedule(): void {
    cancel()
    if (disposed) return
    const current = entry()
    if (!api() || !current.host || !current.address) {
      reset()
      return
    }
    hit.value = undefined
    error.value = ''
    status.value = 'pending'
    const own = generation
    timer = globalThis.setTimeout(() => {
      timer = undefined
      if (disposed || own !== generation) return
      void load(own)
    }, RULE_DELAY_MS)
  }

  const stop = watch(
    [() => entry().id, () => api(), () => entry().host, () => entry().address],
    schedule,
    { immediate: true },
  )

  function dispose(): void {
    disposed = true
    cancel()
    stop()
    reset()
  }

  // 测试在组件之外调用时没有实例可挂生命周期，由测试自己调 dispose()。
  if (getCurrentInstance()) onBeforeUnmount(dispose)

  return { visible, value, detail, rule, link, dispose }
}
