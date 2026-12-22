<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Server, TriangleAlert } from '@lucide/vue'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { ConnectionsResponse } from '../types/api'
import { useConfirm } from '../composables/useConfirm'
import { useNativeAPI } from '../composables/useNativeAPI'
import { useNodeGroups } from '../composables/useNodeGroups'
import { isUnavailable, nodePageEmptyState, unavailableCount } from '../utils/nodeGroups'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import NodeGroupCard from '../components/nodes/NodeGroupCard.vue'

const confirm = useConfirm()
const state = useNodeGroups()
const {
  groups,
  nodes,
  nodesById,
  probeStates,
  groupErrors,
  loaded,
  failure,
  notice,
  actionPending,
} = state

const connections = ref<ConnectionsResponse | null>(null)
const connectionsReading = ref(false)
const expandedIDs = ref<string[]>([])
let defaultExpanded = false
let connectionsReadFor = ''

const api = useNativeAPI(connections, async () => {
  await readConnections()
  await state.reload()
})
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable } = api

const loading = computed(() => !loaded.value && !failure.value)
const facts = computed<UiFact[]>(() => {
  if (!loaded.value) return []
  const groupCount = groups.value.length
  const nodeCount = nodes.value.length
  const unavailable = unavailableCount(nodes.value)
  return [
    { label: '分组', value: `${groupCount} 个`, tail: '分组' },
    { label: '节点', value: `${nodeCount} 个`, tail: '节点' },
    { label: '不可用', value: `${unavailable} 个`, tail: '不可用' },
  ]
})
const emptyState = computed(() => nodePageEmptyState(
  failure.value,
  connections.value,
  apiPrompt.value,
  connectionsReading.value,
))

function toggleGroup(groupID: string): void {
  expandedIDs.value = expandedIDs.value.includes(groupID)
    ? expandedIDs.value.filter((id) => id !== groupID)
    : [...expandedIDs.value, groupID]
}

async function handleSelect(groupID: string, nodeID: string): Promise<void> {
  const group = groups.value.find((item) => item.id === groupID)
  const node = nodes.value.find((item) => item.id === nodeID)
  if (!group || !node || !group.members.includes(nodeID)) {
    await state.reload()
    return
  }
  if (isUnavailable(node)) {
    const confirmed = await confirm.ask({
      title: '切换到不可用节点？',
      body: `「${node.name}」当前不可用，切换后新连接可能连不上。`,
      confirmLabel: '仍要切换',
      cancelLabel: '取消',
    })
    if (!confirmed) return
    const latest = groups.value.find((item) => item.id === groupID)
    if (!latest || !latest.members.includes(nodeID)) {
      await state.reload()
      return
    }
  }
  await state.selectNode(groupID, nodeID)
}

async function readConnections(): Promise<void> {
  connectionsReading.value = true
  try {
    connections.value = await getJSON<ConnectionsResponse>('/api/v1/connections', { timeoutMs: SLOW_POLL_TIMEOUT_MS })
  } catch {
    connections.value = null
  } finally {
    connectionsReading.value = false
  }
}

watch(() => failure.value?.code ?? '', (code) => {
  if ((code === 'dae_api_disabled' || code === 'dae_api_unreachable') && code !== connectionsReadFor) {
    connectionsReadFor = code
    void readConnections()
  } else if (!code) {
    connectionsReadFor = ''
  }
}, { immediate: true })

watch(groups, (list) => {
  if (!defaultExpanded && list.length > 0) {
    defaultExpanded = true
    const first = list.find((group) => group.kind === 'select') ?? list[0]
    expandedIDs.value = [first.id]
  }
  expandedIDs.value = expandedIDs.value.filter((id) => list.some((group) => group.id === id))
}, { immediate: true })

onMounted(() => {
  state.start()
})
</script>

<template>
  <div class="nodes-page">
    <UiPageHeader title="节点">
      <template #meta><UiFacts v-if="facts.length" :facts="facts" /></template>
    </UiPageHeader>

    <UiCard v-if="emptyState" class="nd-empty-card">
      <UiEmpty :icon="Server" :title="emptyState.title" :desc="emptyState.desc">
        <button
          v-if="emptyState.action" class="ui-btn ui-btn--primary" type="button"
          :disabled="apiEnabling" :aria-busy="apiEnabling || undefined" @click="confirmEnable"
        >{{ apiEnabling ? '处理中…' : apiActionLabel }}</button>
        <button v-else-if="emptyState.retry" class="ui-btn ui-btn--secondary" type="button" @click="void state.reload()">重试</button>
      </UiEmpty>
    </UiCard>

    <template v-else>
      <UiCard v-if="loading" class="nd-empty-card">
        <UiSkeleton :lines="4" label="正在读取节点" />
      </UiCard>

      <template v-else>
        <p v-if="notice" class="ui-notice ui-notice--off" role="status">
          <TriangleAlert :size="16" aria-hidden="true" />
          <span>本次刷新失败：{{ notice }}。页面保留上一次的数据。</span>
        </p>

        <div v-if="groups.length" class="nd">
          <NodeGroupCard
            v-for="group in groups" :key="group.id"
            :group="group"
            :nodes-by-id="nodesById"
            :expanded="expandedIDs.includes(group.id)"
            :busy="actionPending"
            :probe="probeStates[group.id]"
            :error="groupErrors[group.id]"
            @toggle="toggleGroup(group.id)"
            @select="(nodeID) => void handleSelect(group.id, nodeID)"
            @unpin="void state.unpinGroup(group.id)"
            @probe="(memberIDs) => void state.probeGroup(group.id, memberIDs)"
          />
        </div>

        <UiCard v-else class="nd-empty-card">
          <UiEmpty :icon="Server" title="还没有分组" desc="dae 配置里还没有分组；配置好后刷新本页。" />
        </UiCard>
      </template>
    </template>

    <p v-if="groups.length" class="nd-foot">在这里切换只在 dae 运行期间有效，重载或重启后恢复配置里的设置。已有连接不会断开。</p>
  </div>
</template>
