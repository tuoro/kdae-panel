<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Server } from '@lucide/vue'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { ConnectionsResponse, DaeGroup, DaeNode } from '../types/api'
import { useConfirm } from '../composables/useConfirm'
import { useNativeAPI } from '../composables/useNativeAPI'
import { useNodeGroups } from '../composables/useNodeGroups'
import { isUnavailable, unavailableCount } from '../utils/nodeGroups'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import NodeGroupCard from '../components/nodes/NodeGroupCard.vue'

interface EmptyState {
  title: string
  desc: string
  action?: boolean
  retry?: boolean
}

const confirm = useConfirm()
const state = useNodeGroups()
const {
  groups,
  nodes,
  probeResults,
  probeStates,
  groupErrors,
  loaded,
  loading,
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

const nodeByID = computed(() => new Map(nodes.value.map((node) => [node.id, node])))
const facts = computed<UiFact[]>(() => {
  if (!loaded.value) {
    return [
      { label: '分组', value: '—' },
      { label: '节点', value: '—' },
      { label: '不可用', value: '—' },
    ]
  }
  const groupCount = groups.value.length
  const nodeCount = nodes.value.length
  const unavailable = unavailableCount(nodes.value, probeResults.value)
  return [
    { label: '分组', value: `${groupCount} 个`, mobile: `${groupCount} 个分组` },
    { label: '节点', value: `${nodeCount} 个`, mobile: `${nodeCount} 个节点` },
    { label: '不可用', value: `${unavailable} 个`, mobile: `${unavailable} 个不可用` },
  ]
})

const emptyState = computed<EmptyState | null>(() => {
  const problem = failure.value
  if (!problem) return null
  if (problem.code === 'dae_api_unsupported') {
    return { title: '当前 dae 不支持节点分组', desc: '请升级到支持节点分组 API 的 dae 或 kdae 内核。' }
  }
  if (problem.code === 'dae_api_disabled' || problem.code === 'dae_api_unreachable') {
    if (connectionsReading.value && !connections.value) {
      return { title: '正在检查 dae API', desc: '稍等，面板正在确认 dae 的 API 状态。' }
    }
    const data = connections.value
    if (data && !data.serviceRunning) {
      return { title: '连不上 dae API', desc: 'dae 没有在运行；请先启动 dae，再刷新本页。', retry: true }
    }
    if (data?.nativeApi && !data.nativeApi.supported) {
      return { title: '当前 dae 不支持节点分组', desc: '请升级到支持节点分组 API 的 dae 或 kdae 内核。' }
    }
    if (apiPrompt.value === 'offer') {
      return { title: 'dae API 没有开启', desc: '节点页需要 dae 原生 API 才能读取和切换节点。', action: true }
    }
    if (apiPrompt.value === 'restart') {
      return { title: 'dae API 还没有生效', desc: '配置里已经开启 API，重启 dae 后生效；重启会断开现有连接几秒。', action: true }
    }
    if (problem.code === 'dae_api_unreachable') {
      return { title: '连不上 dae API', desc: '请确认 dae 正在运行，且 api.listen 可从面板访问。', retry: true }
    }
    return { title: '无法读取节点', desc: problem.message, retry: true }
  }
  if (problem.code === 'dae_api_unauthorized') {
    return { title: 'dae API 拒绝了当前密钥', desc: problem.message }
  }
  return { title: '读取节点失败', desc: problem.message, retry: true }
})

function memberNodes(group: DaeGroup): DaeNode[] {
  const result: DaeNode[] = []
  for (const id of group.members) {
    const node = nodeByID.value.get(id)
    if (node) result.push(node)
  }
  return result
}

function toggleGroup(groupID: string): void {
  expandedIDs.value = expandedIDs.value.includes(groupID)
    ? expandedIDs.value.filter((id) => id !== groupID)
    : [...expandedIDs.value, groupID]
}

async function handleSelect(groupID: string, nodeID: string): Promise<void> {
  if (actionPending.value) return
  const group = groups.value.find((item) => item.id === groupID)
  const node = nodes.value.find((item) => item.id === nodeID)
  if (!group || !node) {
    await state.reload()
    return
  }
  if (isUnavailable(node, probeResults.value)) {
    const confirmed = await confirm.ask({
      title: '切换到不可用节点？',
      body: `「${node.name}」当前不可用，切换后新连接可能无法通过它。`,
      confirmLabel: '仍要切换',
      cancelLabel: '取消',
      destructive: true,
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
      <template #meta><UiFacts :facts="facts" /></template>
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
      <UiCard v-if="loading && !loaded" class="nd-empty-card">
        <UiSkeleton :lines="4" label="正在读取节点" />
      </UiCard>

      <template v-else>
        <p v-if="notice" class="ui-notice ui-notice--off" role="status">本次刷新失败：{{ notice }}。页面保留上一次的数据。</p>

        <div v-if="groups.length" class="nd">
          <NodeGroupCard
            v-for="group in groups" :key="group.id"
            :group="group"
            :nodes="memberNodes(group)"
            :expanded="expandedIDs.includes(group.id)"
            :busy="actionPending"
            :probe="probeStates[group.id]"
            :probe-results="probeResults"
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

    <p class="nd-foot">在这里切换只在 dae 运行期间有效，重载或重启后恢复配置里的设置。已有连接不会断开。</p>
  </div>
</template>
