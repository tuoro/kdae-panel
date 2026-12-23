import { parseRoutingRules } from './daeconf'
import { parseOutbound } from './rules'
import { isIP } from './settings'

/** 输入框里的域名、网址或 IP。http:// 默认 80，其余 443。 */
export interface ParsedTarget {
  domain?: string
  address?: string
  port: number
}

export interface TraceRule {
  index: number
  text: string
  matched: boolean
}

export interface TraceResult {
  address: string
  outbound: string
  missing: string[]
  rules: TraceRule[]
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
    if (value.includes('://')) {
      url = new URL(value)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    } else {
      if (isIP(value)) return { address: value, port: 443 }
      if (value.startsWith('[') && value.endsWith(']') && isIP(value.slice(1, -1))) {
        return { address: value.slice(1, -1), port: 443 }
      }
      url = new URL(`https://${value}`)
    }
  } catch {
    return null
  }
  if (!url.hostname) return null
  const port = url.port ? Number(url.port) : url.protocol === 'http:' ? 80 : 443
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null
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
