import { appendToSection, isQuotable, isValidTag, parseGroups, quote, type Group, type GroupProperty, splice, unquote } from './daeconf'
import { checkRegex } from './conditions'
import { renameReferences } from './references'
import { readArguments, type Argument, type Condition, type ConditionKind, type Target } from './rules'

export const GROUP_KINDS: readonly ConditionKind[] = [
  { name: 'subtag', fn: 'subtag', label: '订阅', pick: true },
  { name: 'name', fn: 'name', label: '节点', pick: true },
  { name: 'name_keyword', fn: 'name', label: '名称关键词', prefixes: ['keyword'], implied: 'keyword', whole: true },
  {
    name: 'name_regex', fn: 'name', label: '名称正则', prefixes: ['regex'], implied: 'regex', whole: true,
    check: (value) => checkRegex(value, true),
  },
]
const kindOf = (name: string) => GROUP_KINDS.find((kind) => kind.name === name)!

export interface GroupFilter { conditions: Condition[]; latency: string }
export interface GroupForm { name: string; policy: string; filters: GroupFilter[] }
export interface NodeItem { name: string; subscription: string }

interface CallInfo { fn: string; not: boolean; args: Argument[]; start: number; end: number; close: number }

function scanCalls(expression: string, base = 0): CallInfo[] | null {
  const found: CallInfo[] = []
  let index = 0
  const skip = () => { while (index < expression.length && /\s/.test(expression[index])) index += 1 }
  while (true) {
    skip()
    if (index >= expression.length) return found.length ? found : null
    if (found.length && !expression.startsWith('&&', index)) return null
    if (found.length) index += 2
    skip()
    const start = index
    const not = expression[index] === '!'
    if (not) { index += 1; skip() }
    const fn = /^[A-Za-z_]\w*/.exec(expression.slice(index))
    if (!fn) return null
    index += fn[0].length
    skip()
    if (expression[index] !== '(') return null
    const open = index
    let depth = 0
    let close = -1
    for (let cursor = index; cursor < expression.length; cursor += 1) {
      const char = expression[cursor]
      if (char === "'" || char === '"') {
        const quoted = new RegExp(`^${/'(?:\\'|[^'\\]|\\(?!'))*'|"(?:\\"|[^"\\]|\\(?!"))*"/.source}`).exec(expression.slice(cursor))
        if (!quoted) return null
        cursor += quoted[0].length - 1
      } else if (char === '(') depth += 1
      else if (char === ')' && --depth === 0) { close = cursor; break }
    }
    if (close < 0) return null
    const callText = expression.slice(start, close + 1)
    const args = readArguments(callText)
    if (!args) return null
    found.push({
      fn: fn[0], not, args: args.map((arg) => ({ ...arg, start: base + start + arg.start, end: base + start + arg.end })),
      start: base + start, end: base + close + 1, close: base + close,
    })
    index = close + 1
  }
}

/** 把 5ms、-500ms、1.5s、2h 换成毫秒；格式不对返回 null。 */
function readDuration(raw: string): string | null {
  const match = /^(-?)(\d+(?:\.\d+)?)(ms|s|h)$/.exec(raw.trim())
  if (!match) return null
  const factor = match[3] === 'h' ? 3_600_000 : match[3] === 's' ? 1000 : 1
  const value = (match[1] ? -1 : 1) * Number(match[2]) * factor
  return String(value)
}

interface ParsedFilter { filter: GroupFilter; calls: CallInfo[] }

/** 拆 filter 的值：条件表达式加可选的 [add_latency: 5ms]。表单表达不了返回 null。 */
function parseFilterValue(value: string, base = 0): ParsedFilter | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  let expression = trimmed
  const modifiers: string[] = []
  let cursor = 0
  let bracketStart = -1
  // 从后往前找不处于引号里的 [key: value] 尾巴
  outer: while (cursor < trimmed.length) {
    const char = trimmed[cursor]
    if (char === "'" || char === '"') {
      const quoted = new RegExp(`^${/'(?:\\'|[^'\\]|\\(?!'))*'|"(?:\\"|[^"\\]|\\(?!"))*"/.source}`).exec(trimmed.slice(cursor))
      if (!quoted) return null
      cursor += quoted[0].length
      continue
    }
    if (char === '[') {
      let end = cursor + 1
      let depth = 1
      for (; end < trimmed.length; end += 1) {
        const inner = trimmed[end]
        if (inner === "'" || inner === '"') {
          const quoted = new RegExp(`^${/'(?:\\'|[^'\\]|\\(?!'))*'|"(?:\\"|[^"\\]|\\(?!"))*"/.source}`).exec(trimmed.slice(end))
          if (!quoted) return null
          end += quoted[0].length - 1
        } else if (inner === '[') depth += 1
        else if (inner === ']' && --depth === 0) break
      }
      if (depth !== 0) return null
      if (trimmed.slice(end + 1).trim() === '') {
        bracketStart = cursor
        modifiers.push(trimmed.slice(cursor + 1, end))
        break outer
      }
      return null
    }
    cursor += 1
  }
  if (bracketStart >= 0) expression = trimmed.slice(0, bracketStart).trim()
  let latency = ''
  let seenLatency = false
  for (const modifier of modifiers.reverse()) {
    for (const part of modifier.split(',').map((item) => item.trim())) {
      const match = /^([A-Za-z_]\w*)\s*:\s*(.+)$/.exec(part)
      if (!match || match[1] !== 'add_latency' || seenLatency) return null
      const ms = readDuration(match[2])
      if (ms === null) return null
      latency = ms
      seenLatency = true
    }
  }
  const calls = scanCalls(expression, base)
  if (!calls || calls.length === 0) return null
  const conditions: Condition[] = []
  for (const call of calls) {
    if (call.args.length === 0) return null
    const keys = new Set(call.args.map((arg) => arg.key))
    if (keys.size !== 1) return null
    const key = call.args[0].key
    let name = ''
    if (call.fn === 'subtag' && key === '') name = 'subtag'
    else if (call.fn === 'name' && key === '') name = 'name'
    else if (call.fn === 'name' && key === 'keyword') name = 'name_keyword'
    else if (call.fn === 'name' && key === 'regex') name = 'name_regex'
    else return null
    const values = call.args.map((arg) => arg.value)
    if (values.some((item) => item === '')) return null
    conditions.push({ name, not: call.not, values })
  }
  return { filter: { conditions, latency }, calls }
}

const policyRaw = (value: string) => unquote(value.trim())
function canonicalPolicy(raw: string): string {
  const value = policyRaw(raw)
  return value === 'select(0)' ? 'select' : value
}

/** 表单不能完整表达就是 null。 */
export function readGroup(group: Group): GroupForm | null {
  if (!group.policy || !group.policy.editable) return null
  const policy = canonicalPolicy(group.policy.value)
  if (!policy) return null
  const filters: GroupFilter[] = []
  for (const property of group.filters) {
    if (!property.editable || /[\r\n]/.test(property.value)) return null
    const parsed = parseFilterValue(property.value)
    if (!parsed) return null
    filters.push(parsed.filter)
  }
  return { name: group.name, policy, filters }
}

function quoteValue(value: string, bare: boolean): string {
  if (!isQuotable(value)) throw new Error('值里同时有单引号和双引号，配置无法无损保存')
  return bare && isValidTag(value) ? value : quote(value)
}

function formatFilter(filter: GroupFilter): string {
  const conditions = filter.conditions.map((condition) => {
    const kind = kindOf(condition.name)
    const fn = kind.fn ?? kind.name
    const prefix = condition.name === 'name_keyword' ? 'keyword' : condition.name === 'name_regex' ? 'regex' : ''
    const args = condition.values.map((value) => prefix
      ? `${prefix}: ${quoteValue(value, false)}`
      : quoteValue(value, true)).join(', ')
    return `${condition.not ? '!' : ''}${fn}(${args})`
  }).join(' && ')
  const latency = filter.latency === '' ? '' : ` [add_latency: ${filter.latency}ms]`
  return conditions + latency
}

const sameFilter = (left: GroupFilter, right: GroupFilter) => {
  if (left.latency !== right.latency || left.conditions.length !== right.conditions.length) return false
  return left.conditions.every((condition, index) => {
    const other = right.conditions[index]
    return condition.name === other.name && condition.not === other.not && condition.values.length === other.values.length
      && condition.values.every((value, at) => value === other.values[at])
  })
}

function newlineOf(text: string): string { return text.includes('\r\n') && !/[^\r]\n/.test(text) ? '\r\n' : '\n' }

function bodyIndent(text: string, group: Group): string {
  const body = text.slice(group.section.bodyStart, group.section.bodyEnd)
  for (const line of body.split('\n')) {
    if (line.trim() !== '' && line.trim() !== '}') return /^[ \t]*/.exec(line.replace(/\r$/, ''))?.[0] ?? '  '
  }
  return '  '
}

/** 在分组结束前插入一行，保留原有换行风格和缩进。 */
function insertBodyLine(text: string, group: Group, declaration: string): string {
  const newline = newlineOf(text)
  const indent = bodyIndent(text, group)
  const closeLineStart = text.lastIndexOf('\n', group.section.bodyEnd - 1) + 1
  const closePrefix = text.slice(closeLineStart, group.section.bodyEnd)
  if (closeLineStart <= group.section.bodyEnd && closePrefix.trim() === '' && text[group.section.bodyEnd] === '}') {
    return splice(text, closeLineStart, closeLineStart, `${indent}${declaration}${newline}`)
  }
  const body = text.slice(group.section.bodyStart, group.section.bodyEnd)
  if (body.trim() === '') return splice(text, group.section.bodyStart, group.section.bodyEnd, `${newline}${indent}${declaration}${newline}`)
  return splice(text, group.section.bodyEnd, group.section.bodyEnd, `${newline}${indent}${declaration}${newline}`)
}

interface Operation { start: number; end: number; text: string }

function removeOperation(text: string, property: GroupProperty): Operation | null {
  if (!property.editable) return null
  const before = text.slice(property.lineStart, property.declarationStart)
  const after = text.slice(property.declarationEnd, property.lineEnd)
  if (before.trim() === '' && after.trim() === '') {
    const endOffset = text[property.lineEnd] === '\n' ? property.lineEnd + 1 : property.lineEnd
    return { start: property.lineStart, end: endOffset, text: '' }
  }
  return { start: property.declarationStart, end: property.declarationEnd, text: '' }
}

/** 只改有变化的那几处，注释和其他设置一个字不动。改了名连引用一起改。 */
export function saveGroup(text: string, form: GroupForm, old?: Group): string {
  const existing = old ?? parseGroups(text).find((group) => group.name === form.name)
  if (!existing) {
    const lines = [`${form.name} {`, ...(form.policy ? [`  policy: ${form.policy}`] : []), ...form.filters.map((filter) => `  filter: ${formatFilter(filter)}`), '}']
    return appendToSection(text, 'group', lines)
  }
  const operations: Operation[] = []
  if (form.name && form.name !== existing.name) {
    operations.push({ start: existing.section.nameStart, end: existing.section.nameStart + existing.name.length, text: form.name })
  }
  if (existing.policy && existing.policy.editable) {
    if (canonicalPolicy(existing.policy.value) !== canonicalPolicy(form.policy)) {
      operations.push({ start: existing.policy.valueStart, end: existing.policy.valueEnd, text: form.policy })
    }
  } else if (!existing.policy && form.policy) {
    const indent = bodyIndent(text, existing)
    operations.push({ start: existing.section.bodyStart, end: existing.section.bodyStart, text: `${newlineOf(text)}${indent}policy: ${form.policy}` })
  }
  const additions: string[] = []
  for (let index = 0; index < Math.min(existing.filters.length, form.filters.length); index += 1) {
    const property = existing.filters[index]
    const next = form.filters[index]
    const current = property.editable && !/[\r\n]/.test(property.value) ? parseFilterValue(property.value)?.filter ?? null : null
    if (current && sameFilter(current, next)) continue
    if (!property.editable) continue
    operations.push({ start: property.valueStart, end: property.valueEnd, text: formatFilter(next) })
  }
  if (form.filters.length < existing.filters.length) {
    for (const property of existing.filters.slice(form.filters.length)) {
      const op = removeOperation(text, property)
      if (op) operations.push(op)
    }
  } else if (form.filters.length > existing.filters.length) {
    for (const filter of form.filters.slice(existing.filters.length)) additions.push(formatFilter(filter))
  }
  let result = text
  for (const op of operations.sort((left, right) => right.start - left.start || right.end - left.end)) result = splice(result, op.start, op.end, op.text)
  for (const declaration of additions) {
    const target = parseGroups(result).find((group) => group.name === (form.name || existing.name)) ?? existing
    result = insertBodyLine(result, target, `filter: ${declaration}`)
  }
  return existing.name !== form.name && form.name ? renameReferences(result, 'group', existing.name, form.name) : result
}

function describeCondition(condition: Condition): string {
  const kind = kindOf(condition.name)
  return `${kind.label}${condition.not ? '不是' : ' '}${condition.values.join('、')}`
}

export function describeGroup(group: Group): string {
  if (group.filters.length === 0) return '全部节点'
  return group.filters.map((property) => {
    const parsed = property.editable ? parseFilterValue(property.value)?.filter : null
    if (!parsed) return property.value.trim()
    const text = parsed.conditions.map(describeCondition).join('，')
    return parsed.latency === '' ? text : `${text}，修正延迟 ${parsed.latency}ms`
  }).join('；或者 ')
}

/** 不改就要原样留着的写法，也在选项里。 */
export function policyOptions(current: string): Target[] {
  const value = canonicalPolicy(current)
  const options: Target[] = [
    { value: 'min_moving_avg', label: '自动，看近期平均延迟' },
    { value: 'min_avg10', label: '自动，看最近 10 次平均' },
    { value: 'min', label: '自动，看最近一次' },
    { value: 'select', label: '手动选择', hint: '点哪个节点就用哪个，重载后回到第一个。' },
    { value: 'random', label: '随机', hint: '每条连接随机用一个节点。' },
    { value: 'fixed(0)', label: '固定节点', hint: '只用排在最前面的那个，连不上也不换。成员里只留一个节点最清楚。' },
  ]
  if (options.some((option) => option.value === value)) return options
  if (/^select\([1-9]\d*\)$/.test(value)) {
    const n = Number(/\((\d+)\)/.exec(value)![1])
    return [...options, { value, label: `手动选择，从第 ${n + 1} 个开始`, hint: `节点不到 ${n + 1} 个时，dae 会启动不了。` }]
  }
  if (/^fixed\((?:0|[1-9]\d*)\)$/.test(value)) {
    const n = Number(/\((\d+)\)/.exec(value)![1])
    return [...options, { value, label: `固定用第 ${n + 1} 个节点` }]
  }
  return value ? [...options, { value, label: value }] : options
}

function compileRegex(pattern: string): RegExp | null {
  let source = pattern
  let flags = ''
  if (source.includes('(?i)')) { source = source.replace(/\(\?i\)/g, ''); flags = 'i' }
  try { return new RegExp(source, flags) } catch { return null }
}

/** 算不出来（正则浏览器不认识）就是 null。 */
export function groupMembers<T extends NodeItem>(filters: readonly GroupFilter[], nodes: readonly T[]): T[] | null {
  if (filters.length === 0) return [...nodes]
  const compiled = new Map<string, RegExp>()
  for (const filter of filters) {
    for (const condition of filter.conditions) {
      if (condition.name !== 'name_regex') continue
      for (const value of condition.values) {
        if (compiled.has(value)) continue
        const regex = compileRegex(value)
        if (!regex) return null
        compiled.set(value, regex)
      }
    }
  }
  const matches = (condition: Condition, node: T): boolean => {
    let hit = false
    for (const value of condition.values) {
      if (condition.name === 'subtag') hit ||= node.subscription === value
      else if (condition.name === 'name') hit ||= value !== '' && node.name === value
      else if (condition.name === 'name_keyword') hit ||= node.name.toLowerCase().includes(value.toLowerCase())
      else if (condition.name === 'name_regex') hit ||= compiled.get(value)!.test(node.name)
    }
    return condition.not ? !hit : hit
  }
  return nodes.filter((node) => filters.some((filter) => filter.conditions.every((condition) => matches(condition, node))))
}

/** 新导入的节点加进分组：有「节点是…」的那一行就加在后面，没有就多一行。 */
export function addToGroup(text: string, group: string, nodes: readonly string[]): string {
  const found = parseGroups(text).find((item) => item.name === group)
  const names = [...new Set(nodes)].filter((name) => name !== '')
  if (!found || names.length === 0) return text
  for (const property of found.filters) {
    const calls = parseFilterValue(property.value, property.valueStart)?.calls ?? scanCalls(property.value, property.valueStart)
    if (!calls) continue
    for (const call of calls) {
      if (call.fn !== 'name' || call.not || !call.args.every((arg) => arg.key === '')) continue
      const present = new Set(call.args.map((arg) => arg.value))
      const missing = names.filter((name) => !present.has(name))
      if (missing.length === 0) return text
      const addition = missing.map((name) => quoteValue(name, true)).join(', ')
      return splice(text, call.close, call.close, `${call.args.length ? ', ' : ''}${addition}`)
    }
  }
  return insertBodyLine(text, found, `filter: name(${names.map((name) => quoteValue(name, true)).join(', ')})`)
}
