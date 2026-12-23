<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue'
import { Info } from '@lucide/vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { ConnectionsResponse } from '../types/api'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useNativeAPI } from '../composables/useNativeAPI'
import { useNodeData, nodeDataKey, nodeStateKey } from '../composables/useNodeData'
import { useNodeGroups } from '../composables/useNodeGroups'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'

const route = useRoute()
const router = useRouter()
const draft = injectConfigDraft()
const state = useNodeGroups()
provide(nodeStateKey, state)
const data = useNodeData(state, draft)
provide(nodeDataKey, data)

const connections = ref<ConnectionsResponse | null>(null)
const connectionsReading = ref(false)
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable } = useNativeAPI(connections, state.reload)

// 订阅和手动节点的路由先建好，标签到下一轮再出现。
const tabs: UiTabItem[] = [{ value: '/nodes', label: '分组' }]
const active = computed(() => route.path)
const facts = computed<UiFact[]>(() => {
  const value = data.facts.value
  const list: UiFact[] = [
    { label: '分组', value: `${value.groups} 个`, tail: '分组' },
    { label: '节点', value: `${value.nodes} 个`, tail: '节点' },
  ]
  if (value.unavailable !== null) list.push({ label: '不可用', value: `${value.unavailable} 个`, tail: '不可用' })
  return list
})

const problem = computed(() => state.failure.value ?? (state.notice.value ? { code: '', message: state.notice.value } : null))
const unsupported = '现在的 dae 没有节点接口，看不到延迟，也不能切换和测速。分组照样能改。'
const notice = computed(() => {
  if (!problem.value) return null
  const p = problem.value
  if (p.code === 'groups_unsupported' || (connections.value?.nativeApi && !connections.value.nativeApi.enabled && !connections.value.nativeApi.supported)) {
    return { text: unsupported, action: false, retry: false }
  }
  if (!connections.value && connectionsReading.value && (p.code === 'dae_api_disabled' || p.code === 'dae_api_unreachable')) {
    return { text: '正在检查 dae API 的状态…', action: false, retry: false }
  }
  if (connections.value && !connections.value.serviceRunning) {
    return { text: '连不上 dae API：dae 没有在运行；请先启动 dae，这里会自动更新。', action: false, retry: true }
  }
  if (apiPrompt.value === 'offer') return { text: 'dae 的节点接口没有开启，看不到延迟，也不能切换和测速。分组照样能改。', action: true, retry: false }
  if (apiPrompt.value === 'restart') return { text: '配置里已经开启了节点接口，重启 dae 后生效；重启会断开现有连接几秒。', action: true, retry: false }
  if (p.code === 'dae_api_unauthorized') return { text: p.message, action: false, retry: false }
  return { text: p.message || '读取节点失败', action: false, retry: true }
})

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
watch([state.failure, state.notice], ([failure, notice]) => {
  if (failure || notice) void readConnections()
})
// 保存并重载后接口里的分组名和成员会变，立刻重读一次，分组不用等下一个 10 秒。
watch(() => draft.status.value.kind, (kind) => {
  if (kind === 'saved') void state.reload()
})
async function retry(): Promise<void> {
  await state.reload()
  await readConnections()
}
onMounted(state.start)
</script>

<template>
  <div class="page-stack nodes-frame">
    <UiPageHeader title="节点">
      <template v-if="!draft.loading.value" #meta><UiFacts :facts="facts" /></template>
      <template #actions><div id="nodes-actions" class="cf-actions" /></template>
    </UiPageHeader>
    <UiTabs :model-value="active" :items="tabs" label="节点" @update:model-value="router.push($event)" />
    <div v-if="notice" class="ui-notice ui-notice--off nd-notice" role="status">
      <Info :size="16" aria-hidden="true" />
      <span>{{ notice.text }}</span>
      <span v-if="notice.action || notice.retry" class="nd-notice-act">
        <button v-if="notice.action" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="apiEnabling" @click="confirmEnable()">{{ apiActionLabel }}</button>
        <button v-if="notice.retry" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="retry">重试</button>
      </span>
    </div>
    <RouterView />
  </div>
</template>
