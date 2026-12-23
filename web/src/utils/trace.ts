import { parseRoutingRules } from './daeconf'
import { parseOutbound } from './rules'
import { isIP } from './settings'
import type { TraceResult, TraceRule } from '../types/api'

/** 输入框里的域名、网址或 IP。http:// 默认 80，其余 443。 */
export interface ParsedTarget {
  domain?: string
  address?: string
  port: number
}

/** 一种可能的去向。index 为 -1 是「其余流量」。 */
export interface Candidate {
  index: number
  text: string
  outbound: string
}

export interface TraceOutcome {
  addresses: string[]
  missing: string[]
  candidates: Candidate[]
}

export function parseTarget(text: string): ParsedTarget | null {
  const value = text.trim()
  if (!value || /\s/.test(value)) return null
  let url: URL
  try {
    const input = isIP(value) && value.includes(':') ? `[${value}]` : value
    url = new URL(value.includes('://') ? value : `https://${input}`)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const port = url.port ? Number(url.port) : url.protocol === 'http:' ? 80 : 443
  if (!port) return null
  const host = url.hostname.replace(/^\[(.*)\]$/, '$1')
  return isIP(host) ? { address: host, port } : { domain: host, port }
}

function candidateOf(rule: TraceRule): Candidate {
  const parsed = parseRoutingRules(`routing {\n${rule.text}\n}`)[0]
  const outbound = parsed?.outbound ?? ''
  return { index: rule.index, text: rule.text, outbound: parseOutbound(outbound)?.name ?? outbound }
}

function candidatesOf(result: TraceResult): Candidate[] {
  if (result.outbound !== '') {
    const matched = result.rules.findLast((rule) => rule.matched)
    return matched ? [candidateOf(matched)] : []
  }
  const candidates: Candidate[] = []
  for (const rule of result.rules) {
    if (!rule.matched && rule.index >= 0) candidates.push(candidateOf(rule))
  }
  const matched = result.rules.find((rule) => rule.matched && rule.index >= 0 && candidateOf(rule).outbound !== 'must_rules')
  const fallback = result.rules.find((rule) => rule.index === -1)
  if (matched) candidates.push(candidateOf(matched))
  else if (fallback) candidates.push(candidateOf(fallback))
  return candidates
}

/** 结果一样的地址合成一组。candidates 只有一个就是有结论。 */
export function traceOutcomes(results: readonly TraceResult[]): TraceOutcome[] {
  const outcomes: TraceOutcome[] = []
  const byCandidates = new Map<string, TraceOutcome>()
  for (const result of results) {
    const candidates = candidatesOf(result)
    const key = JSON.stringify(candidates)
    let outcome = byCandidates.get(key)
    if (!outcome) {
      outcome = { addresses: [], missing: [], candidates }
      byCandidates.set(key, outcome)
      outcomes.push(outcome)
    }
    outcome.addresses.push(result.address)
    for (const input of result.missing) {
      if (!outcome.missing.includes(input)) outcome.missing.push(input)
    }
  }
  return outcomes
}
