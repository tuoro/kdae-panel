<script setup lang="ts">
import { computed, ref } from 'vue'
import { Info, Plus, Server } from '@lucide/vue'
import EditSplit from '../components/config/EditSplit.vue'
import PageAction from '../components/config/PageAction.vue'
import Unparsed from '../components/config/Unparsed.vue'
import ImportNodes from '../components/nodes/ImportNodes.vue'
import ManualNodeEditor from '../components/nodes/ManualNodeEditor.vue'
import NodeRow from '../components/nodes/NodeRow.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useEntries } from '../composables/useEntries'
import { injectNodePage } from '../composables/useNodePage'
import { isUnavailable, latencyText } from '../utils/nodeGroups'
import { isNameless, isNodeLink, nameNodes, parseNodeLink } from '../utils/nodelink'

const { loading, content } = injectConfigDraft()
const { live, usedIn } = injectNodePage()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const { rows: entries, current, others, usesOf, unparsed, open, save, remove } = useEntries('node', editing)

const manual = computed(() => new Map(live.nodes.value.filter(({ subscription }) => !subscription).map((node) => [node.name, node])))
function latency(name: string, link: string, changed: boolean): { text: string; bad?: boolean } {
  if (!isNodeLink(link)) return { text: '不支持的链接', bad: true }
  if (!live.loaded.value) return { text: '' }
  if (changed) return { text: '保存后检测' }
  const node = manual.value.get(name)
  return node ? { text: latencyText(node.tcp), bad: isUnavailable(node) } : { text: 'dae 没有加载' }
}

const rows = computed(() => entries.value.map((row) => {
  const { name, changed, entry: { value } } = row
  const chain = value.includes('->')
  const { protocol, host, port } = parseNodeLink(value) ?? {}
  return { ...row, protocol: chain ? '链式' : protocol, address: chain || !host ? '' : port ? `${host}:${port}` : host, latency: latency(name, value, changed), use: name && usedIn((node) => !node.subscription && node.name === name) }
}))
const nameless = computed(() => entries.value.filter(({ entry }) => isNameless(entry)).length)
const title = computed(() => `节点 ${current.value?.name || '没有名称'}`)

const importing = ref(false)
function importDone(text: string): void {
  content.value = text
  importing.value = false
}
</script>

<template>
  <Teleport v-if="!loading" defer to="#nodes-actions"><PageAction :icon="Plus" label="导入节点" @click="importing = true" /></Teleport>
  <div v-if="nameless" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>有 {{ nameless }} 个节点没有名称，分组里选不到它。</span>
    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="content = nameNodes(content)">补上名称</button>
  </div>
  <UiCard v-if="loading" flush><UiSkeleton :lines="4" label="正在读取节点" /></UiCard>
  <EditSplit v-else :open="Boolean(current)" :label="title" @close="edit('')">
    <UiCard v-if="rows.length || unparsed.length" flush class="cf-card">
      <NodeRow v-for="row in rows" :key="row.key" :name="row.name" :changed="row.changed" :active="row.key === key" :use="row.use" @click="open(row)">
        <span v-if="row.protocol" class="ui-tag">{{ row.protocol }}</span>
        <span>{{ row.address }}</span>
        <template #end><span :class="{ 'nr-bad': row.latency.bad }">{{ row.latency.text }}</span></template>
      </NodeRow>
      <Unparsed :lines="unparsed" />
    </UiCard>
    <UiCard v-else><UiEmpty :icon="Server" title="还没有手动节点" desc="把分享链接粘贴进来，一行一个。" /></UiCard>
    <template #editor>
      <ManualNodeEditor
        v-if="current?.entry" :key="`${opened} ${current.name} ${current.entry.value}`" ref="editor" :title="title" :entry="current.entry"
        :others="others" :uses="usesOf(current.name)" @done="save" @close="edit('')" @remove="remove"
      />
    </template>
  </EditSplit>
  <ImportNodes :open="importing" :content="content" @close="importing = false" @done="importDone" />
</template>
