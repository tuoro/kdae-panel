import { ref, shallowRef, watch } from 'vue'
import { SLOW_POLL_TIMEOUT_MS, postJSON } from '../api/client'
import type { DNSQueryResponse } from '../types/api'
import { dnsResolveBanner, type DNSResolveRow, type DNSResolveType } from '../utils/dnsResolve'
import { parseTarget } from '../utils/trace'

export type { DNSResolveRow } from '../utils/dnsResolve'

const QUERY_PATH = '/api/v1/dae/dns/query'
const INVALID_DOMAIN = '请输入域名'
const FALLBACK_ERROR = '解析测试失败'

function failureText(reason: unknown): string {
  return reason instanceof Error && reason.message ? reason.message : FALLBACK_ERROR
}

/** 这个响应按规则命中了这一行的哪些类型（A 在 AAAA 前面）。 */
function ruleTypes(response: DNSQueryResponse, upstreams: ReadonlyMap<string, string>, name: string): DNSResolveType[] {
  const types = new Set<DNSResolveType>()
  for (const result of response.results) {
    if (upstreams.get(result.upstream) !== name) continue
    const type = result.type.toUpperCase()
    if (type === 'A' || type === 'AAAA') types.add(type)
  }
  return (['A', 'AAAA'] as const).filter((type) => types.has(type))
}

/**
 * DNS 解析测试：每个已保存的上游各发一次，再发一次不指定上游的看规则把域名交给谁。
 * upstreams 是「补全后上游地址 URL → 名称」；名称去重后按 Map 顺序成行。
 */
export function useDNSResolve(upstreams: () => ReadonlyMap<string, string>) {
  const domain = ref('')
  const invalid = ref('')
  const rows = shallowRef<DNSResolveRow[]>([])
  const banner = ref('')
  let controller: AbortController | null = null

  watch(domain, () => { invalid.value = '' }, { flush: 'sync' })

  function cancel(): void {
    controller?.abort()
    controller = null
  }

  async function run(): Promise<void> {
    const parsed = parseTarget(domain.value)
    if (!parsed?.domain) {
      invalid.value = INVALID_DOMAIN
      cancel()
      rows.value = []
      banner.value = ''
      return
    }
    invalid.value = ''
    cancel()
    const names = upstreams()
    const list = [...new Set(names.values())]
    banner.value = ''
    if (!list.length) {
      rows.value = []
      return
    }
    const current = new AbortController()
    controller = current
    rows.value = list.map((name) => ({ name, state: 'pending' }))
    const options = () => ({ signal: current.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS })
    const requests = list.map((name) =>
      postJSON<DNSQueryResponse>(QUERY_PATH, { domain: parsed.domain, upstream: name }, options())
        .then((response) => {
          if (current.signal.aborted) return
          rows.value = rows.value.map((row) => row.name === name ? { ...row, state: 'done', response } : row)
        })
        .catch((reason: unknown) => {
          if (current.signal.aborted) return
          rows.value = rows.value.map((row) => row.name === name
            ? { ...row, state: 'error', error: failureText(reason) }
            : row)
        }),
    )
    requests.push(
      postJSON<DNSQueryResponse>(QUERY_PATH, { domain: parsed.domain }, options())
        .then((response) => {
          if (current.signal.aborted) return
          banner.value = dnsResolveBanner(response.results)
          rows.value = rows.value.map((row) => {
            const types = ruleTypes(response, names, row.name)
            if (!types.length) return row
            const merged = new Set<DNSResolveType>([...(row.rule ?? []), ...types])
            const rule = (['A', 'AAAA'] as const).filter((type) => merged.has(type))
            return row.state === 'pending' ? { ...row, state: 'done', response, rule } : { ...row, rule }
          })
        })
        .catch(() => {
          // 规则查询失败只影响规则标注和提示，各上游自己的结果照常显示。
        }),
    )
    await Promise.allSettled(requests)
    if (controller === current) controller = null
  }

  return { domain, invalid, rows, banner, run, cancel }
}

export type DNSResolve = ReturnType<typeof useDNSResolve>
