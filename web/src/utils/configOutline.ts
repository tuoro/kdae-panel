import type { DaeOutline, OutlineElement } from '../types/api'
import { GLOBAL_FIELD_GROUPS, type GlobalField } from './global'

export interface ConfigField {
  section: string
  path: string
  type: string
  defaultValue: string
  description: string
  search: string
}

const TYPE_LABELS: Record<string, string> = {
  bool: '布尔',
  string: '文字',
  int: '数字',
  uint16: '数字',
  uint32: '数字',
  'time.Duration': '时长',
  'config.KeyableString': '键值映射',
  'config.FunctionOrString': '函数或文字',
  'config.FunctionListOrString': '函数列表或文字',
  'config_parser.RoutingRule': '路由规则',
  '[]*config_parser.Function': '函数列表',
  '[]*config_parser.Param': '参数列表',
  'config.DnsRouting': 'DNS 路由配置',
  'config.DnsRequestRouting': 'DNS 请求路由',
  'config.DnsResponseRouting': 'DNS 应答路由',
}

const globalFields = new Map<string, GlobalField>()
for (const group of GLOBAL_FIELD_GROUPS) {
  for (const field of group.fields) globalFields.set(field.key, field)
}

function translatedType(type: string): string {
  const value = type.trim()
  if (!value) return ''
  return TYPE_LABELS[value] ?? value
}

function typeLabel(node: OutlineElement): string {
  const parts: string[] = []
  const type = translatedType(node.type || '')
  if (type) parts.push(type)
  if (node.required) parts.push('必填')
  if (node.isArray) parts.push('可重复')
  return parts.join(' · ') || '—'
}

function keyOf(node: OutlineElement): string {
  // `_` 表示任意写法的条目；用 dae 给出的字段名显示，不把下划线露给用户。
  if (node.mapping === '_') return (node.name || '任意条目').replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
  return node.mapping || node.name || ''
}

function visit(node: OutlineElement, section: string, parent: string, rows: ConfigField[]): void {
  const key = keyOf(node)
  const path = parent ? (key ? `${parent}.${key}` : parent) : key
  if (key || node.desc || node.type) {
    const translated = section === 'global' && node.mapping !== '_' ? globalFields.get(key) : undefined
    const label = translated?.label || node.name || key
    const description = translated?.description || node.desc || ''
    const type = typeLabel(node)
    const defaultValue = node.defaultValue ?? ''
    const search = [path, node.name, node.desc, label, description, defaultValue, node.type, type]
      .filter(Boolean).join(' ').toLowerCase()
    rows.push({ section, path, type, defaultValue, description, search })
  }
  for (const child of node.structure ?? []) visit(child, section, path, rows)
}

/** 把 outline 拍平成字段表；根段不出行，没有下级的段（node/subscription）自己占一行。 */
export function flattenOutline(outline: DaeOutline | null): ConfigField[] {
  if (!outline) return []
  const rows: ConfigField[] = []
  for (const section of outline.structure ?? []) {
    const sectionKey = section.mapping || section.name || ''
    if (!section.structure?.length) {
      const type = typeLabel(section)
      const defaultValue = section.defaultValue ?? ''
      const description = section.desc || ''
      const search = [sectionKey, section.name, description, defaultValue, section.type, type]
        .filter(Boolean).join(' ').toLowerCase()
      rows.push({ section: sectionKey, path: sectionKey, type, defaultValue, description, search })
      continue
    }
    for (const child of section.structure) visit(child, sectionKey, '', rows)
  }
  return rows
}

export function outlineSections(rows: ConfigField[]): Array<{ value: string; label: string }> {
  return [...new Set(rows.map((row) => row.section))]
    .filter(Boolean)
    .map((value) => ({ value, label: value }))
}
