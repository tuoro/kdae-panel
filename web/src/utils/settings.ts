import type { DaeOutline } from '../types/api'
import { addEntry, lineAt, quote, readSection, removeLine, replaceLine } from './daeconf'

/** 返回哪里不对，空字符串是通过。`dae validate` 会放过很多写错的值，所以写进草稿前先查一遍。 */
export type Check = (value: string) => string

export interface SettingField {
  key: string
  label: string
  description: string
  /** short 是短框，number 是带数字键盘的短框。 */
  kind: 'switch' | 'select' | 'interface' | 'text' | 'short' | 'number'
  /** 读不到当前 dae 的默认值时才用；没有默认值的写 placeholder。 */
  defaultValue?: string
  placeholder?: string
  options?: { value: string; label?: string; description?: string }[]
  /** 写在框里末尾的单位。 */
  unit?: string
  check?: Check
  deprecated?: boolean
}

export const integer = (min: number, max: number): Check => (value) =>
  /^(?:0x[\da-f]+|\d+)$/i.test(value) && Number(value) >= min && Number(value) <= max ? '' : `要填 ${min} 到 ${max} 的整数`

export function isURL(value: string): boolean {
  try { return Boolean(new URL(value)) } catch { return false }
}

export function isIP(value: string): boolean {
  return /^\d+(?:\.\d+){3}$/.test(value)
    ? value.split('.').every((part) => Number(part) < 256)
    : /^[\da-f:.]*:[\da-f:.]*$/i.test(value) && isURL(`http://[${value}]`)
}

/** 取出 `主机:端口` 的主机，IPv6 要带方括号；写错返回空字符串。 */
export function hostOf(value: string): string {
  const [, ipv6, name, port] = /^(?:\[([\da-f:.]+)\]|([^\s:,'"[\]]+)):(\d+)$/i.exec(value) ?? []
  return Number(port) > 0 && Number(port) <= 65535 ? ipv6 ?? name : ''
}

export const toggle = (key: string, label: string, description: string, on = false): SettingField =>
  ({ key, label, description, kind: 'switch', defaultValue: String(on) })

/** 不加引号也能写进配置的值；带冒号、逗号、空格的要加引号。 */
export const BARE_VALUE = /^[\w/\\^*.+=@$!%-]+$/

/** 当前 dae 认识哪些设置、默认值是多少；读不出来返回 null，不把所有设置都当成不认识。 */
export function readDefaults(outline: DaeOutline, section: string): Map<string, string | undefined> | null {
  const fields = outline.structure.find((node) => node.mapping === section)?.structure
  return fields?.length ? new Map(fields.map((field) => [field.mapping ?? '', field.defaultValue])) : null
}

export interface SettingItem {
  /** 重复声明、跨行写法、认不出的开关值是 null，只能去原文改。 */
  value: string | null
  line: number
}

export interface Settings {
  items: Map<string, SettingItem>
  /** 设置页改不了的内容：面板不认识的键和读不懂的行。 */
  others: { name: string; line: number }[]
}

/** dae 认的开关写法不止 true、false；认不出返回 null。 */
function readToggle(value: string): string | null {
  if (/^(?:true|t|1|y|yes|on)$/i.test(value)) return 'true'
  return /^(?:false|f|0|n|no|off)$/i.test(value) ? 'false' : null
}

export function readSettings(text: string, section: string, fields: ReadonlyMap<string, SettingField>): Settings {
  const { entries, unparsed } = readSection(text, section)
  const items = new Map<string, SettingItem>()
  const others = unparsed.map((offset) => lineAt(text, offset)).map((line) => ({ name: `第 ${line} 行`, line }))
  for (const { tag, value, editable, lineStart } of entries) {
    const field = fields.get(tag ?? '')
    const known = field && items.get(field.key)
    if (known) known.value = null
    else if (!field) others.push({ name: tag ?? value, line: lineAt(text, lineStart) })
    else items.set(field.key, { value: !editable ? null : field.kind === 'switch' ? readToggle(value) : value, line: lineAt(text, lineStart) })
  }
  return { items, others: others.sort((left, right) => left.line - right.line) }
}

/** 改、加或去掉（null）一项，其余原文不动。重复或跨行的写法没法按行改，直接报错。 */
export function setSetting(text: string, section: string, key: string, value: string | null): string {
  const { entries } = readSection(text, section)
  const [entry, ...repeats] = entries.filter((item) => item.tag === key)
  if (repeats.length || entry?.editable === false) throw new Error(`${key} 重复或跨行了，请到配置文件里改`)
  if (value === null) return entry ? removeLine(text, entry.lineStart, entry.lineEnd) : text
  const line = `${key}: ${BARE_VALUE.test(value) ? value : quote(value)}`
  return entry ? replaceLine(text, entry.lineStart, entry.lineEnd, line) : addEntry(text, section, line)
}
