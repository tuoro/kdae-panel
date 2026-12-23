<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, Server } from '@lucide/vue'
import { findReferences } from '../utils/references'
import { parseGroups, removeSection, unquote, type Group } from '../utils/daeconf'
import { describeGroup, groupSource, readGroup, saveGroup, singleGroup } from '../utils/group'
import { useConfirm } from '../composables/useConfirm'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { injectNodeData, injectNodeState } from '../composables/useNodeData'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { isUnavailable } from '../utils/nodeGroups'
import EditSplit from '../components/config/EditSplit.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import GroupEditor from '../components/nodes/GroupEditor.vue'
import NodeGroupCard from '../components/nodes/NodeGroupCard.vue'

const draft = injectConfigDraft()
const state = injectNodeState()
const data = injectNodeData()
const confirm = useConfirm()
const phone = useMobileViewport(640)
const editing = useEditing()
const { key, opened, editor, edit } = editing
const { groups: runtimeGroups, nodesById, nodes: runtimeNodes, probeStates, groupErrors, actionPending } = state

const savedSources = computed(() => {
  const saved = draft.document.value?.content ?? ''
  return new Map(parseGroups(saved).map((group) => [group.name, groupSource(saved, group)]))
})
interface Row { group: Group; name: string; source: string; description: string; badge: string; dirty: boolean }
const rows = computed<Row[]>(() => parseGroups(draft.content.value).map((group) => {
  const source = groupSource(draft.content.value, group)
  return {
    group, name: group.name, source,
    description: describeGroup(group),
    badge: policyLabel(group),
    dirty: savedSources.value.get(group.name) !== source,
  }
}))

function policyLabel(group: Group): string {
  const policy = group.policy ? unquote(group.policy.value).trim() : ''
  if (/^select(?:\(|$)/.test(policy)) return '手动选择'
  if (/^fixed\(/.test(policy)) return '固定节点'
  if (/^random(?:\(|$)/.test(policy)) return '随机'
  if (/^(?:min|min_avg10|min_moving_avg)(?:\(|$)/.test(policy)) return '自动选择'
  return policy || '未设置'
}

const runtimeFor = (row: Row) => data.apiAvailable.value ? runtimeGroups.value.find((group) => group.name === row.name) : undefined
const editingName = computed(() => key.value.startsWith('group:') ? key.value.slice(6) : '')
const editingRow = computed(() => editingName.value ? rows.value.find((row) => row.name === editingName.value) ?? null : null)
const editorSource = computed(() => editingRow.value?.source ?? '')
const editorTitle = computed(() => editingName.value ? `分组 ${editingName.value}` : '新建分组')
const otherNames = computed(() => rows.value.filter((row) => row.name !== editingName.value).map((row) => row.name))
const editorUses = computed(() => editingRow.value ? findReferences(draft.content.value, 'group', editingRow.value.name).length : 0)
const isEditing = (row: Row) => key.value === `group:${row.name}`
const usesFor = (row: Row) => findReferences(draft.content.value, 'group', row.name).length

watch([editingName, editingRow], () => {
  if (key.value && key.value !== 'new' && !editingRow.value) key.value = ''
})

const expandedIDs = ref<string[]>([])
let defaultExpanded = false
watch([() => data.apiAvailable.value, () => runtimeGroups.value, () => rows.value.length], () => {
  if (defaultExpanded || !data.apiAvailable.value) return
  const matched = runtimeGroups.value.filter((group) => rows.value.some((row) => row.name === group.name))
  if (!matched.length) return
  defaultExpanded = true
  expandedIDs.value = [(matched.find((group) => group.kind === 'select') ?? matched[0]).name]
}, { immediate: true })

function startNew(): void { void edit('new') }
function startEdit(row: Row): void { void edit(`group:${row.name}`) }
function closeEditor(): void { void edit('') }
function toggleGroup(name: string): void {
  expandedIDs.value = expandedIDs.value.includes(name)
    ? expandedIDs.value.filter((id) => id !== name)
    : [...expandedIDs.value, name]
}
async function handleSelect(groupID: string, nodeID: string): Promise<void> {
  const group = runtimeGroups.value.find((item) => item.id === groupID)
  const node = runtimeNodes.value.find((item) => item.id === nodeID)
  if (!group || !node || !group.members.includes(nodeID)) {
    await state.reload()
    return
  }
  if (isUnavailable(node)) {
    const confirmed = await confirm.ask({
      title: '切换到不可用节点？', body: `「${node.name}」当前不可用，切换后新连接可能连不上。`, confirmLabel: '仍要切换', cancelLabel: '取消',
    })
    if (!confirmed) return
    const latest = runtimeGroups.value.find((item) => item.id === groupID)
    if (!latest || !latest.members.includes(nodeID)) { await state.reload(); return }
  }
  await state.selectNode(groupID, nodeID)
}

function done(source: string): void {
  const oldName = editingName.value
  const content = draft.content.value
  const old = oldName ? parseGroups(content).find((group) => group.name === oldName) : undefined
  const nextName = singleGroup(source)?.name ?? ''
  draft.content.value = saveGroup(content, source, old)
  if (old && old.name !== nextName && expandedIDs.value.includes(old.name)) {
    expandedIDs.value = expandedIDs.value.map((id) => id === old.name ? nextName : id)
  }
  key.value = ''
}
function act(action: string, row: Row | null): void {
  if (action !== 'delete' || !row || usesFor(row) > 0) return
  const current = parseGroups(draft.content.value).find((group) => group.name === row.name)
  if (current) draft.content.value = removeSection(draft.content.value, current.section)
  key.value = ''
}
</script>

<template>
  <Teleport defer to="#nodes-actions">
    <button class="ui-btn ui-btn--secondary nd-new" type="button" aria-label="新建分组" @click="startNew"><Plus :size="16" aria-hidden="true" /><span v-if="!phone">新建分组</span></button>
  </Teleport>
  <UiCard v-if="draft.loading.value" flush class="cf-card"><UiSkeleton :lines="4" label="正在读取配置" /></UiCard>
  <EditSplit v-else :open="Boolean(key)" :label="editorTitle" @close="closeEditor">
    <div class="nd">
    <template v-if="rows.length">
      <template v-for="row in rows" :key="row.name">
        <NodeGroupCard
          v-if="runtimeFor(row)"
          :key="`${row.name} runtime`"
          :group="runtimeFor(row)!" :nodes-by-id="nodesById" :expanded="expandedIDs.includes(row.name)"
          :busy="actionPending" :probe="probeStates[runtimeFor(row)!.id]" :error="groupErrors[runtimeFor(row)!.id]"
          :editing="isEditing(row)" :dirty="row.dirty" @toggle="toggleGroup(row.name)" @edit="startEdit(row)"
          @select="(nodeID) => void handleSelect(runtimeFor(row)!.id, nodeID)" @unpin="void state.unpinGroup(runtimeFor(row)!.id)"
          @probe="(memberIDs) => void state.probeGroup(runtimeFor(row)!.id, memberIDs)"
        />
        <UiCard v-else flush class="nd-card" :class="{ on: isEditing(row) }">
          <header class="nd-head nd-head--flat">
            <span class="nd-copy">
              <span class="nd-title"><span>{{ row.name }}</span><span class="ui-tag">{{ row.badge }}</span><i v-if="row.dirty" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" /></span>
              <span class="nd-sub">{{ row.description }}</span>
            </span>
            <button class="ui-btn ui-btn--secondary ui-btn--sm nd-flat-edit" type="button" @click="startEdit(row)">编辑</button>
          </header>
        </UiCard>
      </template>
      <p class="nd-foot">在这里切换只在 dae 运行期间有效，重载或重启后恢复配置里的设置。已有连接不会断开。</p>
    </template>
    <UiCard v-else class="nd-empty-card">
      <UiEmpty :icon="Server" title="还没有分组" desc="点右上角新建分组，或者先在配置文件里加上 group 块。" />
    </UiCard>
    </div>
    <template #editor>
      <GroupEditor
        v-if="key" :key="`${opened} ${editorSource}`" ref="editor"
        :source="editorSource" :title="editorTitle" :uses="editorUses" :nodes="data.items.value" :subscriptions="data.subscriptions.value"
        :groups="otherNames" :latencies="data.latencies.value"
        @done="done" @close="closeEditor" @action="(action) => act(action, editingRow)"
      />
    </template>
  </EditSplit>
</template>
