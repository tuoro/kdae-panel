<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, Server } from '@lucide/vue'
import EditSplit from '../components/config/EditSplit.vue'
import GroupEditor from '../components/nodes/GroupEditor.vue'
import NodeGroupCard from '../components/nodes/NodeGroupCard.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfirm } from '../composables/useConfirm'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { injectNodePage } from '../composables/useNodePage'
import type { DaeGroup } from '../types/api'
import { parseGroups, removeSection, unquote } from '../utils/daeconf'
import { describeGroup, groupSource, saveGroup } from '../utils/group'
import { isUnavailable } from '../utils/nodeGroups'
import { findReferences } from '../utils/references'

const confirm = useConfirm()
const phone = useMobileViewport(640)
const { loading, content } = injectConfigDraft()
const { live, nodes, complete, subscriptions, saved } = injectNodePage()
const { key, opened, editor, edit } = useEditing()

const savedSources = computed(() => new Set(parseGroups(saved.value).map((group) => groupSource(saved.value, group))))
const groups = computed(() => parseGroups(content.value).map((group, index) => {
  const source = groupSource(content.value, group)
  return {
    group, source, key: `group ${index}`, name: group.name,
    policy: unquote(group.policy?.value ?? ''), members: describeGroup(group), changed: !savedSources.value.has(source),
    live: live.groups.value.find(({ name }) => name === group.name),
  }
}))

/** 正在改的分组；新建的原文是空的。 */
const editing = computed(() => {
  if (key.value === 'new') return { group: undefined, source: '', title: '新建分组', uses: 0 }
  const row = groups.value.find((item) => item.key === key.value)
  return row && { ...row, title: `分组 ${row.name}`, uses: findReferences(content.value, 'group', row.name).length }
})
const others = computed(() => groups.value.flatMap(({ group, name }) => group === editing.value?.group ? [] : name))

function saveOne(source: string): void {
  content.value = saveGroup(content.value, source, editing.value!.group)
  key.value = ''
}

function removeOne(): void {
  content.value = removeSection(content.value, editing.value!.group!.section)
  key.value = ''
}

// 没点过就先展开一个能手动选的
const toggled = ref<string[]>()
const expanded = computed(() => {
  const first = live.groups.value.find(({ kind }) => kind === 'select') ?? live.groups.value[0]
  return toggled.value ?? (first ? [first.id] : [])
})
const toggle = (id: string) => { toggled.value = expanded.value.includes(id) ? expanded.value.filter((item) => item !== id) : [...expanded.value, id] }

async function select(group: DaeGroup, nodeID: string): Promise<void> {
  const node = live.nodesById.value.get(nodeID)
  if (node && isUnavailable(node) && !(await confirm.ask({
    title: '切换到不可用节点？', body: `「${node.name || '没有名称'}」当前不可用，切换后新连接可能连不上。`, confirmLabel: '仍要切换', cancelLabel: '取消',
  }))) return
  // 问的时候分组可能已经变了
  if (live.groups.value.some(({ id, members }) => id === group.id && members.includes(nodeID))) await live.selectNode(group.id, nodeID)
  else await live.reload()
}
</script>

<template>
  <Teleport v-if="!loading" defer to="#nodes-actions">
    <button v-if="phone" class="ui-icon-btn" type="button" aria-label="新建分组" title="新建分组" @click="edit('new')"><Plus :size="16" aria-hidden="true" /></button>
    <button v-else class="ui-btn ui-btn--secondary" type="button" @click="edit('new')"><Plus :size="16" aria-hidden="true" />新建分组</button>
  </Teleport>
  <UiCard v-if="loading" flush><UiSkeleton :lines="4" label="正在读取分组" /></UiCard>
  <EditSplit v-else :open="Boolean(editing)" :label="editing?.title ?? ''" @close="edit('')">
    <NodeGroupCard
      v-for="row in groups" :key="row.name" :name="row.name" :policy="row.policy" :members="row.members" :changed="row.changed" :editing="key === row.key"
      :group="row.live" :nodes-by-id="live.nodesById.value" :expanded="expanded.includes(row.live?.id ?? '')" :busy="live.actionPending.value"
      :probe="live.probeStates.value[row.live?.id ?? '']" :error="live.groupErrors.value[row.live?.id ?? '']"
      @edit="edit(row.key)" @toggle="toggle(row.live!.id)" @select="select(row.live!, $event)"
      @unpin="live.unpinGroup(row.live!.id)" @probe="live.probeGroup(row.live!.id, $event)"
    />
    <p v-if="groups.some((row) => row.live)" class="nd-foot">在这里切换只在 dae 运行期间有效，重载或重启后恢复配置里的设置。已有连接不会断开。</p>
    <UiCard v-if="!groups.length"><UiEmpty :icon="Server" title="还没有分组" desc="分流规则把连接交给分组，分组再从里面的节点选一个用。" /></UiCard>
    <template #editor>
      <GroupEditor
        v-if="editing" :key="`${opened} ${editing.source}`" ref="editor" :title="editing.title" :source="editing.source" :uses="editing.uses" :others="others"
        :nodes="nodes" :complete="complete" :subscriptions="subscriptions" @done="saveOne" @close="edit('')" @remove="removeOne"
      />
    </template>
  </EditSplit>
</template>
