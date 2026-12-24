import type { DaeGroupsResponse, TraceLookup, TraceResponse } from '../types/api'
import { dnsResult, upstreamLabel } from './dnsLog'
import { isRandomGroup, latencyText } from './nodeGroups'
import { describeConditions, formatOutbound, readForm, singleRule, targetLabel, type Outbound, type RuleSet } from './rules'
import { traceOutcomes, type Candidate, type ParsedTarget } from './trace'

export interface RuleDraftRow {
  index: number
  raw: string
}

export interface RuleTestHit {
  index: number
  text: string
  label: string
  detail: string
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

export type RuleTestView =
  | {
      kind: 'conclusion'
      go: { label: string; node?: string }
      hit: RuleTestHit
      parse: RuleTestParse | null
      candidates: Candidate[]
    }
  | {
      kind: 'outcomes'
      title: string
      parse: RuleTestParse | null
      rows: RuleTestRow[]
      showClient: boolean
      clientRule: number | null
      candidates: Candidate[]
    }
  | {
      kind: 'dns'
      tone: 'plain' | 'error'
      text: string
    }

/** 给一条候选，返回「第 5 条」和下面那行小字；规则测试和连接详情共用。 */
export function candidateText(candidate: Candidate, set: RuleSet): { label: string; detail: string } {
  if (candidate.index === -1) return { label: '其余流量', detail: '前面的规则都不符合' }
  const form = readForm(singleRule(candidate.text), candidate.text, set)
  const detail = form
    ? describeConditions(form.conditions, set.kinds).map(({ label, value }) => `${label} ${value}`).join(' 且 ')
    : candidate.text
  return { label: `第 ${candidate.index + 1} 条`, detail }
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
  if (tested.length < addresses.length) detail += `。只测了 ${tested.join('、')}`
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
      const { label, detail } = candidateText(candidate, set)
      rows.push({
        left: addressLabel(outcome.addresses),
        outbound: targetLabel(set, candidate.outbound),
        detail: candidate.index === -1 ? '其余流量，前面的规则都不符合' : `${label} ${detail}`,
      })
      continue
    }
    outcome.candidates.forEach((candidate, index) => {
      const { label, detail } = candidateText(candidate, set)
      const last = index === outcome.candidates.length - 1
      const when = last ? '都不符合时' : `符合${label}时`
      rows.push({
        left: outcomes.length > 1 ? `${addressLabel(outcome.addresses)} · ${when}` : when,
        outbound: targetLabel(set, candidate.outbound),
        detail: last && candidate.index >= 0 ? `${label} ${detail}` : detail,
      })
    })
  }
  return rows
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
    return { kind: 'dns', tone: dns.tone, text: dns.text }
  }
  const parse = target?.address ? null : parseSummary(trace, upstreams)
  if (outcomes.length === 1 && outcomes[0].candidates.length === 1) {
    const candidate = outcomes[0].candidates[0]
    const { label, detail } = candidateText(candidate, set)
    const go: { label: string; node?: string } = { label: targetLabel(set, candidate.outbound) }
    const node = groupNode(candidate.outbound, groups)
    if (node) go.node = node
    return {
      kind: 'conclusion', go,
      hit: { index: candidate.index, text: candidate.text, label, detail },
      parse, candidates,
    }
  }
  const missing = new Set(outcomes.flatMap(({ missing }) => missing))
  const ambiguous = outcomes.some(({ candidates: list }) => list.length > 1)
  const showMacList = ambiguous && missing.has('src_mac')
  const showClient = ambiguous && missing.has('src_ip')
  const rows = outcomes.length > 1 || showMacList ? outcomeRows(outcomes, set) : []
  const title = outcomes.length > 1 ? '不同地址的去向不同' : showMacList ? '取决于来源设备' : ''
  return {
    kind: 'outcomes', title, parse: rows.length ? parse : null, rows, showClient,
    clientRule: showClient ? clientRuleNumber(outcomes, set) : null, candidates,
  }
}

export function clientInputVisible(view: RuleTestView | null, clientIp: string): boolean {
  return clientIp !== '' || (view?.kind === 'outcomes' && view.showClient)
}

/** 官方 dae 返回的规则去掉了引号、重排了空格，must_x 写成 x(must)；kdae 返回原文。比较前先统一。 */
function ruleKey(text: string): string {
  return text.replace(/[\s'"]/g, '').replace(/(->|^fallback:)must_(?!rules$)([^(]+)$/, '$1$2(must)')
}

export function ruleTestHighlight(
  view: RuleTestView,
  rows: readonly RuleDraftRow[],
  fallback: Outbound,
  dirty: boolean,
): { index: number | null; stale: boolean } {
  if (view.kind === 'dns') return { index: null, stale: dirty }
  const keys = new Map(rows.map(({ index, raw }) => [index, ruleKey(raw)]))
  keys.set(-1, ruleKey(`fallback: ${formatOutbound(fallback)}`))
  const same = ({ index, text }: { index: number; text: string }) => keys.get(index) === ruleKey(text)
  return {
    index: view.kind === 'conclusion' && same(view.hit) ? view.hit.index : null,
    stale: dirty || !view.candidates.every(same),
  }
}

/** `/rules?rule=` 按原文找规则；草稿里没有返回 null。 */
export function findRuleIndex(rows: readonly { index: number; raw: string }[], raw: string): number | null {
  const key = ruleKey(raw)
  return rows.find((row) => ruleKey(row.raw) === key)?.index ?? null
}
