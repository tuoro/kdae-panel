import type { UiSelectOption } from '../components/ui/UiSelect.vue'
import { isQuotable, maskComments, parseRoutingRules, quote, unquote, type RoutingRule } from './daeconf'

/** 一个值占一行，前缀写在里面，例如 `geosite:cn`。 */
export interface Condition { name: string; not: boolean; values: string[] }
export interface Outbound { name: string; must: boolean; mark: string }
export interface RuleForm { conditions: Condition[]; outbound: Outbound }

export interface ConditionKind {
  name: string
  alias?: string
  label: string
  hint?: string
  prefixes?: string[]
  /** 只能从里面选一个的种类。 */
  options?: UiSelectOption[]
  /** 返回哪里不对，空字符串是通过。 */
  check?: (value: string) => string
  /** 界面显示与写回时的转换，例如 DNS 的 suffix:a.com 显示成 a.com。 */
  display?: (value: string) => string
  store?: (value: string) => string
}

// 和 dae 的词法一致：`\'` 不结束字符串
const STRING = /'(?:\\'|[^'\\]|\\(?!'))*'|"(?:\\"|[^"\\]|\\(?!"))*"/.source
const CALL = new RegExp(`^\\s*(!?)\\s*(\\w+)\\s*\\(((?:${STRING}|[^'"()])*)\\)\\s*(?:&&|$)`)
const VALUE = new RegExp(`^\\s*(?:([a-z]\\w*)\\s*:\\s*)?(?:(${STRING})|([^\\s,'":]+))\\s*(?:,|$)`, 'i')
/** 不加引号意思也不变的值；其余的都加，加了不会错。 */
const BARE = /^[\w.@!/-]+$/

/** 从头一段段匹配到用完；中间有认不出的返回 null。 */
function takeAll(pattern: RegExp, text: string): RegExpExecArray[] | null {
  const found: RegExpExecArray[] = []
  for (let rest = text; rest.trim();) {
    const match = pattern.exec(rest)
    if (!match) return null
    found.push(match)
    rest = rest.slice(match[0].length)
  }
  return found
}

const prefixOf = (value: string, kind: ConditionKind) => kind.prefixes?.find((prefix) => value.startsWith(`${prefix}:`)) ?? ''

/** 框里的内容拆成一个个值：换行和逗号都算分隔，正则里的逗号除外。 */
export function splitValues(text: string): string[] {
  return text.split('\n')
    .flatMap((line) => /^\s*regex:/.test(line) ? line : line.split(/[,，]/))
    .map((value) => value.trim().replace(/^([a-z]\w*):\s+/i, '$1:'))
    .filter(Boolean)
}

/** 第一个写错的值和原因；都对返回空字符串。 */
export function checkValues(values: readonly string[], check?: ConditionKind['check']): string {
  if (!values.length) return '这里还没有填'
  for (const value of values) {
    const reason = isQuotable(value) ? check?.(value) : '不能同时有单引号和双引号'
    if (reason) return `「${value}」${reason}`
  }
  return ''
}

/** 认不出，或者拆成一行一个值以后意思会变的，返回 null。 */
function parseValues(args: string, kind: ConditionKind): string[] | null {
  const values: string[] = []
  for (const [, prefix = '', quoted, bare] of takeAll(VALUE, args) ?? []) {
    const value = (prefix && `${prefix}:`) + (quoted ? unquote(quoted) : bare)
    // domain('geosite:cn') 是名字就叫这个的域名，不是那份列表
    if (prefixOf(value, kind) !== prefix || splitValues(value).join('\n') !== value) return null
    values.push(value)
  }
  if (kind.options && !(values.length === 1 && kind.options.some((option) => option.value === values[0]))) return null
  return values.length ? values : null
}

export function parseConditions(match: string, kinds: readonly ConditionKind[]): Condition[] | null {
  const conditions: Condition[] = []
  for (const [, not, name, args] of takeAll(CALL, match) ?? []) {
    const kind = kinds.find((item) => item.name === name || item.alias === name)
    const values = kind && parseValues(args, kind)
    if (!values) return null
    conditions.push({ name: kind.name, not: not === '!', values })
  }
  return conditions.length ? conditions : null
}

export function parseOutbound(text: string): Outbound | null {
  const [, must, name, params] = /^(must_(?!rules\b))?([^\s()'"]+)\s*(?:\(([^()]*)\))?$/.exec(text) ?? []
  if (!name) return null
  const outbound = { name, must: Boolean(must), mark: '' }
  for (const param of params?.split(',') ?? []) {
    const mark = /^\s*mark\s*:\s*(\w+)\s*$/.exec(param)?.[1]
    if (mark) outbound.mark = mark
    else if (param.trim() === 'must') outbound.must = true
    else return null
  }
  return outbound
}

export function formatOutbound({ name, must, mark }: Outbound): string {
  const params = [must && 'must', mark && `mark: ${mark}`].filter(Boolean)
  return params.length ? `${name}(${params.join(', ')})` : name
}

export function formatRule({ conditions, outbound }: RuleForm, kinds: readonly ConditionKind[]): string {
  const calls = conditions.map(({ name, not, values }) => {
    const kind = kinds.find((item) => item.name === name)!
    const args = values.map((rawValue) => {
      const value = kind.store?.(rawValue) ?? rawValue
      const prefix = prefixOf(value, kind)
      const text = prefix ? value.slice(prefix.length + 1) : value
      return (prefix && `${prefix}:`) + (BARE.test(text) ? text : quote(text))
    })
    return `${not ? '!' : ''}${name}(${args.join(', ')})`
  })
  return `${calls.join(' && ')} -> ${formatOutbound(outbound)}`
}

/** 原文正好是一条规则就返回它，前后只能再有注释。 */
export function singleRule(raw: string): RoutingRule | null {
  const text = `routing {\n${raw}\n}`
  const [rule, ...others] = parseRoutingRules(text)
  return rule && !others.length && !rule.isFallback && maskComments(text).slice(rule.start, rule.end) === maskComments(raw).trim() ? rule : null
}

/** 规则换成表单内容。中间夹着注释的不行：写回去注释就丢了。 */
export function readForm(rule: RoutingRule | null, raw: string, kinds: readonly ConditionKind[]): RuleForm | null {
  const conditions = rule && maskComments(raw) === raw ? parseConditions(rule.match, kinds) : null
  const outbound = conditions && parseOutbound(rule!.outbound)
  return conditions && outbound ? { conditions, outbound } : null
}

/** 列表里的中文写法；值多了写前三个和总数。 */
export function describeConditions(conditions: readonly Condition[], kinds: readonly ConditionKind[]): { label: string; value: string }[] {
  return conditions.map(({ name, not, values }) => {
    const kind = kinds.find((item) => item.name === name)!
    const texts = values.map((value) => kind.display?.(value) ?? kind.options?.find((option) => option.value === value)?.label ?? value)
    return {
      label: kind.label + (not ? '不是' : ''),
      value: texts.slice(0, 3).join('、') + (texts.length > 3 ? ` 等\u00a0${texts.length}\u00a0项` : ''),
    }
  })
}
