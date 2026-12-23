<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Info, Plus, RefreshCw, Rss, TriangleAlert } from '@lucide/vue'
import { postJSON } from '../api/client'
import EditSplit from '../components/config/EditSplit.vue'
import PageAction from '../components/config/PageAction.vue'
import Unparsed from '../components/config/Unparsed.vue'
import AutoUpdate from '../components/AutoUpdate.vue'
import NodeRow from '../components/nodes/NodeRow.vue'
import SubscriptionEditor from '../components/nodes/SubscriptionEditor.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useEntries } from '../composables/useEntries'
import { injectNodePage } from '../composables/useNodePage'
import type { ManagedSubscription } from '../types/api'
import { AGENTS, describeSubscription, sourceText, type KnownSubscription } from '../utils/subscription'
import { SUBSCRIPTION_UPDATE_OPTIONS } from '../utils/autoUpdate'

const { loading, content, userDirty, managedSubscriptions, managedError, loadManaged, addManaged } = injectConfigDraft()
const { live, cache, usedIn } = injectNodePage()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const { rows: entries, current, others, usesOf, unparsed, saved, open, add, save, remove } = useEntries('subscription', editing)

const sourceOf = (localUrl?: string) => managedSubscriptions.value?.find((item) => item.localUrl === localUrl)

/** dae 现在的订阅；读不到接口就看缓存。 */
const known = computed(() => new Map<string, KnownSubscription>(live.loaded.value
  ? live.subscriptions.value.map((item) => [item.tag, item])
  : cache.value.flatMap(({ tag, nodes, cachedAt }) => nodes.length ? [[tag, { nodes: nodes.length, updatedAt: cachedAt, error: '' }]] : [])))

const rows = computed(() => entries.value.map((row) => {
  const { name, changed, entry: { value } } = row
  const source = sourceOf(value)
  const state = describeSubscription(known.value.get(name), source)
  if (changed) state.nodes = '保存后读取'
  else if (name && !state.nodes && live.loaded.value) state.nodes = '重载后读取'
  return {
    ...row, ...(name && !changed ? state : { nodes: name && state.nodes, updated: '', problem: '', reason: '' }),
    use: name && usedIn(({ subscription }) => subscription === name),
    source: sourceText(source?.url ?? value),
    agent: source && (AGENTS.find((agent) => agent.value === source.userAgent)?.label ?? '自定义 UA'),
    // 读不到面板下载的订阅，就不知道原来的地址
    locked: Boolean(managedError.value) && !source && value.startsWith('file://managed.d/'),
  }
}))
const title = computed(() => current.value?.entry ? `订阅 ${current.value.name || '没有名称'}` : '添加订阅')

// 放弃了修改，就不等下载结果了
watch(content, () => editor.value?.abort?.())

function done(name: string, value: string, item?: ManagedSubscription): void {
  if (item) addManaged(item)
  save(name, value)
}

const updating = ref(false)
const notice = ref<{ text: string; failed: boolean }>()

async function update(): Promise<void> {
  notice.value = userDirty.value ? { text: '有修改还没保存。点「保存并重载」也会更新订阅。', failed: false } : undefined
  if (notice.value) return
  updating.value = true
  try {
    await postJSON('/api/v1/service/actions/reload')
  } catch (error) {
    notice.value = { text: `更新失败：${error instanceof Error ? error.message : '请稍后再试'}`, failed: true }
  }
  await Promise.all([loadManaged(), live.reload()])
  updating.value = false
}
</script>

<template>
  <Teleport v-if="!loading" defer to="#nodes-actions">
    <PageAction :icon="RefreshCw" label="立即更新" :busy="updating ? '更新中…' : ''" :disabled="!saved.size" @click="update" />
    <PageAction :icon="Plus" label="添加订阅" @click="add" />
  </Teleport>
  <div v-if="managedError" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>读不到面板下载的订阅：{{ managedError }}</span>
    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="loadManaged()">重试</button>
  </div>
  <p v-if="notice" class="ui-notice" :class="notice.failed ? 'ui-notice--err' : 'ui-notice--off'" role="status">
    <component :is="notice.failed ? TriangleAlert : Info" :size="16" aria-hidden="true" /><span>{{ notice.text }}</span>
  </p>
  <UiCard v-if="loading" flush><UiSkeleton :lines="4" label="正在读取订阅" /></UiCard>
  <EditSplit v-else :open="Boolean(current)" :label="title" @close="edit('')">
    <UiCard v-if="rows.length || unparsed.length" flush class="cf-card">
      <NodeRow v-for="row in rows" :key="row.key" :name="row.name" :changed="row.changed" :active="row.key === key" :use="row.use" :disabled="row.locked" @click="open(row)">
        <span>{{ row.source }}</span>
        <span v-if="row.agent" class="ui-tag">{{ row.agent }}</span>
        <small v-if="row.problem" class="nr-warn">{{ row.problem }}</small>
        <small v-if="row.reason">{{ row.reason }}</small>
        <template #end>{{ row.nodes }}</template>
        <template #time>{{ row.updated }}</template>
      </NodeRow>
      <Unparsed :lines="unparsed" />
    </UiCard>
    <UiCard v-else><UiEmpty :icon="Rss" title="还没有订阅" desc="服务商给的订阅地址，添加以后节点会自动更新。" /></UiCard>
    <AutoUpdate endpoint="/api/v1/schedule/reload" :options="SUBSCRIPTION_UPDATE_OPTIONS" hint="更新时会重载 dae，已有连接不会断开。" />
    <template #editor>
      <SubscriptionEditor
        v-if="current" :key="`${opened} ${current.name} ${current.entry?.value}`" ref="editor" :title="title" :entry="current.entry" :source="sourceOf(current.entry?.value)"
        :others="others" :uses="usesOf(current.name)" :dae="Boolean(managedError)" @done="done" @close="edit('')" @remove="remove"
      />
    </template>
  </EditSplit>
</template>
