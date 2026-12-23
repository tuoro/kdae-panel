import { isQuotable, quote } from './daeconf'
import type { UiSelectOption } from '../components/ui/UiSelect.vue'

export interface Condition {
  name: string
  not: boolean
  values: string[]
}

export interface Outbound {
  name: string
  must: boolean
  mark: string
}

export interface ConditionKind {
  name: string
  alias?: string
  label: string
  hint: string
  prefixes?: string[]
  options?: UiSelectOption[]
  check?: (value: string) => string
}

const SAFE_VALUE = /^[A-Za-z0-9_*@.!%+=/\\^$~-]+$/

function needsQuote(value: string): boolean {
  return value === '' || !SAFE_VALUE.test(value)
}

function quoted(text: string, start: number): { value: string; end: number } | null {
  const mark = text[start]
  if (mark !== "'" && mark !== '"') return null
  for (let index = start + 1; index < text.length; index += 1) {
    if (text[index] === '\\' && text[index + 1] === mark) { index += 1; continue }
    if (text[index] === mark) return { value: text.slice(start + 1, index), end: index + 1 }
  }
  return null
}

function parseValue(raw: string, kind: ConditionKind): { value: string } | null {
  const text = raw.trim()
  if (!text) return null
  if (text[0] === "'" || text[0] === '"') {
    const token = quoted(text, 0)
    if (!token || token.end !== text.length) return null
    // 整个值带引号，内容长得像前缀：表单无法确定它是不是前缀，交给原文。
    if (/^[A-Za-z][A-Za-z0-9_-]*:/.test(token.value)) return null
    return { value: token.value }
  }
  const prefix = /^([A-Za-z][A-Za-z0-9_-]*):\s*/.exec(text)
  if (prefix && kind.prefixes?.includes(prefix[1])) {
    const rest = text.slice(prefix[0].length)
    if (!rest) return null
    if (rest[0] === "'" || rest[0] === '"') {
      const token = quoted(rest, 0)
      if (!token || token.end !== rest.length) return null
      return { value: `${prefix[1]}:${token.value}` }
    }
    if (/['"]/.test(rest)) return null
    return { value: `${prefix[1]}:${rest.trim()}` }
  }
  if (/['"]/.test(text)) return null
  return { value: text }
}

function formatValue(value: string, kind: ConditionKind): string {
  const prefix = kind.prefixes?.map((item) => `${item}:`).find((item) => value.startsWith(item))
  if (prefix) {
    const payload = value.slice(prefix.length)
    const body = needsQuote(payload) ? (isQuotable(payload) ? quote(payload) : payload) : payload
    return `${prefix}${body}`
  }
  if (!needsQuote(value)) return value
  return isQuotable(value) ? quote(value) : value
}

function splitTop(text: string, separator: string): string[] | null {
  const parts: string[] = []
  let start = 0
  let depth = 0
  let quoteMark = ''
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quoteMark) {
      if (char === '\\' && text[index + 1] === quoteMark) index += 1
      else if (char === quoteMark) quoteMark = ''
      continue
    }
    if (char === "'" || char === '"') { quoteMark = char; continue }
    if (char === '(') { depth += 1; continue }
    if (char === ')') { depth -= 1; if (depth < 0) return null; continue }
    if (depth !== 0) continue
    if (text.startsWith(separator, index)) {
      parts.push(text.slice(start, index))
      index += separator.length - 1
      start = index + 1
    }
  }
  if (depth !== 0 || quoteMark) return null
  parts.push(text.slice(start))
  return parts
}

export function parseConditions(match: string, kinds: ConditionKind[]): Condition[] | null {
  const terms = splitTop(match.trim(), '&&')
  if (!terms || terms.some((term) => !term.trim())) return null
  const conditions: Condition[] = []
  for (const rawTerm of terms) {
    let term = rawTerm.trim()
    let not = false
    if (term.startsWith('!')) {
      not = true
      term = term.slice(1).trim()
      if (term.startsWith('!')) return null
    }
    const head = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(/.exec(term)
    if (!head) return null
    const kind = kinds.find((item) => item.name === head[1] || item.alias === head[1])
    if (!kind) return null
    const open = head[0].length - 1
    let depth = 0
    let quoteMark = ''
    let close = -1
    for (let index = open; index < term.length; index += 1) {
      const char = term[index]
      if (quoteMark) {
        if (char === '\\' && term[index + 1] === quoteMark) index += 1
        else if (char === quoteMark) quoteMark = ''
        continue
      }
      if (char === "'" || char === '"') { quoteMark = char; continue }
      if (char === '(') depth += 1
      else if (char === ')') {
        depth -= 1
        if (depth === 0) { close = index; break }
      }
    }
    if (close < 0 || term.slice(close + 1).trim() !== '') return null
    const args = splitTop(term.slice(open + 1, close), ',')
    if (!args || args.length === 0) return null
    const values: string[] = []
    for (const arg of args) {
      const parsed = parseValue(arg, kind)
      if (!parsed) return null
      values.push(parsed.value)
    }
    conditions.push({ name: kind.name, not, values })
  }
  return conditions
}

export function formatConditions(conditions: Condition[], kinds: ConditionKind[]): string {
  return conditions.map((condition) => {
    const kind = kinds.find((item) => item.name === condition.name || item.alias === condition.name)
      ?? { name: condition.name, label: condition.name, hint: '' }
    const values = condition.values.map((value) => formatValue(value, kind)).join(', ')
    return `${condition.not ? '!' : ''}${kind.name}(${values})`
  }).join(' && ')
}

export function parseOutbound(text: string): Outbound | null {
  const raw = text.trim()
  if (!raw) return null
  if (/^must_rules$/.test(raw)) return { name: 'must_rules', must: false, mark: '' }
  const legacy = /^must_([A-Za-z0-9_.-]+)$/.exec(raw)
  if (legacy) return { name: legacy[1], must: true, mark: '' }
  const match = /^([A-Za-z0-9_.-]+)(?:\(([\s\S]*)\))?$/.exec(raw)
  if (!match) return null
  const name = match[1]
  if (name === 'must_rules' && match[2] !== undefined) return null
  if (match[2] === undefined) return { name, must: false, mark: '' }
  const inner = match[2].trim()
  if (!inner) return null
  let must = false
  let mark = ''
  for (const part of inner.split(',')) {
    const item = part.trim()
    if (!item) return null
    if (item === 'must') {
      if (must) return null
      must = true
      continue
    }
    const markMatch = /^mark\s*:\s*([^\s,]+)$/.exec(item)
    if (!markMatch || mark) return null
    mark = markMatch[1]
  }
  return { name, must, mark }
}

export function formatOutbound(outbound: Outbound): string {
  if (outbound.name === 'must_rules') return 'must_rules'
  const flags: string[] = []
  if (outbound.must) flags.push('must')
  if (outbound.mark.trim()) flags.push(`mark: ${outbound.mark.trim()}`)
  return flags.length ? `${outbound.name}(${flags.join(', ')})` : outbound.name
}
