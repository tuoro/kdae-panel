import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getJSON } from '../api/client'
import type { DaeOutline } from '../types/api'
import { readDefaults, readSettings, setSetting, type SettingField } from '../utils/settings'
import { injectConfigDraft } from './useConfigDraft'

/** 一段普通设置的草稿、默认值和改动，全局设置和 DNS 共用。 */
export function useSettings(section: string, fields: ReadonlyMap<string, SettingField>) {
  const router = useRouter()
  const { content, document } = injectConfigDraft()
  const defaults = ref<ReturnType<typeof readDefaults>>(null)
  const draft = computed(() => readSettings(content.value, section, fields))
  const saved = computed(() => readSettings(document.value?.content ?? '', section, fields))

  const defaultOf = (field: SettingField) => defaults.value?.get(field.key) ?? field.defaultValue
  const changed = ({ key }: SettingField) => draft.value.items.get(key)?.value !== saved.value.items.get(key)?.value
  /** 读不到当前 dae 认识哪些设置时，都当作认识。 */
  const supported = (key: string) => defaults.value?.has(key) ?? true

  function problemOf(field: SettingField): string {
    if (!supported(field.key)) return '当前的 dae 不认识这一项，会拒绝整份配置。'
    return field.deprecated ? field.description : ''
  }

  /** 改回默认值而磁盘上本来就没写这一项，就去掉它，不留多余的一行。 */
  function update(field: SettingField, value: string | null): void {
    const redundant = value === defaultOf(field) && !saved.value.items.has(field.key)
    content.value = setSetting(content.value, section, field.key, redundant ? null : value)
  }

  const openSource = (line: number) => router.push({ path: '/config', hash: `#L${line}` })
  /** 用不上的设置，配置里没写就不显示。 */
  const visible = (field: SettingField) => draft.value.items.has(field.key) || !problemOf(field)
  /** 给 SettingRow 的属性。 */
  const row = (field: SettingField) => ({
    field, item: draft.value.items.get(field.key), fallback: defaultOf(field), changed: changed(field), problem: problemOf(field),
    onUpdate: (value: string | null) => update(field, value), onSource: openSource,
  })

  // 读不到也能用，默认值改用代码里的
  onMounted(() => { getJSON<DaeOutline>('/api/v1/dae/outline').then((outline) => { defaults.value = readDefaults(outline, section) }, () => {}) })

  return { draft, defaultOf, changed, supported, visible, row, openSource }
}
