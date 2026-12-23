import { checkRegex } from './conditions'
import { findGroupClash, lineAt, parseRoutingRules, readSection } from './daeconf'
import { checkUpstreamURL, DNS_FIELDS, requestRules, UPSTREAM } from './dns'
import { ROUTING_KINDS } from './routing'
import { parseConditions, parseOutbound } from './rules'
import { readSettings } from './settings'

export interface ConfigProblem { line: number; reason: string }

/** `dae validate` 会放过、要到启动或重载才失败的写法，返回最前面的一处。读不懂的一律放行，交给 dae。 */
export function findProblem(text: string): ConfigProblem | null {
  const found: ConfigProblem[] = []
  const add = (at: number, reason: string) => reason && found.push({ line: lineAt(text, at), reason })

  const clash = findGroupClash(text)
  if (clash) found.push(clash)

  for (const { match, start } of parseRoutingRules(text)) {
    for (const value of parseConditions(match, ROUTING_KINDS)?.flatMap(({ values }) => values) ?? []) {
      const reason = value.startsWith('regex:') && checkRegex(value.slice(6))
      if (reason) add(start, `「${value}」${reason}`)
    }
  }

  const { entries: upstreams, unparsed } = readSection(text, UPSTREAM)
  for (const { tag, value, lineStart } of upstreams) {
    const reason = tag ? checkUpstreamURL(value) : '前面要写名称'
    if (reason) add(lineStart, `DNS 上游「${tag ?? value}」${reason}`)
  }
  for (const [key, { value, line }] of readSettings(text, 'dns', DNS_FIELDS).items) {
    const { label, check } = DNS_FIELDS.get(key)!
    const reason = ['ipversion_prefer', 'bind'].includes(key) && value !== null && check!(value)
    if (reason) found.push({ line, reason: `${label}${reason}` })
  }
  const { path, kinds, check } = requestRules(upstreams.map(({ tag }) => tag ?? ''))
  for (const { match, outbound, start } of unparsed.length ? [] : parseRoutingRules(text, path)) {
    const conditions = parseConditions(match, kinds)
    const target = conditions && parseOutbound(outbound)
    if (target) add(start, check!({ conditions, outbound: target }))
  }
  return found.sort((left, right) => left.line - right.line)[0] ?? null
}
