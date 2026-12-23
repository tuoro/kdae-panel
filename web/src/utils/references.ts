import { findSection, maskComments, splice, STRING, unquote } from './daeconf'

export type Named = 'group' | 'subscription' | 'node' | 'upstream'
export interface Reference { start: number; end: number }

const TOKEN = new RegExp(`${STRING}|->|[!(),:]|[^\\s!(),:'"]+`, 'g')

/** 名称会写在哪些块的什么位置：`->` 和 `:` 是去向，`sub(tag` 是 sub() 里 tag: 后面的值，`name(` 是 name() 里不带前缀的值。 */
const PLACES: Record<Named, Record<string, readonly string[]>> = {
  group: { routing: ['->', ':'] },
  subscription: { group: ['subtag('], 'dns.routing.request': ['sub(tag', 'subnode(subtag'] },
  node: { group: ['name('], 'dns.routing.request': ['node(name', 'subnode(name'] },
  upstream: { 'dns.routing.request': ['->', ':'], 'dns.routing.response': ['->', ':', 'upstream('] },
}

/** 哪里用到了这个名称。逐个词看，所以表单读不懂的规则和条件也算。 */
export function findReferences(text: string, kind: Named, name: string): Reference[] {
  const masked = maskComments(text)
  return Object.entries(PLACES[kind]).flatMap(([path, places]) => {
    const section = findSection(text, path)
    if (!section) return []
    const tokens = [...masked.slice(section.bodyStart, section.bodyEnd).matchAll(TOKEN)]
    let call = ''
    return tokens.flatMap(({ 0: token, index }, at) => {
      const before = tokens[at - 1]?.[0] ?? ''
      if (token === '(') call = before
      else if (token === ')') call = ''
      const place = call ? `${call}(${before === ':' ? tokens[at - 2][0] : ''}` : before
      // 后面跟着冒号的是前缀，不是值
      if (!places.includes(place) || tokens[at + 1]?.[0] === ':') return []
      const must = kind === 'group' && token.startsWith('must_') && token !== 'must_rules' ? 'must_'.length : 0
      if (unquote(token.slice(must)) !== name) return []
      const start = section.bodyStart + index
      return [{ start: start + must, end: start + token.length }]
    })
  }).sort((left, right) => left.start - right.start)
}

export function renameReferences(text: string, kind: Named, from: string, to: string): string {
  return findReferences(text, kind, from).reduceRight((result, { start, end }) => splice(result, start, end, to), text)
}
