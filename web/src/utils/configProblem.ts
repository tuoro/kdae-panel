import { checkRegex } from './conditions'
import { findGroupClash, lineAt, parseGroups, parseRoutingRules, readSection } from './daeconf'
import { checkUpstreamURL, DNS_FIELDS, requestRules } from './dns'
import { findGroupProblems, groupMembers, readGroup } from './group'
import { ENTRY_PATHS } from './references'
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
  const nodes = readSection(text, 'node')
  const subscriptions = readSection(text, 'subscription')
  const countable = ![...nodes.unparsed, ...subscriptions.unparsed, ...subscriptions.entries].length && nodes.entries.every(({ tag }) => tag)
  for (const group of parseGroups(text)) {
    for (const { at, reason } of findGroupProblems(group)) add(at, `分组「${group.name}」${reason}`)
    // 从第几个节点开始用，超出了 dae 就启动不了；订阅里有几个节点这里不知道，只看手动节点
    const nth = Number(/^select\((\d+)\)$/.exec(group.policy?.value ?? '')?.[1] ?? 0) + 1
    const members = nth > 1 && countable ? groupMembers(readGroup(group)?.filters ?? [], nodes.entries.map(({ tag }) => ({ name: tag!, subscription: '' }))) : null
    if (members?.length && members.length < nth) add(group.policy!.valueStart, `分组「${group.name}」要从第 ${nth} 个节点开始用，但它只有 ${members.length} 个节点`)
  }

  for (const { match, start } of parseRoutingRules(text)) {
    for (const value of parseConditions(match, ROUTING_KINDS)?.flatMap(({ values }) => values) ?? []) {
      const reason = value.startsWith('regex:') && checkRegex(value.slice(6))
      if (reason) add(start, `「${value}」${reason}`)
    }
  }

  const { entries: upstreams, unparsed } = readSection(text, ENTRY_PATHS.upstream)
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
