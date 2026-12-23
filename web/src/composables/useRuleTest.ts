import { ref, shallowRef, watch } from 'vue'
import { APIError, getJSON, postJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { DaeGroupsResponse, TraceRequest, TraceResponse } from '../types/api'
import { parseTarget } from '../utils/trace'

export interface RuleTestFailure {
  code: string
  message: string
}

/** 规则测试的输入、结果和在途请求；输入留在页面层，关栏只取消请求。 */
export function useRuleTest() {
  const target = ref('')
  const clientIp = ref('')
  const result = shallowRef<TraceResponse | null>(null)
  const groups = shallowRef<DaeGroupsResponse | null>(null)
  const failure = ref<RuleTestFailure | null>(null)
  const loading = ref(false)
  const invalid = ref(false)
  let controller: AbortController | null = null
  let generation = 0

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
    const requestId = ++generation
    loading.value = true
    void getJSON<DaeGroupsResponse>('/api/v1/dae/groups', { signal: current.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
      .then((data) => { if (requestId === generation) groups.value = data })
      .catch(() => { if (requestId === generation) groups.value = null })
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
      if (requestId !== generation) return
      result.value = response
      failure.value = null
    } catch (reason) {
      if (requestId !== generation) return
      result.value = null
      failure.value = failureOf(reason)
    } finally {
      if (requestId === generation) {
        loading.value = false
        if (controller === current) controller = null
      }
    }
  }

  function cancel(): void {
    generation += 1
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
