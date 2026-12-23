import type { DaeOutline, OutlineElement } from '../types/api'
import { GLOBAL_FIELD_GROUPS } from './global'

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

const globalFields = new Map(GLOBAL_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.key as string, field])))

function typeLabel(node: OutlineElement): string {
  const type = node.type || ''
  return [TYPE_LABELS[type] ?? type, node.required && '必填', node.isArray && '可重复'].filter(Boolean).join(' · ') || '—'
}

/** `_` 是由用户自己写的内容（组名、规则），不是能照抄的键，用尖括号标出来。 */
function keyOf(node: OutlineElement): string {
  const name = node.name || ''
  return node.mapping === '_' ? `<${name.replace(/(?<=[a-z])(?=[A-Z])/g, '_').toLowerCase()}>` : node.mapping || name
}

function visit(node: OutlineElement, section: string, path: string, rows: ConfigField[]): void {
  const known = section === 'global' ? globalFields.get(path) : undefined
  const type = typeLabel(node)
  const defaultValue = node.defaultValue ?? ''
  const description = known?.description || node.desc || ''
  const search = [path, node.name, node.desc, known?.label, description, defaultValue, node.type, type].join(' ').toLowerCase()
  rows.push({ section, path, type, defaultValue, description, search })
  for (const child of node.structure ?? []) visit(child, section, `${path}.${keyOf(child)}`, rows)
}

/** 把 outline 拍平成字段表；有下级的段不单独出行，没有下级的段（node、subscription）自己占一行。 */
export function flattenOutline(outline: DaeOutline | null): ConfigField[] {
  const rows: ConfigField[] = []
  for (const section of outline?.structure ?? []) {
    const name = keyOf(section)
    if (!section.structure?.length) visit(section, name, name, rows)
    for (const child of section.structure ?? []) visit(child, name, keyOf(child), rows)
  }
  return rows
}

export function outlineSections(rows: ConfigField[]): Array<{ value: string; label: string }> {
  return [...new Set(rows.map((row) => row.section))].map((value) => ({ value, label: value }))
}
