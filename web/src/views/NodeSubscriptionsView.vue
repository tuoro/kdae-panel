<script setup lang="ts">
import { computed, ref } from 'vue'
import { Info, Plus, RefreshCw } from '@lucide/vue'
import { postJSON } from '../api/client'
import EditSplit from '../components/config/EditSplit.vue'
import AutoUpdate from '../components/nodes/AutoUpdate.vue'
import NodeRow from '../components/nodes/NodeRow.vue'
import SubscriptionEditor from '../components/nodes/SubscriptionEditor.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { injectNodePage } from '../composables/useNodePage'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useOpenSource } from '../composables/useOpenSource'
import { lineAt, readSection, removeLine } from '../utils/daeconf'
import { formatRecentTime } from '../utils/format'
import { AGENTS, readSubscription, saveSubscription, sourceText, subscriptionState, type SubscriptionForm } from '../utils/subscription'
import type { Entry } from '../utils/daeconf'

const draft = injectConfigDraft()
const page = injectNodePage()
const { live, saved, cache } = page
const phone = useMobileViewport(640)
const editing = useEditing()
const openSource = useOpenSource()
const { key, opened, editor, edit } = editing
const { loading, content, document, userDirty, managedError } = draft
const managed = computed(() => draft.managedSubscriptions.value ?? [])
const section = computed(() => readSection(content.value, 'subscription'))
const savedSection = computed(() => readSection(saved.value, 'subscription'))
const savedKeys = computed(() => new Set(savedSection.value.entries.map((entry) => `${entry.tag ?? ''}\u0000${entry.value}`)))
const readable = computed(() => live.loaded.value && !live.failure.value && !live.notice.value)
const others = computed(() => section.value.entries.flatMap((entry, index) => index === editingIndex.value ? [] : entry.tag ? [entry.tag] : []))
const editingIndex = computed(() => key.value.startsWith('sub:') ? Number(key.value.slice(4)) : -1)

interface Row {
  entry: Entry; index: number; key: string; name: string; changed: boolean; locked: boolean
  source: string; agent: string; nodes: string; updated: string; problem: string; reason: string
}
const rows = computed<Row[]>(() => section.value.entries.map((entry, index) => {
  const form = readSubscription(entry, managed.value)
  const item = managed.value.find((candidate) => candidate.localUrl === entry.value)
  const state = subscriptionState({
    entry, saved: savedKeys.value.has(`${entry.tag ?? ''}\u0000${entry.value}`),
    live: readable.value ? live.subscriptions.value : null, managed: managed.value, cache: cache.value,
  })
  const agent = form.agent ? AGENTS.find((candidate) => candidate.value === form.agent)?.label ?? '自定义 UA' : ''
  return {
    entry, index, key: `sub:${index}`, name: entry.tag ?? '', changed: !savedKeys.value.has(`${entry.tag ?? ''}\u0000${entry.value}`),
    locked: Boolean(managedError.value && (item || entry.value.startsWith('file://managed.d/'))),
    source: sourceText(item?.url ?? form.url), agent,
    nodes: state.nodes, updated: state.updated ? formatRecentTime(state.updated) : '', problem: state.problem, reason: state.reason,
  }
}))
const editingRow = computed(() => rows.value.find((row) => row.key === key.value) ?? null)
const editorTitle = computed(() => editingRow.value ? `订阅 ${editingRow.value.name || '未命名'}` : '添加订阅')
const updateDisabled = computed(() => updating.value || savedSection.value.entries.length === 0)
const updating = ref(false)
const updateNotice = ref('')
const updateError = ref(false)

function startAdd(): void { void edit('new') }
function openRow(row: Row): void {
  if (row.locked) return
  if (!row.entry.editable) { openSource(lineAt(content.value, row.entry.lineStart)); return }
  void edit(row.key)
}
function closeEditor(): void { void edit('') }

function saveOne(form: SubscriptionForm, localUrl?: string, item?: Parameters<typeof draft.addManaged>[0]): void {
  try {
    if (item) draft.addManaged(item)
    content.value = saveSubscription(content.value, form, localUrl, editingRow.value?.entry)
    key.value = ''
  } catch (caught) {
    // 写不进配置的问题应在编辑器里先拦住；这里兜底不把编辑栏关掉。
    updateNotice.value = caught instanceof Error ? caught.message : '保存订阅失败'
    updateError.value = true
  }
}
function removeOne(): void {
  const row = editingRow.value
  if (!row) return
  content.value = removeLine(content.value, row.entry.lineStart, row.entry.lineEnd)
  key.value = ''
}
async function updateNow(): Promise<void> {
  if (updating.value || savedSection.value.entries.length === 0) return
  updateNotice.value = ''
  updateError.value = false
  if (userDirty.value) {
    updateNotice.value = '有修改还没保存。点「保存并重载」也会更新订阅。'
    return
  }
  updating.value = true
  try {
    await postJSON('/api/v1/service/actions/reload')
    await Promise.all([draft.loadManaged(), live.reload()])
  } catch (caught) {
    updateNotice.value = caught instanceof Error ? caught.message : '更新订阅失败'
    updateError.value = true
  } finally {
    updating.value = false
  }
}
</script>

<template>
  <Teleport defer to="#nodes-actions">
    <button class="ui-btn ui-btn--secondary nd-action" :class="{ 'nd-action--icon': phone }" type="button" aria-label="立即更新" :disabled="updateDisabled" :aria-busy="updating || undefined" @click="updateNow">
      <RefreshCw :size="16" aria-hidden="true" /><span v-if="!phone">{{ updating ? '更新中…' : '立即更新' }}</span>
    </button>
    <button class="ui-btn ui-btn--secondary nd-action" :class="{ 'nd-action--icon': phone }" type="button" aria-label="添加订阅" @click="startAdd">
      <Plus :size="16" aria-hidden="true" /><span v-if="!phone">添加订阅</span>
    </button>
  </Teleport>
  <div v-if="managedError" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>读不到面板代为下载的订阅：{{ managedError }}</span>
    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="draft.loadManaged()">重试</button>
  </div>
  <p v-if="updateNotice" class="ui-notice" :class="updateError ? 'ui-notice--err' : 'ui-notice--off'" role="status">{{ updateNotice }}</p>
  <UiCard v-if="loading" flush class="cf-card"><UiSkeleton :lines="4" label="正在读取配置" /></UiCard>
  <EditSplit v-else :open="Boolean(key)" :label="editorTitle" @close="closeEditor">
    <template v-if="rows.length">
      <NodeRow
        v-for="row in rows" :key="row.key" :name="row.name" :changed="row.changed" :active="row.key === key" :disabled="row.locked"
        @open="openRow(row)"
      >
        <span class="sub-source">{{ row.source }}</span>
        <span v-if="row.agent" class="ui-tag">{{ row.agent }}</span>
        <small v-if="row.problem" class="warn">{{ row.problem }}</small>
        <small v-if="row.reason">{{ row.reason }}</small>
        <template #meta>{{ row.nodes }}</template>
        <template #sub>{{ row.updated }}</template>
      </NodeRow>
      <p v-if="section.unparsed.length" class="cf-none">
        还有 {{ section.unparsed.length }} 行在这里改不了
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openSource(lineAt(content, section.unparsed[0]))">去原文改</button>
      </p>
    </template>
    <UiCard v-else class="nd-empty-card">
      <UiEmpty :icon="Info" title="还没有订阅" desc="服务商给的订阅地址，添加以后节点会自动更新。" />
    </UiCard>
    <AutoUpdate />
    <template #editor>
      <SubscriptionEditor
        v-if="key" :key="`${opened} ${editingRow?.entry.value ?? ''} ${editingRow?.entry.tag ?? ''}`" ref="editor"
        :title="editorTitle" :entry="editingRow?.entry ?? null" :managed="managed" :others="others" :managed-error="managedError"
        @done="saveOne" @close="closeEditor" @remove="removeOne"
      />
    </template>
  </EditSplit>
</template>
