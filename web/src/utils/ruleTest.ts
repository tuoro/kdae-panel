import type { DaeGroupsResponse, TraceLookup, TraceResponse } from '../types/api'
import { dnsResult } from './dnsLog'
import { isRandomGroup, latencyText } from './nodeGroups'
import { describeConditions, formatOutbound, readForm, ruleText, singleRule, targetLabel, type Outbound, type RuleSet } from './rules'
import { traceOutcomes, type Candidate, type ParsedTarget } from './trace'

export interface RuleDraftRow {
  index: number
  raw: string
  outbound?: Outbound
  conditions: readonly { label: string; value: string }[]
}

export interface RuleTestHit {
  index: number
  text: string
  label: string
  detail: string
  outbound: string
}

export interface RuleTestParse {
  text: string
  detail: string
}

export interface RuleTestRow {
  left: string
  outbound: string
  detail: string
}

export interface RuleTestView {
  kind: 'conclusion' | 'outcomes' | 'dns'
  title: string
  go: { label: string; node?: string } | null
  hit: RuleTestHit | null
  parse: RuleTestParse | null
  rows: RuleTestRow[]
  showClient: boolean
  clientRule: number | null
  dnsTone: 'plain' | 'error' | null
  dnsText: string
  candidates: Candidate[]
  showHint: boolean
}

function upstreamLabel(url: string, names: ReadonlyMap<string, string>): string {
  if (!url) return ''
  if (url === 'asis') return '原 DNS 服务器'
  const name = names.get(url)
  if (name) return name
  try {
    const host = new URL(url).hostname
    if (host) return host.replace(/^\[(.*)\]$/, '$1')
  } catch {
    // 不是完整 URL 就原样显示。
  }
  return url
}

function lookupResult(lookup: TraceLookup): string {
  return dnsResult({
    type: lookup.type,
    status: lookup.status,
    cached: false,
    upstream: lookup.upstream,
    answers: lookup.addresses.map((data) => ({ type: lookup.type, ttl: 0, data })),
  }).text
}

function lookupFailure(lookup: TraceLookup, upstream: string): string {
  const text = lookupResult(lookup)
  return upstream && text.startsWith('上游') ? `上游 ${upstream} ${text.slice(2)}` : text
}

function parseSummary(trace: TraceResponse, names: ReadonlyMap<string, string>): RuleTestParse | null {
  const addresses = trace.lookups.flatMap(({ addresses }) => addresses)
  if (!addresses.length) return null
  const text = addresses.length > 1 ? `${addresses[0]} 等 ${addresses.length} 个地址` : addresses[0]
  let detail = ''
  const source = trace.lookups.find(({ upstream }) => upstream)
  if (source) detail = `来自上游 ${upstreamLabel(source.upstream, names)}`
  for (const lookup of trace.lookups) {
    if (lookup.status !== 'NOERROR' || !lookup.addresses.length) detail += `，${lookup.type} 查询：${lookupResult(lookup)}`
  }
  const tested = [...new Set(trace.results.map(({ address }) => address))]
  if (tested.length < addresses.length) detail += `。地址太多，只测了 ${tested.join('、')}`
  return { text, detail: detail.replace(/^，/, '') }
}

function dnsFailure(lookups: readonly TraceLookup[], names: ReadonlyMap<string, string>): { tone: 'plain' | 'error'; text: string } {
  if (lookups.some(({ status }) => status === 'REJECT')) return { tone: 'plain', text: 'DNS 请求规则拒绝了这个域名，不会有连接。' }
  if (lookups.some(({ status }) => status === 'NXDOMAIN')) return { tone: 'plain', text: '域名不存在，不会有连接。' }
  if (lookups.length && lookups.every(({ status }) => status === 'NOERROR')) {
    return { tone: 'plain', text: '这个域名没有 A 或 AAAA 记录，不会有连接。' }
  }
  const failed = lookups.find(({ status }) => status !== 'NOERROR')
  if (!failed) return { tone: 'error', text: '解析失败：没有地址，无法得出去向。' }
  const upstream = upstreamLabel(failed.upstream, names)
  return { tone: 'error', text: `解析失败：${lookupFailure(failed, upstream)}。没有地址，无法得出去向。` }
}

function conditionText(candidate: Candidate, set: RuleSet): string {
  if (candidate.index === -1) return '前面的规则都不符合'
  const form = readForm(singleRule(candidate.text), candidate.text, set)
  if (!form) return candidate.text
  return ruleText({ raw: candidate.text, outbound: form.outbound, conditions: describeConditions(form.conditions, set.kinds) })
}

function addressLabel(addresses: readonly string[]): string {
  return addresses.length > 1 ? `${addresses[0]} 等 ${addresses.length} 个` : addresses[0]
}

function groupNode(outbound: string, groups: DaeGroupsResponse | null | undefined): string {
  if (outbound === 'direct' || outbound === 'block') return ''
  const group = groups?.groups.find(({ name }) => name === outbound)
  if (!group || isRandomGroup(group)) return ''
  const node = groups?.nodes.find(({ id }) => id === (group.tcp ?? group.udp))
  if (!node) return ''
  return `${node.name} · ${latencyText(node.tcp)}`
}

function clientRuleNumber(outcomes: ReturnType<typeof traceOutcomes>, set: RuleSet): number | null {
  for (const outcome of outcomes) {
    for (const candidate of outcome.candidates) {
      if (candidate.index < 0) continue
      const form = readForm(singleRule(candidate.text), candidate.text, set)
      if (form?.conditions.some(({ name }) => name === 'sip') || /\bsip\s*\(/.test(candidate.text)) return candidate.index + 1
    }
  }
  return null
}

function outcomeRows(outcomes: ReturnType<typeof traceOutcomes>, set: RuleSet): RuleTestRow[] {
  const rows: RuleTestRow[] = []
  for (const outcome of outcomes) {
    if (outcome.candidates.length === 1) {
      const candidate = outcome.candidates[0]
      rows.push({
        left: addressLabel(outcome.addresses),
        outbound: targetLabel(set, candidate.outbound),
        detail: candidate.index === -1 ? '其余流量，前面的规则都不符合' : `第 ${candidate.index + 1} 条 ${conditionText(candidate, set)}`,
      })
      continue
    }
    for (const candidate of outcome.candidates) {
      const label = candidate.index === -1 ? '都不符合时' : `符合第 ${candidate.index + 1} 条时`
      rows.push({
        left: outcomes.length > 1 ? `${addressLabel(outcome.addresses)} · ${label}` : label,
        outbound: targetLabel(set, candidate.outbound),
        detail: conditionText(candidate, set),
      })
    }
  }
  return rows
}

/** `/rules?rule=` 按原文找规则；草稿里没有返回 null。 */
export function findRuleIndex(rows: readonly { index: number; raw: string }[], raw: string): number | null {
  return rows.find(({ raw: text }) => text === raw)?.index ?? null
}

export function ruleTestView(
  trace: TraceResponse,
  groups: DaeGroupsResponse | null | undefined,
  set: RuleSet,
  target: ParsedTarget | null,
  upstreams: ReadonlyMap<string, string>,
): RuleTestView {
  const outcomes = traceOutcomes(trace.results)
  const candidates = outcomes.flatMap(({ candidates }) => candidates)
  if (!outcomes.length) {
    const dns = dnsFailure(trace.lookups, upstreams)
    return {
      kind: 'dns', title: '', go: null, hit: null, parse: null, rows: [], showClient: false, clientRule: null,
      dnsTone: dns.tone, dnsText: dns.text, candidates: [], showHint: false,
    }
  }
  const parse = target?.address ? null : parseSummary(trace, upstreams)
  if (outcomes.length === 1 && outcomes[0].candidates.length === 1) {
    const candidate = outcomes[0].candidates[0]
    const go: { label: string; node?: string } = { label: targetLabel(set, candidate.outbound) }
    const node = groupNode(candidate.outbound, groups)
    if (node) go.node = node
    return {
      kind: 'conclusion', title: '', go,
      hit: {
        index: candidate.index, text: candidate.text,
        label: candidate.index === -1 ? '其余流量' : `第 ${candidate.index + 1} 条`,
        detail: conditionText(candidate, set), outbound: candidate.outbound,
      },
      parse, rows: [], showClient: false, clientRule: null, dnsTone: null, dnsText: '', candidates, showHint: true,
    }
  }
  const missing = new Set(outcomes.flatMap(({ missing }) => missing))
  const ambiguous = outcomes.some(({ candidates: list }) => list.length > 1)
  const showMacList = ambiguous && missing.has('src_mac')
  const showClient = ambiguous && missing.has('src_ip')
  const rows = outcomes.length > 1 || showMacList ? outcomeRows(outcomes, set) : []
  const title = outcomes.length > 1 ? '不同地址的去向不同' : showMacList ? '取决于来源设备' : ''
  return {
    kind: 'outcomes', title, go: null, hit: null, parse: rows.length ? parse : null, rows, showClient,
    clientRule: showClient ? clientRuleNumber(outcomes, set) : null,
    dnsTone: null, dnsText: '', candidates, showHint: rows.length > 0,
  }
}

export function ruleTestHighlight(
  view: RuleTestView,
  rows: readonly RuleDraftRow[],
  fallback: Outbound,
  dirty: boolean,
): { index: number | null; stale: boolean } {
  const fallbackText = `fallback: ${formatOutbound(fallback)}`
  let index: number | null = null
  const hit = view.kind === 'conclusion' ? view.hit : null
  if (hit) {
    if (hit.index === -1) {
      if (hit.text === fallbackText) index = -1
    } else if (rows.find((row) => row.index === hit.index)?.raw === hit.text) {
      index = hit.index
    }
  }
  const mismatch = view.candidates.some((candidate) => candidate.index === -1
    ? candidate.text !== fallbackText
    : rows.find((row) => row.index === candidate.index)?.raw !== candidate.text)
  return { index, stale: dirty || mismatch }
}
