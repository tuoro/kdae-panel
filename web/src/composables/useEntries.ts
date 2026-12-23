import { computed } from 'vue'
import { entryKey, lineAt, readSection, removeLine, type Entry } from '../utils/daeconf'
import { nodeName } from '../utils/nodelink'
import { ENTRY_PATHS, findReferences, saveEntry, type EntryKind } from '../utils/references'
import { injectConfigDraft } from './useConfigDraft'
import type { Editing } from './useEditing'
import { useOpenSource } from './useOpenSource'

/** 一行一个的东西：订阅、手动节点、DNS 上游。列表、正在改的那个和对它的操作。 */
export function useEntries(kind: EntryKind, { key, edit }: Editing) {
  const { content, document } = injectConfigDraft()
  const openSource = useOpenSource()
  const path = ENTRY_PATHS[kind]
  const nameOf = (entry: Entry) => kind === 'node' ? nodeName(entry) : entry.tag ?? ''

  const section = computed(() => readSection(content.value, path))
  const saved = computed(() => new Set(readSection(document.value?.content ?? '', path).entries.map(entryKey)))
  const rows = computed(() => section.value.entries.map((entry, index) => ({ entry, key: `${path} ${index}`, name: nameOf(entry), changed: !saved.value.has(entryKey(entry)) })))

  /** 新加的没有 entry。 */
  const current = computed(() => key.value === `${path} new` ? { entry: undefined, name: '' } : rows.value.find((row) => row.key === key.value))
  const others = computed(() => rows.value.filter((row) => row.key !== key.value).map(({ name }) => name))
  const usesOf = (name: string) => name ? findReferences(content.value, kind, name).length : 0

  const open = ({ key: next, entry }: { key: string; entry: Entry }) => entry.editable ? edit(next) : openSource(lineAt(content.value, entry.lineStart))

  function save(name: string, value: string): void {
    content.value = saveEntry(content.value, kind, name, value, current.value?.entry, current.value?.name)
    key.value = ''
  }

  function remove(): void {
    const { lineStart, lineEnd } = current.value!.entry!
    content.value = removeLine(content.value, lineStart, lineEnd)
    key.value = ''
  }

  return {
    rows, current, others, usesOf, open, save, remove, saved,
    unparsed: computed(() => section.value.unparsed.map((at) => lineAt(content.value, at))),
    add: () => edit(`${path} new`),
  }
}
