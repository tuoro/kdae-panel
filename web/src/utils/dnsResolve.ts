import type { DNSQueryResponse, DNSQueryResult } from '../types/api'
import { dnsResult } from './dnsLog'
import { formatElapsedMs } from './format'

export type DNSResolveType = 'A' | 'AAAA'

/** 解析测试里的一行：一个已保存的上游。 */
export interface DNSResolveRow {
  name: string
  state: 'pending' | 'done' | 'error'
  response?: DNSQueryResponse
  error?: string
  /** 不指定上游那次按规则命中了这个上游的哪些类型。 */
  rule?: DNSResolveType[]
}

export interface DNSResolveCell {
  text: string
  tone: '' | 'dim' | 'bad'
}

export interface DNSResolveRowView {
  a: DNSResolveCell
  aaaa: DNSResolveCell
  elapsed: string
  rule: string
}

const MAX_ADDRESSES = 4
const FALLBACK_ERROR = '解析测试失败'
const PENDING: DNSResolveCell = { text: '查询中…', tone: '' }
const NO_RESULT: DNSResolveCell = { text: '没有记录', tone: 'dim' }

function resultOf(response: DNSQueryResponse | undefined, type: DNSResolveType): DNSQueryResult | undefined {
  return response?.results.find((result) => result.type.toUpperCase() === type)
}

function typeView(response: DNSQueryResponse | undefined, type: DNSResolveType): DNSResolveCell {
  const result = resultOf(response, type)
  if (!result) return { ...NO_RESULT }
  const addresses = result.answers
    .filter((answer) => answer.type.toUpperCase() === type)
    .map((answer) => answer.data)
  if (addresses.length) {
    const text = addresses.length > MAX_ADDRESSES
      ? `${addresses.slice(0, MAX_ADDRESSES).join('、')} 等 ${addresses.length} 个`
      : addresses.join('、')
    return { text, tone: '' }
  }
  return dnsResult({ type, status: result.status, cached: false, upstream: result.upstream, answers: result.answers })
}

function ruleText(rule: readonly DNSResolveType[] | undefined): string {
  const a = rule?.includes('A') ?? false
  const aaaa = rule?.includes('AAAA') ?? false
  if (a && aaaa) return '按规则使用'
  if (a) return 'A 按规则使用'
  if (aaaa) return 'AAAA 按规则使用'
  return ''
}

/** 把一行解析结果翻成视图要的 A、AAAA、耗时和规则标注。 */
export function resolveRowView(row: DNSResolveRow): DNSResolveRowView {
  if (row.state === 'pending') {
    return { a: { ...PENDING }, aaaa: { ...PENDING }, elapsed: '', rule: ruleText(row.rule) }
  }
  if (row.state === 'error') {
    return {
      a: { text: row.error || FALLBACK_ERROR, tone: 'bad' },
      aaaa: { text: '', tone: '' },
      elapsed: '',
      rule: '',
    }
  }
  const response = row.response
  const times = (response?.results ?? [])
    .filter((result) => {
      const type = result.type.toUpperCase()
      return type === 'A' || type === 'AAAA'
    })
    .map((result) => result.elapsedMs)
  return {
    a: typeView(response, 'A'),
    aaaa: typeView(response, 'AAAA'),
    elapsed: times.length ? formatElapsedMs(Math.max(...times)) : '',
    rule: ruleText(row.rule),
  }
}

/** 不指定上游那次查询给出的规则提示。 */
export function dnsResolveBanner(results: readonly DNSQueryResult[]): string {
  if (results.some((result) => result.status === 'ASIS_UNAVAILABLE')) {
    return 'DNS 请求规则把这个域名交给设备原来的 DNS 服务器，这里测不了。'
  }
  const rejected = results.filter((result) => result.status === 'REJECT')
  if (!rejected.length) return ''
  if (rejected.length === results.length) return 'DNS 请求规则拒绝了这个域名，设备查不到地址。'
  return `DNS 请求规则拒绝了 ${rejected[0].type.toUpperCase()} 查询。`
}
