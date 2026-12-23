<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Check, ChevronDown, Search, X } from '@lucide/vue'
import type { DaeGroup, DaeNode } from '../../types/api'
import type { ProbeState } from '../../composables/useNodeGroups'
import {
  groupKindLabel,
  groupStatusParts,
  isRandomGroup,
  latencyText,
  reconcileOrder,
  sortNodeIds,
  visibleNodeIds,
  type NodeSortMode,
} from '../../utils/nodeGroups'
import UiCard from '../ui/UiCard.vue'
import UiTabs, { type UiTabItem } from '../ui/UiTabs.vue'

const props = defineProps<{
  name: string
  /** 配置里的写法；dae 里还没有这个分组时，卡片上写的是这两样。 */
  policy: string
  members: string
  /** dae 里的这个分组。刚新建、改了名、读不到接口都没有，这时只能编辑。 */
  group?: DaeGroup
  nodesById: Map<string, DaeNode>
  expanded: boolean
  busy: boolean
  probe?: ProbeState
  error?: string
  editing: boolean
  changed: boolean
}>()

const emit = defineEmits<{
  toggle: []
  select: [nodeID: string]
  unpin: []
  probe: [memberIDs: string[]]
  edit: []
}>()

const sortItems: UiTabItem[] = [
  { value: 'name', label: '按名称' },
  { value: 'latency', label: '按延迟' },
]

const query = ref('')
const sortMode = ref<NodeSortMode>('name')
const orderedIDs = ref<string[]>([])
const contentID = useId()
const pinned = computed(() => props.group?.pinned ?? false)
const label = computed(() => groupKindLabel(props.group ?? { policy: props.policy, pinned: false }))
const selectable = computed(() => props.group?.kind !== 'none')
const randomGroup = computed(() => props.group && isRandomGroup(props.group))
const probing = computed(() => props.probe?.running === true)
const probePercent = computed(() => {
  const total = props.probe?.total ?? 0
  if (!probing.value || total <= 0) return 0
  return Math.min(100, Math.round(((props.probe?.done ?? 0) / total) * 100))
})
const probeLabel = computed(() => probing.value ? `${probePercent.value}%` : '测速')
const probeAria = computed(() => probing.value ? `测速中 ${props.probe?.done ?? 0}/${props.probe?.total ?? 0}` : '测速')
const probeDisabled = computed(() => probing.value || visibleNodes.value.length === 0)
const memberNodes = computed(() => (props.group?.members ?? [])
  .map((id) => props.nodesById.get(id))
  .filter((node): node is DaeNode => Boolean(node)))
const tcpNode = computed(() => props.nodesById.get(props.group?.tcp ?? ''))
const udpNode = computed(() => props.nodesById.get(props.group?.udp ?? ''))
const current = computed(() => tcpNode.value ?? udpNode.value)
const split = computed(() => props.group?.tcp && props.group.udp && props.group.tcp !== props.group.udp)
const statusParts = computed(() => props.group ? groupStatusParts(props.group, memberNodes.value) : [props.members])
const visibleNodes = computed(() => visibleNodeIds(orderedIDs.value, props.nodesById, query.value)
  .map((id) => props.nodesById.get(id))
  .filter((node): node is DaeNode => Boolean(node)))

watch(() => props.group?.members, (members) => {
  orderedIDs.value = reconcileOrder(orderedIDs.value, members ?? [])
}, { immediate: true })

function sortNow(): void {
  orderedIDs.value = sortNodeIds(orderedIDs.value, props.nodesById, sortMode.value)
}

watch(() => props.expanded, (expanded) => {
  if (expanded) sortNow()
}, { immediate: true })

watch(() => props.probe?.running, (running, previous) => {
  if (previous === true && running === false) sortNow()
})

function changeSort(value: string): void {
  sortMode.value = value === 'latency' ? 'latency' : 'name'
  sortNow()
}

function isSelected(node: DaeNode): boolean {
  return props.group?.tcp === node.id || props.group?.udp === node.id
}

function msText(node: DaeNode): string {
  return latencyText(node.tcp)
}

function msClass(node: DaeNode): string {
  if (node.tcp?.state === 'unavailable') return 'ui-node__ms--bad'
  if (!node.tcp || node.tcp.state !== 'healthy' || node.tcp.latencyMs == null) return 'ui-node__ms--off'
  return ''
}

function noUDP(node: DaeNode): boolean {
  return node.tcp?.state === 'healthy' && node.udp?.state === 'unavailable'
}

function selectNode(node: DaeNode): void {
  if (!selectable.value || props.busy) return
  if (props.group?.tcp === node.id && props.group.udp === node.id) return
  emit('select', node.id)
}

function requestUnpin(): void {
  if (props.busy) return
  emit('unpin')
}

function startProbe(): void {
  if (probeDisabled.value) return
  emit('probe', visibleNodes.value.map((node) => node.id))
}
</script>

<template>
  <UiCard flush class="nd-card" :class="{ on: editing, 'nd-card--flat': !group }">
    <header class="nd-head" :class="{ 'nd-head--pinned': pinned }">
      <component :is="group ? 'button' : 'div'" class="nd-toggle" :type="group && 'button'" :aria-expanded="group && expanded" :aria-controls="group && contentID" @click="group && emit('toggle')">
        <span class="nd-copy">
          <span class="nd-title">
            <span>{{ name }}</span>
            <span class="ui-tag" :class="{ 'ui-tag--warn': pinned }">{{ label }}</span>
            <i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" />
          </span>
          <span class="nd-sub ui-dots">
            <template v-if="group && !randomGroup">
              <span v-if="split">TCP 走 <b>{{ tcpNode?.name || '没有名称' }}</b>，UDP 走 <b>{{ udpNode?.name || '没有名称' }}</b></span>
              <span v-else-if="current"><b>{{ current.name || '没有名称' }}</b> <span class="nd-current-ms">{{ msText(current) }}</span></span>
              <span v-else>还没有选中节点</span>
            </template>
            <span v-for="(part, index) in statusParts" :key="index">{{ part }}</span>
          </span>
        </span>
        <ChevronDown v-if="group" class="nd-chev" :size="16" aria-hidden="true" />
      </component>
      <span class="nd-act">
        <button
          v-if="pinned" class="ui-btn ui-btn--secondary ui-btn--sm ui-btn--inline"
          type="button" @click="requestUnpin"
        >取消固定</button>
        <button class="ui-btn ui-btn--secondary ui-btn--sm ui-btn--inline" type="button" :aria-label="`编辑 ${name}`" @click="emit('edit')">编辑</button>
      </span>
    </header>

    <p v-if="error" class="nd-note nd-note--error" role="status">{{ error }}</p>

    <Transition name="nd-collapse">
      <div v-if="group && expanded" class="nd-collapse-wrap">
        <div :id="contentID" class="nd-collapse-inner nd-body" :aria-busy="busy || probing ? 'true' : undefined">
          <div class="nd-bar">
            <div class="ui-input">
              <Search :size="16" aria-hidden="true" />
              <input v-model="query" type="text" placeholder="搜索节点" :aria-label="`搜索 ${name} 的节点`" />
              <button v-if="query" class="ui-input__affix" type="button" aria-label="清除搜索" @click="query = ''">
                <X :size="16" aria-hidden="true" />
              </button>
            </div>
            <div class="nd-tools">
              <UiTabs
                variant="segment" size="sm" :model-value="sortMode" :items="sortItems"
                :label="`${name} 排序方式`" @update:model-value="changeSort"
              />
              <button
                class="ui-btn ui-btn--secondary nd-probe" type="button"
                :disabled="probeDisabled" :aria-busy="probing || undefined" :aria-label="probeAria"
                @click="startProbe"
              >{{ probeLabel }}</button>
            </div>
          </div>

          <div v-if="visibleNodes.length" class="nd-list">
            <button
              v-for="node in visibleNodes" :key="node.id"
              class="ui-node" type="button"
              :disabled="!selectable" :aria-pressed="isSelected(node)"
              @click="selectNode(node)"
            >
              <span class="ui-node__name">
                {{ node.name || '没有名称' }}
                <Check v-if="isSelected(node)" :size="14" aria-hidden="true" />
                <span v-if="noUDP(node)" class="ui-tag">无 UDP</span>
              </span>
              <span class="ui-node__ms" :class="msClass(node)">{{ msText(node) }}</span>
            </button>
          </div>
          <p v-else class="nd-note">{{ query ? '没有匹配的节点' : '这个分组还没有节点' }}</p>
        </div>
      </div>
    </Transition>
  </UiCard>
</template>
