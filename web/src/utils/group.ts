import { appendToSection, lineEnding, maskComments, parseGroups, setGroupFilter, setGroupPolicy, splice, unquote, type Group } from './daeconf'
import { renameReferences } from './references'
import { describeConditions, formatConditions, parseConditions, readArguments, type Condition, type ConditionKind, type Target } from './rules'

/** 节点条件的正则是 .NET 那一套，比分流规则的多。浏览器没有的写法看不出对错，也算不出成员，是 null；写错了会抛错。 */
function compile(pattern: string): RegExp | null {
  const [, ignoreCase, rest] = /^(\(\?i\))?(.*)$/s.exec(pattern)!
  return /\(\?(?:[>#'(]|[imnsx-]+[:)])|\\[aeGpPAzZ]/.test(rest) ? null : new RegExp(rest, ignoreCase && 'i')
}

function checkRegex(pattern: string): string {
  try {
    compile(pattern)
    return ''
  } catch {
    return '正则写法不对'
  }
}

export const GROUP_KINDS: readonly ConditionKind[] = [
  { name: 'subtag', label: '订阅', whole: true, pick: true },
  { name: 'name', label: '节点', whole: true, pick: true },
  { name: 'keyword', fn: 'name', label: '名称关键词', placeholder: '每行一个，区分大小写', whole: true, implied: 'keyword' },
  { name: 'regex', fn: 'name', label: '名称正则', placeholder: '每行一条，例如 ^(香港|日本)', whole: true, implied: 'regex', check: checkRegex },
]

/** 一行 filter，里面的条件要都符合。 */
export interface GroupFilter {
  conditions: Condition[]
  /** 毫秒，空的就是不修正。 */
  latency: string
  /** 原来是第几行，新加的没有。 */
  from?: number
}
/** 几行 filter 符合一行就算，一行都没有就是全部节点。 */
export interface GroupForm { name: string; policy: string; filters: GroupFilter[] }

const FILTER = /^(.*\))\s*(?:\[(.*)\])?$/
/** Go 的时长写法。 */
const DURATION = /^[-+]?(?:0|(?:(?:\d+\.?\d*|\.\d+)(?:ns|us|µs|μs|ms|s|m|h))+)$/

function parseFilter(text: string): GroupFilter | null {
  const [, match = '', note] = FILTER.exec(text) ?? []
  const conditions = parseConditions(match, GROUP_KINDS)
  const [, amount, unit] = /^\s*add_latency\s*:\s*(-?\d+(?:\.\d+)?)(ms|s)\s*$/.exec(note ?? '') ?? []
  if (!conditions || (note !== undefined && !amount)) return null
  return { conditions, latency: amount ? String(Number(amount) * (unit === 's' ? 1000 : 1)) : '' }
}

const formatFilter = ({ conditions, latency }: GroupFilter) => formatConditions(conditions, GROUP_KINDS) + (latency && ` [add_latency: ${latency}ms]`)

const POLICY = /^(?:(?:min|min_avg10|min_moving_avg|random)(?:\(.*\))?|select(?:\(\d+\))?|fixed\(-?\d+\))$/

function checkFilter(text: string): string {
  const [, match = '', note = ''] = FILTER.exec(text) ?? []
  for (const { fn, key, value } of readArguments(match) ?? []) {
    const keys = { name: ['', 'keyword', 'regex'], subtag: ['', 'regex'] }[fn]
    if (!keys) return `没有「${fn}」这种条件，只能用 name 和 subtag`
    if (!keys.includes(key)) return `「${fn}」里不能用 ${key}:`
    const reason = key === 'regex' && checkRegex(value)
    if (reason) return `「${value}」${reason}`
  }
  for (const item of note.split(',')) {
    const [, key, value] = /^\s*(\w+)\s*:\s*(\S+)\s*$/.exec(item) ?? []
    if (key && key !== 'add_latency') return `方括号里只能写 add_latency，不能写 ${key}`
    if (key && !DURATION.test(unquote(value))) return 'add_latency 要带单位，例如 200ms'
  }
  return ''
}

/** 校验会放过、重载才失败的写法，在哪里、哪里不对；读不懂的放行，交给 dae。 */
export function findGroupProblems({ policy, filters }: Group): { at: number; reason: string }[] {
  const bad = policy?.editable && !POLICY.test(unquote(policy.value)) ? [{ at: policy.valueStart, reason: `不认识策略「${policy.value}」` }] : []
  return [...bad, ...filters.flatMap(({ value, valueStart, editable }) => {
    const reason = editable && checkFilter(value)
    return reason ? { at: valueStart, reason } : []
  })]
}

/** 表单不能完整表达就是 null。 */
export function readGroup({ name, policy, filters }: Group): GroupForm | null {
  const forms = filters.map(({ value, editable }, from) => {
    const form = editable ? parseFilter(value) : null
    return form && { ...form, from }
  })
  if (!policy?.editable || !forms.every((form) => form !== null)) return null
  return { name, policy: unquote(policy.value).replace('select(0)', 'select'), filters: forms }
}

const startOf = (text: string, { nameStart }: Group['section']) => {
  const line = text.lastIndexOf('\n', nameStart) + 1
  return text.slice(line, nameStart).trim() ? nameStart : line
}

/** 一个分组的整段原文，连同行首的缩进；换行一律是 \n，存的时候再换回去。 */
export const groupSource = (text: string, { section }: Group) => text.slice(startOf(text, section), section.bodyEnd + 1).replaceAll('\r\n', '\n')

const OPEN = 'group {\n'
const CLOSE = '\n}'

/** 原文正好是一个分组才返回它，前后只能再有注释。 */
export function singleGroup(source: string): Group | null {
  const text = OPEN + source + CLOSE
  const [group] = parseGroups(text)
  if (!group) return null
  const masked = maskComments(text)
  const around = masked.slice(OPEN.length, group.section.nameStart) + masked.slice(group.section.bodyEnd + 1, -CLOSE.length)
  return around.trim() ? null : group
}

/** 把表单写回原文，只改有变化的那几处，注释和其他设置一个字不动。原文是空的就是新分组。 */
export function writeGroup(source: string, form: GroupForm): string {
  const before = source && readGroup(singleGroup(source)!)
  if (!before) return [`${form.name} {`, `  policy: ${form.policy}`, ...form.filters.map((filter) => `  filter: ${formatFilter(filter)}`), '}'].join('\n')

  let text = OPEN + source + CLOSE
  const group = () => parseGroups(text)[0]
  if (form.policy !== before.policy) text = setGroupPolicy(text, group(), form.policy)
  for (const filter of before.filters.toReversed()) {
    const kept = form.filters.find(({ from }) => from === filter.from)
    const line = kept ? formatFilter(kept) : ''
    if (line !== formatFilter(filter)) text = setGroupFilter(text, group(), filter.from!, line)
  }
  for (const filter of form.filters) {
    if (filter.from === undefined) text = setGroupFilter(text, group(), group().filters.length, formatFilter(filter))
  }
  const { nameStart } = group().section
  return splice(text, nameStart, nameStart + before.name.length, form.name).slice(OPEN.length, -CLOSE.length)
}

/** 换掉一个分组的原文，改了名就连用到它的规则一起改。不给原来的就是新加。 */
export function saveGroup(text: string, source: string, old?: Group): string {
  if (!old) return appendToSection(text, 'group', source.split('\n'))
  const next = splice(text, startOf(text, old.section), old.section.bodyEnd + 1, source.replaceAll('\n', lineEnding(text)))
  const { name } = singleGroup(source)!
  return name === old.name ? next : renameReferences(next, 'group', old.name, name)
}

/** 列表里的中文写法。 */
export function describeGroup({ filters }: Group): string {
  return filters.map(({ value, editable }) => {
    const filter = editable ? parseFilter(value) : null
    if (filter) return describeConditions(filter.conditions, GROUP_KINDS).map((condition) => `${condition.label} ${condition.value}`).join('，')
    return editable ? value : `${value} …`
  }).join('，或者 ') || '全部节点'
}

const POLICIES: readonly Target[] = [
  { value: 'min_moving_avg', label: '自动：移动平均延迟最低' },
  { value: 'min_avg10', label: '自动：最近 10 次平均延迟最低' },
  { value: 'min', label: '自动：最近一次延迟最低' },
  { value: 'select', label: '手动选择', hint: '使用手动切换到的节点，重载后恢复为第一个。' },
  { value: 'random', label: '随机', hint: '每条连接随机用一个节点。' },
  { value: 'fixed(0)', label: '固定节点', hint: '始终使用第一个节点，不可用时也不切换。建议成员只留一个节点。' },
]

/** 序号不给新选：订阅里的节点一变，select(n) 可能让 dae 启动不了，fixed(n) 会悄悄换成别的节点。已经写了的原样留在选项里。 */
export function policyOptions(current: string): readonly Target[] {
  if (POLICIES.some(({ value }) => value === current)) return POLICIES
  const [, kind, index] = /^(select|fixed)\((\d+)\)$/.exec(current) ?? []
  const nth = Number(index) + 1
  if (kind === 'select') return [...POLICIES, { value: current, label: `手动选择，从第 ${nth} 个开始`, hint: `节点不到 ${nth} 个时，dae 无法启动。` }]
  return [...POLICIES, { value: current, label: kind ? `固定用第 ${nth} 个节点` : current }]
}

export interface NodeItem { name: string; subscription: string }

/** 按条件算出成员；有正则算不出来就是 null。 */
export function groupMembers<T extends NodeItem>(filters: readonly GroupFilter[], nodes: readonly T[]): T[] | null {
  let unknown = false
  const tests = filters.map(({ conditions }) => conditions.map(({ name, not, values }) => {
    const patterns = name === 'regex' ? values.map((value) => checkRegex(value) ? null : compile(value)) : []
    unknown ||= patterns.includes(null)
    return (node: T) => not !== (
      name === 'subtag' ? values.includes(node.subscription)
        : name === 'name' ? values.includes(node.name)
          : name === 'keyword' ? values.some((value) => node.name.includes(value))
            : patterns.some((pattern) => pattern?.test(node.name)))
  }))
  if (unknown) return null
  return tests.length ? nodes.filter((node) => tests.some((all) => all.every((test) => test(node)))) : [...nodes]
}

/** 新导入的节点加进分组：有只点名节点的一行就加在后面，没有就多一行。没有条件的分组本来就包含它们。 */
export function addToGroup(text: string, group: Group, nodes: string[]): string {
  const form = readGroup(group)
  if (!form?.filters.length) return text
  const plain = form.filters.findIndex(({ conditions: [first, ...rest], latency }) => first.name === 'name' && !first.not && !rest.length && !latency)
  const names = plain < 0 ? [] : form.filters[plain].conditions[0].values
  const filter: GroupFilter = { ...form.filters[plain], conditions: [{ name: 'name', not: false, values: [...new Set([...names, ...nodes])] }], latency: '' }
  const filters = plain < 0 ? [...form.filters, filter] : form.filters.with(plain, filter)
  return saveGroup(text, writeGroup(groupSource(text, group), { ...form, filters }), group)
}
