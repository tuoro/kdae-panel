<script setup lang="ts">
import { computed, ref } from 'vue'
import { Info, Plus, Server } from '@lucide/vue'
import EditSplit from '../components/config/EditSplit.vue'
import ImportNodes from '../components/nodes/ImportNodes.vue'
import ManualNodeEditor from '../components/nodes/ManualNodeEditor.vue'
import NodeRow from '../components/nodes/NodeRow.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { injectNodePage } from '../composables/useNodePage'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useOpenSource } from '../composables/useOpenSource'
import { lineAt, parseGroups, readSection, removeLine, type Entry } from '../utils/daeconf'
import { groupMembers, readGroup } from '../utils/group'
import { latencyText } from '../utils/nodeGroups'
import { isNodeLink, nameNodes, parseNodeLink, saveNode } from '../utils/nodelink'
import { findReferences } from '../utils/references'

const draft = injectConfigDraft()
const page = injectNodePage()
const { live, nodes, saved } = page
const phone = useMobileViewport(640)
const editing = useEditing()
const openSource = useOpenSource()
const { key, opened, editor, edit } = editing
const { loading, content } = draft
const importing = ref(false)

const section = computed(() => readSection(content.value, 'node'))
const savedKeys = computed(() => new Set(readSection(saved.value, 'node').entries.map((entry) => `${entry.tag ?? ''}\u0000${entry.value}`)))
const editingIndex = computed(() => key.value.startsWith('node:') ? Number(key.value.slice(5)) : -1)
const readable = computed(() => live.loaded.value && !live.failure.value && !live.notice.value)
const entries = computed(() => section.value.entries)
const names = computed(() => entries.value.map((entry) => nodeName(entry)))

function linkName(link: string): string {
  return parseNodeLink(link)?.name?.trim() ?? ''
}
function nodeName(entry: Entry): string {
  return entry.tag?.trim() || linkName(entry.value)
}
function nameless(entry: Entry): boolean {
  return !entry.tag?.trim() && !linkName(entry.value)
}
function latencyOf(entry: Entry, name: string): { text: string; error: boolean } {
  if (!isNodeLink(entry.value)) return { text: 'dae 不认这个链接', error: true }
  if (!readable.value) return { text: '', error: false }
  if (!savedKeys.value.has(`${entry.tag ?? ''}\u0000${entry.value}`)) return { text: '保存后检测', error: false }
  const liveNode = live.nodes.value.find((node) => !node.subscription && node.name === name)
  if (!liveNode) return { text: '还没载入', error: false }
  if (liveNode.tcp?.state === 'unavailable') return { text: '不可用', error: true }
  return { text: latencyText(liveNode.tcp), error: false }
}

/** 每个分组只算一次成员；读不懂的分组让「没有用到」变成不知道。 */
const uses = computed(() => {
  const counts = new Map<string, number>()
  let unknown = false
  for (const group of parseGroups(content.value)) {
    const form = readGroup(group)
    if (!form) { unknown = true; continue }
    const members = groupMembers(form.filters, nodes.value)
    if (members === null) { unknown = true; continue }
    for (const name of new Set(members.map((node) => node.name))) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return { counts, unknown }
})
function usage(name: string): string {
  if (!name) return ''
  const count = uses.value.counts.get(name) ?? 0
  return count > 0 ? `用在 ${count} 个分组` : uses.value.unknown ? '' : '没有用到'
}

interface Row { entry: Entry; index: number; key: string; name: string; protocol: string; address: string; latency: string; bad: boolean; used: string }
const rows = computed<Row[]>(() => entries.value.map((entry, index) => {
  const name = nodeName(entry)
  const chain = entry.value.includes('->')
  const info = parseNodeLink(entry.value)
  const latency = latencyOf(entry, name)
  return {
    entry, index, key: `node:${index}`, name, used: usage(name),
    protocol: chain ? '链式' : info?.protocol ?? '',
    address: chain ? '' : info?.host ? `${info.host}${info.port ? `:${info.port}` : ''}` : '',
    latency: latency.text, bad: latency.error,
  }
}))
const namelessCount = computed(() => entries.value.filter(nameless).length)
const editingRow = computed(() => rows.value.find((row) => row.key === key.value) ?? null)
const editorTitle = computed(() => editingRow.value ? `节点 ${editingRow.value.name || '未命名'}` : '节点')
const others = computed(() => rows.value.filter((row) => row.index !== editingIndex.value).map((row) => row.name).filter(Boolean))
const editorUses = computed(() => editingRow.value?.name ? findReferences(content.value, 'node', editingRow.value.name).length : 0)

function openRow(row: Row): void {
  if (!row.entry.editable) { openSource(lineAt(content.value, row.entry.lineStart)); return }
  void edit(row.key)
}
function closeEditor(): void { void edit('') }
function saveOne(name: string, link: string): void {
  try {
    content.value = saveNode(content.value, name, link, editingRow.value?.entry)
    key.value = ''
  } catch { /* 编辑器已经拦住写不进的格式；出错不关编辑栏 */ }
}
function removeOne(): void {
  const row = editingRow.value
  if (!row || editorUses.value > 0) return
  content.value = removeLine(content.value, row.entry.lineStart, row.entry.lineEnd)
  key.value = ''
}
function fillNames(): void { content.value = nameNodes(content.value) }
function importDone(next: string): void { content.value = next; importing.value = false }
</script>

<template>
  <Teleport defer to="#nodes-actions">
    <button class="ui-btn ui-btn--secondary nd-action" :class="{ 'nd-action--icon': phone }" type="button" aria-label="导入节点" @click="importing = true">
      <Plus :size="16" aria-hidden="true" /><span v-if="!phone">导入节点</span>
    </button>
  </Teleport>
  <p v-if="namelessCount" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>有 {{ namelessCount }} 个节点没有名称，分组里选不到它。</span>
    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="fillNames">补上名称</button>
  </p>
  <UiCard v-if="loading" flush class="cf-card"><UiSkeleton :lines="4" label="正在读取配置" /></UiCard>
  <EditSplit v-else :open="Boolean(key)" :label="editorTitle" @close="closeEditor">
    <template v-if="rows.length">
      <NodeRow
        v-for="row in rows" :key="row.key" :name="row.name" :changed="!savedKeys.has(`${row.entry.tag ?? ''}\u0000${row.entry.value}`)" :active="row.key === key"
        @open="openRow(row)"
      >
        <span v-if="row.protocol" class="ui-tag">{{ row.protocol }}</span>
        <span v-if="row.address" class="mono">{{ row.address }}</span>
        <template #meta><span :class="{ bad: row.bad }">{{ row.latency }}</span></template>
        <template #sub>{{ row.used }}</template>
      </NodeRow>
      <p v-if="section.unparsed.length" class="cf-none">
        还有 {{ section.unparsed.length }} 行在这里改不了
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openSource(lineAt(content, section.unparsed[0]))">去原文改</button>
      </p>
    </template>
    <UiCard v-else class="nd-empty-card">
      <UiEmpty :icon="Server" title="还没有手动节点" desc="把分享链接粘贴进来，一行一个。" />
    </UiCard>
    <template #editor>
      <ManualNodeEditor
        v-if="editingRow" :key="`${opened} ${editingRow.entry.tag ?? ''} ${editingRow.entry.value}`" ref="editor"
        :title="editorTitle" :entry="editingRow.entry" :others="others" :uses="editorUses"
        @done="saveOne" @close="closeEditor" @remove="removeOne"
      />
    </template>
  </EditSplit>
  <ImportNodes :open="importing" :content="content" @close="importing = false" @done="importDone" />
</template>
