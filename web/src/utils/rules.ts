import type { UiSelectOption } from '../components/ui/UiSelect.vue'
import { isQuotable, maskComments, parseRoutingRules, quote, STRING, unquote, type RoutingRule } from './daeconf'

/** 一个值占一行，前缀写在里面，例如 `geosite:cn`。 */
export interface Condition { name: string; not: boolean; values: string[] }
export interface Outbound { name: string; must: boolean; mark: string }
export interface RuleForm { conditions: Condition[]; outbound: Outbound }

export interface ConditionKind {
  name: string
  alias?: string
  /** 写在配置里的函数名，和 name 不一样才填。 */
  fn?: string
  /** 一行就是一个值，里面的逗号不拆。 */
  whole?: boolean
  /** 从现有的东西里挑，不能自己写。 */
  pick?: boolean
  label: string
  hint?: string
  /** 文本框空着时的提示。 */
  placeholder?: string
  prefixes?: readonly string[]
  /** dae 不收没有前缀的值，界面上直接写就补这个。 */
  implied?: string
  /** 只能从里面选一个的种类。 */
  options?: UiSelectOption[]
  /** 返回哪里不对，空字符串是通过。 */
  check?: (value: string) => string
}

/** 去向。label 和 value 一样的是用户自己的分组或上游，其余是内置的。 */
export interface Target extends UiSelectOption {
  hint?: string
  /** 只能用在规则里，不能用在 fallback。 */
  ruleOnly?: boolean
}

/** 一种规则：写在哪个块里，能用哪些条件和去向。分流规则一种，DNS 有请求和应答两种。 */
export interface RuleSet {
  path: string
  noun: string
  rest: string
  restNote: string
  kinds: readonly ConditionKind[]
  targets: readonly Target[]
  targetNoun: '分组' | '上游'
  /** 没写 fallback 时等于它。 */
  fallback: string
  /** 块写了就必须有 fallback。 */
  fallbackRequired?: boolean
  /** 去向能带 must 和 mark。 */
  flags?: boolean
  /** 每个值都对，合起来还可能不行。 */
  check?: (form: RuleForm) => string
}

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
export function splitValues(text: string, whole = false): string[] {
  if (whole) return text.split('\n').map((line) => line.trim()).filter(Boolean)
  return text.split('\n')
    .flatMap((line) => /^\s*(?:\w+_)?regex:/.test(line) ? line : line.split(/[,，]/))
    .map((value) => value.trim().replace(/^([a-z]\w*):\s+/i, '$1:'))
    .filter(Boolean)
}

/** 第一个写错的值和原因；都对返回空字符串。 */
export function checkValues(values: readonly string[], check?: ConditionKind['check']): string {
  if (!values.length) return '这里还没有填'
  for (const value of values) {
    const reason = isQuotable(value) ? check?.(value) : '不能同时有单引号和双引号，也不能用 \\ 结尾'
    if (reason) return `「${value}」${reason}`
  }
  return ''
}

/** 认不出，或者拆成一行一个值以后意思会变的，返回 null。 */
function parseValues(args: string, kind: ConditionKind): string[] | null {
  const values: string[] = []
  for (const [, written = '', quoted, bare] of takeAll(VALUE, args) ?? []) {
    if (kind.implied && !written) return null
    const prefix = written === kind.implied ? '' : written
    const value = (prefix && `${prefix}:`) + (quoted ? unquote(quoted) : bare)
    // domain('geosite:cn') 是名字就叫这个的域名，不是那份列表
    if (!value || prefixOf(value, kind) !== prefix || splitValues(value, kind.whole).join('\n') !== value) return null
    values.push(value)
  }
  if (kind.options && !(values.length === 1 && kind.options.some((option) => option.value === values[0]))) return null
  return values.length ? values : null
}

export function parseConditions(match: string, kinds: readonly ConditionKind[]): Condition[] | null {
  const conditions: Condition[] = []
  for (const [, not, name, args] of takeAll(CALL, match) ?? []) {
    const [found] = kinds.flatMap((kind) => {
      const values = (kind.fn ?? kind.name) === name || kind.alias === name ? parseValues(args, kind) : null
      return values ? { name: kind.name, not: not === '!', values } : []
    })
    if (!found) return null
    conditions.push(found)
  }
  return conditions.length ? conditions : null
}

/** 每个参数写在哪个函数里、带什么前缀，不管种类表里有没有；认不出就是 null。 */
export function readArguments(match: string): { fn: string; key: string; value: string }[] | null {
  const calls = takeAll(CALL, match)?.map(([, , fn, args]) => takeAll(VALUE, args)?.map(([, key = '', quoted, bare]) => ({ fn, key, value: quoted ? unquote(quoted) : bare })))
  return calls?.every((args) => args !== undefined) ? calls.flat() : null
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

export function outboundNotes({ must, mark }: Outbound): string[] {
  return [must ? '不接管 DNS' : '', mark && `标记 ${mark}`].filter(Boolean)
}

export function formatOutbound({ name, must, mark }: Outbound): string {
  const params = [must && 'must', mark && `mark: ${mark}`].filter(Boolean)
  return params.length ? `${name}(${params.join(', ')})` : name
}

/** 写在规则里的去向，没有的也列出来。 */
export function targetsWith({ targets, targetNoun }: RuleSet, name?: string): readonly Target[] {
  return !name || targets.some(({ value }) => value === name) ? targets : [...targets, { value: name, label: `${name}（没有这个${targetNoun}）` }]
}

export const targetLabel = ({ targets }: RuleSet, name: string) => targets.find(({ value }) => value === name)?.label ?? name

/** 都不符合时的去向：没写就用默认的，写了几个就是最后一个生效。 */
export function readFallback(text: string, { path, fallback }: Pick<RuleSet, 'path' | 'fallback'>): Outbound {
  const rule = parseRoutingRules(text, path).findLast((item) => item.isFallback)
  const plain = { name: rule?.outbound ?? fallback, must: false, mark: '' }
  return parseOutbound(plain.name) ?? plain
}

export function formatConditions(conditions: readonly Condition[], kinds: readonly ConditionKind[]): string {
  return conditions.map(({ name, not, values }) => {
    const kind = kinds.find((item) => item.name === name)!
    const args = values.map((value) => {
      const own = prefixOf(value, kind)
      const text = own ? value.slice(own.length + 1) : value
      const prefix = own || (kind.implied ?? '')
      return (prefix && `${prefix}:`) + (BARE.test(text) ? text : quote(text))
    })
    return `${not ? '!' : ''}${kind.fn ?? name}(${args.join(', ')})`
  }).join(' && ')
}

export const formatRule = ({ conditions, outbound }: RuleForm, kinds: readonly ConditionKind[]) => `${formatConditions(conditions, kinds)} -> ${formatOutbound(outbound)}`

/** 原文正好是一条规则就返回它，前后只能再有注释。 */
export function singleRule(raw: string): RoutingRule | null {
  const text = `routing {\n${raw}\n}`
  const [rule, ...others] = parseRoutingRules(text)
  return rule && !others.length && !rule.isFallback && maskComments(text).slice(rule.start, rule.end) === maskComments(raw).trim() ? rule : null
}

/** 规则换成表单内容。中间夹着注释的不行：写回去注释就丢了。 */
export function readForm(rule: RoutingRule | null, raw: string, { kinds, flags }: Pick<RuleSet, 'kinds' | 'flags'>): RuleForm | null {
  const conditions = rule && maskComments(raw) === raw ? parseConditions(rule.match, kinds) : null
  const outbound = conditions && parseOutbound(rule!.outbound)
  return conditions && outbound && (flags || formatOutbound(outbound) === outbound.name) ? { conditions, outbound } : null
}

/** 列表里的中文写法；值多了写前三个和总数。 */
export interface RulePart {
  text: string
  strong?: boolean
}

/** 列表和规则测试共用的条件写法；表单读不懂的规则退回原文。 */
export function ruleParts(row: {
  raw: string
  outbound?: Outbound
  conditions: readonly { label: string; value: string }[]
}): RulePart[] {
  if (!row.outbound) return [{ text: row.raw }]
  const parts: RulePart[] = []
  row.conditions.forEach(({ label, value }, index) => {
    if (index) parts.push({ text: ' 且 ' })
    parts.push({ text: `${label} ` })
    parts.push({ text: value, strong: true })
  })
  return parts
}

export const ruleText = (row: Parameters<typeof ruleParts>[0]): string => ruleParts(row).map(({ text }) => text).join('')

export function describeConditions(conditions: readonly Condition[], kinds: readonly ConditionKind[]): { label: string; value: string }[] {
  return conditions.map(({ name, not, values }) => {
    const kind = kinds.find((item) => item.name === name)!
    const texts = values.map((value) => kind.options?.find((option) => option.value === value)?.label ?? value)
    return {
      label: kind.label + (not ? '不是' : ''),
      value: texts.slice(0, 3).join('、') + (texts.length > 3 ? ` 等\u00a0${texts.length}\u00a0项` : ''),
    }
  })
}
