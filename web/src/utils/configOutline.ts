import type { DaeOutline, OutlineElement } from '../types/api'
import { GLOBAL_FIELD_GROUPS, type GlobalField } from './global'

export interface ConfigField {
  section: string
  path: string
  name: string
  type: string
  defaultValue: string
  description: string
  required: boolean
  array: boolean
  search: string
}

const TYPE_LABELS: Record<string, string> = {
  string: '文字',
  text: '文字',
  int: '数字',
  int32: '数字',
  int64: '数字',
  uint: '数字',
  uint32: '数字',
  uint64: '数字',
  number: '数字',
  bool: '布尔',
  boolean: '布尔',
  duration: '时长',
  time: '时长',
  '[]string': '列表',
  'string[]': '列表',
  list: '列表',
  array: '列表',
  map: '映射',
  object: '对象',
  ip: 'IP',
  cidr: '网段',
  mac: 'MAC',
  regexp: '正则',
}

const globalFields = new Map<string, GlobalField>()
for (const group of GLOBAL_FIELD_GROUPS) {
  for (const field of group.fields) globalFields.set(field.key, field)
}

function translatedType(type: string): string {
  const value = type.trim()
  if (!value) return ''
  return TYPE_LABELS[value.toLowerCase()] ?? TYPE_LABELS[value] ?? value
}

function typeLabel(node: OutlineElement): string {
  const parts: string[] = []
  const type = translatedType(node.type || '')
  if (type) parts.push(type)
  if (node.required) parts.push('必填')
  if (node.isArray) parts.push('可重复')
  return parts.join(' · ') || '—'
}

function visit(node: OutlineElement, section: string, parent: string, rows: ConfigField[]): void {
  const key = node.mapping || node.name || ''
  const path = parent ? (key ? `${parent}.${key}` : parent) : key
  if (key || node.desc || node.type) {
    const translated = section === 'global' ? globalFields.get(key) : undefined
    const name = translated?.label || node.name || key
    const description = translated?.description || node.desc || ''
    const type = typeLabel(node)
    const defaultValue = node.defaultValue ?? ''
    const search = [path, node.name, node.mapping, node.desc, name, description, defaultValue, node.type, type]
      .filter(Boolean).join(' ').toLowerCase()
    rows.push({ section, path, name, type, defaultValue, description, required: Boolean(node.required), array: Boolean(node.isArray), search })
  }
  for (const child of node.structure ?? []) visit(child, section, path, rows)
}

/** 把 outline 拍平成非根节点的字段表；路径相对所属段，段用顶层 mapping。 */
export function flattenOutline(outline: DaeOutline | null): ConfigField[] {
  if (!outline) return []
  const rows: ConfigField[] = []
  for (const section of outline.structure ?? []) {
    const sectionKey = section.mapping || section.name || ''
    for (const child of section.structure ?? []) visit(child, sectionKey, '', rows)
  }
  return rows
}

export function outlineSections(outline: DaeOutline | null): Array<{ value: string; label: string }> {
  return (outline?.structure ?? []).map((section) => {
    const value = section.mapping || section.name || ''
    return { value, label: value }
  }).filter((item) => item.value)
}
