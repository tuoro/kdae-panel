import { checkRegex } from './conditions'
import { groupMembers, readGroup, type NodeItem } from './group'
import { parseNodeLink } from './nodelink'
import { findGroupClash, lineAt, parseGroups, parseRoutingRules, readSection, unquote, type Group } from './daeconf'
import { checkUpstreamURL, DNS_FIELDS, requestRules, UPSTREAM } from './dns'
import { ROUTING_KINDS } from './routing'
import { parseConditions, parseOutbound, readArguments } from './rules'
import { readSettings } from './settings'

export interface ConfigProblem { line: number; reason: string }


function checkDuration(raw: string): boolean {
  return /^-?\d+(?:\.\d+)?(?:ms|s|h)$/.test(raw.trim())
}

/** 分组条件里校验放过、重载才失败的写法；读不懂的放行。 */
function inspectGroupCondition(value: string): string {
  const trimmed = value.trim()
  let bracket = -1
  for (let index = 0; index < trimmed.length; index += 1) {
    if (trimmed[index] === "'" || trimmed[index] === '"') {
      const end = trimmed.indexOf(trimmed[index], index + 1)
      if (end < 0) break
      index = end
    } else if (trimmed[index] === '[') { bracket = index; break }
  }
  const expression = bracket >= 0 ? trimmed.slice(0, bracket).trim() : trimmed
  const tail = bracket >= 0 ? trimmed.slice(bracket).trim() : ''
  if (tail) {
    let rest = tail
    let seenLatency = false
    while (rest) {
      const end = rest.indexOf(']')
      if (!rest.startsWith('[') || end < 0) return ''
      const modifier = rest.slice(1, end)
      rest = rest.slice(end + 1).trim()
      for (const part of modifier.split(',').map((item) => item.trim()).filter(Boolean)) {
        const match = /^([A-Za-z_]\w*)\s*:\s*(.+)$/.exec(part)
        if (!match) return ''
        if (match[1] !== 'add_latency') return `这里只能写 add_latency，不能写「${match[1]}」`
        if (!seenLatency) {
          seenLatency = true
          if (!checkDuration(match[2])) return 'add_latency 要写成 200ms、-500ms、1.5s 或 2h 这样'
        }
      }
    }
  }
  const args = readArguments(expression)
  if (!args) return ''
  for (const arg of args) {
    if (arg.fn === 'subtag') {
      if (arg.key !== '' && arg.key !== 'regex') return `订阅条件里没有「${arg.key}」这个前缀`
    } else if (arg.fn === 'name') {
      if (!['', 'keyword', 'regex'].includes(arg.key)) return `节点条件里没有「${arg.key}」这个前缀`
    } else return `没有「${arg.fn}」这种分组条件`
    if (arg.key === 'regex') {
      const reason = checkRegex(arg.value, true)
      if (reason) return `「${arg.value}」${reason}`
    }
  }
  return ''
}

function checkGroup(group: Group, text: string): { at: number; reason: string }[] {
  const found: { at: number; reason: string }[] = []
  if (group.policy) {
    const at = group.policy.declarationStart
    const policy = unquote(group.policy.value.trim())
    if (policy === 'fixed' || /^fixed\(\s*\)$/.test(policy)) {
      found.push({ at, reason: `分组「${group.name}」的 fixed 后面要写数字` })
    } else if (!/^(?:min_moving_avg|min_avg10|min(?:\(\d+\))?|random|select(?:\(\d+\))?|fixed\(-?\d+\))$/.test(policy)) {
      found.push({ at, reason: `分组「${group.name}」的「${policy}」不是 dae 认识的选节点方式` })
    } else if (/^select\([1-9]\d*\)$/.test(policy)) {
      const wanted = Number(/\((\d+)\)/.exec(policy)![1])
      // 只有能从配置本身数清楚节点、且确实有节点时才检查下标，下载订阅的节点数未知就放行。
      if (!readSection(text, 'subscription').entries.length) {
        const nodes: NodeItem[] = readSection(text, 'node').entries.map((entry) => ({
          name: entry.tag || parseNodeLink(entry.value)?.name.trim() || '',
          subscription: '',
        }))
        const form = readGroup(group)
        const members = form && nodes.length ? groupMembers(form.filters, nodes) : null
        if (members && members.length > 0 && wanted >= members.length) {
          found.push({ at, reason: `分组「${group.name}」要从第 ${wanted + 1} 个节点开始用，但它只有 ${members.length} 个节点` })
        }
      }
    }
  }
  for (const filter of group.filters) {
    const reason = inspectGroupCondition(filter.value)
    if (reason) found.push({ at: filter.valueStart, reason: `分组「${group.name}」的过滤条件：${reason}` })
  }
  return found
}

/** `dae validate` 会放过、要到启动或重载才失败的写法，返回最前面的一处。读不懂的一律放行，交给 dae。 */
export function findProblem(text: string): ConfigProblem | null {
  const found: ConfigProblem[] = []
  const add = (at: number, reason: string) => reason && found.push({ line: lineAt(text, at), reason })

  const clash = findGroupClash(text)
  if (clash) found.push(clash)
  for (const group of parseGroups(text)) {
    for (const problem of checkGroup(group, text)) add(problem.at, problem.reason)
  }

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
