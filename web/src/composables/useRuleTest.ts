import { ref, shallowRef, watch } from 'vue'
import { APIError, getJSON, postJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { DaeGroupsResponse, TraceRequest, TraceResponse } from '../types/api'
import { parseTarget, type ParsedTarget } from '../utils/trace'

export interface RuleTestFailure {
  code: string
  message: string
}

export interface RuleTestResult {
  trace: TraceResponse
  target: ParsedTarget
}

/** 规则测试的输入、结果和在途请求；输入留在页面层，关栏只取消请求。 */
export function useRuleTest() {
  const target = ref('')
  const clientIp = ref('')
  const result = shallowRef<RuleTestResult | null>(null)
  const groups = shallowRef<DaeGroupsResponse | null>(null)
  const failure = ref<RuleTestFailure | null>(null)
  const loading = ref(false)
  const invalid = ref(false)
  let controller: AbortController | null = null

  watch(target, () => {
    clientIp.value = ''
    invalid.value = false
  }, { flush: 'sync' })

  function failureOf(reason: unknown): RuleTestFailure {
    if (reason instanceof APIError) return { code: reason.code, message: reason.message }
    return { code: 'request_failed', message: reason instanceof Error ? reason.message : '测试失败' }
  }

  async function run(): Promise<void> {
    const parsed = parseTarget(target.value)
    invalid.value = !parsed
    if (!parsed) {
      cancel()
      return
    }
    controller?.abort()
    const current = new AbortController()
    controller = current
    loading.value = true
    void getJSON<DaeGroupsResponse>('/api/v1/dae/groups', { signal: current.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
      .then((data) => { if (!current.signal.aborted) groups.value = data })
      .catch(() => { if (!current.signal.aborted) groups.value = null })
    const payload: TraceRequest = {
      network: 'tcp',
      domain: parsed.domain ?? '',
      address: parsed.address ?? '',
      port: parsed.port,
      client: clientIp.value,
      clientPort: 0,
      process: '',
    }
    try {
      const response = await postJSON<TraceResponse>('/api/v1/dae/trace', payload, { signal: current.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
      if (current.signal.aborted) return
      result.value = { trace: response, target: parsed }
      failure.value = null
    } catch (reason) {
      if (current.signal.aborted) return
      result.value = null
      failure.value = failureOf(reason)
    } finally {
      if (controller === current) {
        loading.value = false
        controller = null
      }
    }
  }

  function cancel(): void {
    controller?.abort()
    controller = null
    loading.value = false
  }

  function clear(): void {
    cancel()
    result.value = null
    failure.value = null
    groups.value = null
    invalid.value = false
  }

  return { target, clientIp, result, groups, failure, loading, invalid, run, cancel, clear }
}

export type RuleTest = ReturnType<typeof useRuleTest>
