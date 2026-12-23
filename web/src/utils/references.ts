import { findSection, maskComments, parseGroups, splice, STRING, unquote } from './daeconf'
import { readArguments } from './rules'

export type Named = 'group' | 'subscription' | 'node' | 'upstream'

interface Token { raw: string; value: string; start: number; end: number; quoted: boolean }
const TOKEN = new RegExp(`${STRING}|->|[!(),:]|[^\\s'"(),:]+`, 'g')
const IDENT = /^[A-Za-z_]\w*$/

function tokens(text: string, start: number, end: number): Token[] {
  const masked = maskComments(text.slice(start, end))
  return [...masked.matchAll(TOKEN)].map((match) => {
    const raw = match[0]
    const quoted = raw.startsWith("'") || raw.startsWith('"')
    return { raw, value: quoted ? unquote(raw) : raw, start: start + match.index!, end: start + match.index! + raw.length, quoted }
  })
}

/** 找出区间里的函数调用参数，位置是原文绝对位置。 */
function calls(text: string, start: number, end: number): { fn: string; args: { key: string; value: string; start: number; end: number }[] }[] {
  const list = tokens(text, start, end)
  const found: { fn: string; args: { key: string; value: string; start: number; end: number }[] }[] = []
  for (let index = 0; index < list.length; index += 1) {
    const token = list[index]
    if (token.quoted || !IDENT.test(token.value) || list[index + 1]?.raw !== '(') continue
    let depth = 0
    let close = -1
    for (let scan = index + 1; scan < list.length; scan += 1) {
      if (list[scan].raw === '(') depth += 1
      else if (list[scan].raw === ')' && --depth === 0) { close = scan; break }
    }
    if (close < 0) continue
    const open = list[index + 1]
    const inner = maskComments(text.slice(open.end, list[close].start))
    const args = readArguments(`${token.value}(${inner})`)
    const offset = token.value.length + 1
    if (args) found.push({ fn: token.value, args: args.map(({ key, value, start: at, end: to }) => ({ key, value, start: open.end + at - offset, end: open.end + to - offset })) })
  }
  return found
}

function outboundRefs(text: string, path: string, name: string): { start: number; end: number }[] {
  const section = findSection(text, path)
  if (!section) return []
  const list = tokens(text, section.bodyStart, section.bodyEnd)
  const found: { start: number; end: number }[] = []
  let depth = 0
  let previous = ''
  for (const token of list) {
    if (token.raw === '(') depth += 1
    else if (token.raw === ')') depth = Math.max(0, depth - 1)
    else if (depth === 0 && token.raw === '->') previous = '->'
    else if (depth === 0 && token.raw === ':') previous = ':'
    else if (depth === 0 && (previous === '->' || previous === ':')) {
      {
        const outbound = token.value.startsWith('must_') && token.value !== 'must_rules' ? token.value.slice(5) : token.value
        if (outbound === name) found.push({ start: token.start, end: token.end })
      }
      previous = ''
    } else if (depth === 0) previous = ''
    else previous = ''
  }
  return found
}

function conditionRefs(text: string, path: string, test: (fn: string, key: string) => boolean, name: string): { start: number; end: number }[] {
  const section = findSection(text, path)
  if (!section) return []
  return calls(text, section.bodyStart, section.bodyEnd).flatMap((call) =>
    call.args.filter((arg) => test(call.fn, arg.key) && arg.value === name).map(({ start, end }) => ({ start, end })))
}

export function findReferences(text: string, kind: Named, name: string): { start: number; end: number }[] {
  if (!name) return []
  const refs: { start: number; end: number }[] = []
  if (kind === 'group') {
    refs.push(...outboundRefs(text, 'routing', name))
  } else if (kind === 'upstream') {
    refs.push(...outboundRefs(text, 'dns.routing.request', name), ...outboundRefs(text, 'dns.routing.response', name))
    refs.push(...conditionRefs(text, 'dns.routing.response', (fn, key) => fn === 'upstream' && key === '', name))
  } else if (kind === 'subscription') {
    for (const group of parseGroups(text)) {
      for (const call of calls(text, group.section.bodyStart, group.section.bodyEnd)) {
        if (call.fn === 'subtag') refs.push(...call.args.filter(({ key, value }) => key === '' && value === name).map(({ start, end }) => ({ start, end })))
      }
    }
    refs.push(...conditionRefs(text, 'dns.routing.request', (fn, key) => (fn === 'sub' && key === 'tag') || (fn === 'subnode' && key === 'subtag'), name))
  } else {
    for (const group of parseGroups(text)) {
      for (const call of calls(text, group.section.bodyStart, group.section.bodyEnd)) {
        if (call.fn === 'name') refs.push(...call.args.filter(({ key, value }) => key === '' && value === name).map(({ start, end }) => ({ start, end })))
      }
    }
    refs.push(...conditionRefs(text, 'dns.routing.request', (fn, key) => (fn === 'node' && key === 'name') || (fn === 'subnode' && key === 'name'), name))
  }
  return refs.sort((left, right) => left.start - right.start)
}

export function renameReferences(text: string, kind: Named, from: string, to: string): string {
  if (from === to) return text
  return findReferences(text, kind, from).reduceRight((result, { start, end }) => {
    const raw = result.slice(start, end)
    const replacement = raw.startsWith('must_') && raw !== 'must_rules' ? `must_${to}` : to
    return splice(result, start, end, replacement)
  }, text)
}
