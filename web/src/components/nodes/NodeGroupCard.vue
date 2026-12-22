<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, ChevronDown, Search, X } from '@lucide/vue'
import type { DaeGroup, DaeNode, DaeProbeResult } from '../../types/api'
import type { ProbeState } from '../../composables/useNodeGroups'
import {
  displayTcp,
  groupCurrent,
  groupKindLabel,
  groupStatusParts,
  latencyText,
  reconcileOrder,
  sortNodeIds,
  visibleNodeIds,
  type NodeSortMode,
} from '../../utils/nodeGroups'
import UiCard from '../ui/UiCard.vue'
import UiTabs, { type UiTabItem } from '../ui/UiTabs.vue'

const props = defineProps<{
  group: DaeGroup
  nodes: DaeNode[]
  expanded: boolean
  busy: boolean
  probe?: ProbeState
  probeResults: Record<string, DaeProbeResult>
  error?: string
}>()

const emit = defineEmits<{
  toggle: []
  select: [nodeID: string]
  unpin: []
  probe: [memberIDs: string[]]
}>()

const sortItems: UiTabItem[] = [
  { value: 'name', label: '按名称' },
  { value: 'latency', label: '按延迟' },
]

const query = ref('')
const sortMode = ref<NodeSortMode>('name')
const orderedIDs = ref<string[]>([])
const contentID = computed(() => `nodes-group-${props.group.id}`)
const nodesByID = computed(() => new Map(props.nodes.map((node) => [node.id, node])))
const label = computed(() => groupKindLabel(props.group))
const pinned = computed(() => props.group.pinned)
const selectable = computed(() => props.group.kind !== 'none')
const probing = computed(() => props.probe?.running === true)
const probeDisabled = computed(() => probing.value || visibleNodes.value.length === 0)
const probeLabel = computed(() => probing.value ? `${props.probe?.done ?? 0}/${props.probe?.total ?? 0}` : '测速')
const current = computed(() => groupCurrent(props.group, nodesByID.value, props.probeResults))
const statusParts = computed(() => groupStatusParts(props.group, props.nodes, props.probeResults))
const visibleNodes = computed(() => visibleNodeIds(orderedIDs.value, nodesByID.value, query.value)
  .map((id) => nodesByID.value.get(id))
  .filter((node): node is DaeNode => Boolean(node)))
const reduceMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches

watch(() => props.group.members, (members) => {
  orderedIDs.value = reconcileOrder(orderedIDs.value, members)
}, { immediate: true })

function sortNow(): void {
  orderedIDs.value = sortNodeIds(orderedIDs.value, nodesByID.value, sortMode.value, props.probeResults)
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
  return props.group.tcp === node.id || props.group.udp === node.id
}

function measurement(node: DaeNode) {
  return displayTcp(node, props.probeResults)
}

function msText(node: DaeNode): string {
  return latencyText(measurement(node))
}

function msClass(node: DaeNode): string {
  const value = measurement(node)
  if (value?.state === 'unavailable') return 'ui-node__ms--bad'
  if (!value || value.state !== 'healthy' || value.latencyMs == null) return 'ui-node__ms--off'
  return ''
}

function noUDP(node: DaeNode): boolean {
  return measurement(node)?.state === 'healthy' && node.udp?.state === 'unavailable'
}

function nodeTitle(node: DaeNode): string | undefined {
  const value = measurement(node)
  return value?.source === 'probe' && value.error ? value.error : undefined
}

function selectNode(node: DaeNode): void {
  if (!selectable.value || props.busy) return
  if (props.group.tcp === node.id && props.group.udp === node.id) return
  emit('select', node.id)
}

function startProbe(): void {
  if (probeDisabled.value) return
  emit('probe', visibleNodes.value.map((node) => node.id))
}

function onEnter(element: Element): void {
  if (reduceMotion) return
  const node = element as HTMLElement
  node.style.height = '0px'
  node.style.overflow = 'hidden'
  void node.offsetHeight
  node.style.height = `${node.scrollHeight}px`
}

function onAfterEnter(element: Element): void {
  const node = element as HTMLElement
  node.style.height = ''
  node.style.overflow = ''
}

function onLeave(element: Element): void {
  if (reduceMotion) return
  const node = element as HTMLElement
  node.style.height = `${node.scrollHeight}px`
  node.style.overflow = 'hidden'
  void node.offsetHeight
  node.style.height = '0px'
}

function onAfterLeave(element: Element): void {
  const node = element as HTMLElement
  node.style.height = ''
  node.style.overflow = ''
}
</script>

<template>
  <UiCard flush class="nd-card">
    <header class="nd-head">
      <button class="nd-toggle" type="button" :aria-expanded="expanded" :aria-controls="contentID" @click="emit('toggle')">
        <span class="nd-title">
          <span>{{ group.name }}</span>
          <span class="ui-tag nd-tag" :class="pinned ? 'ui-tag--warning' : 'ui-tag--unknown'">{{ label }}</span>
        </span>
        <span class="nd-sub">
          <template v-if="current.different">
            <span>TCP 走 <b>{{ current.tcpName }}</b>，UDP 走 <b>{{ current.udpName }}</b></span>
          </template>
          <template v-else>
            <b>{{ current.name }}</b><span v-if="current.latency">{{ current.latency }}</span>
          </template>
          <template v-for="(part, index) in statusParts" :key="index">
            <i aria-hidden="true">·</i><span>{{ part }}</span>
          </template>
        </span>
      </button>
      <div class="nd-act">
        <button v-if="pinned" class="ui-btn ui-btn--secondary nd-unpin" type="button" :disabled="busy" @click="emit('unpin')">取消固定</button>
        <button
          class="nd-chevron" type="button"
          :aria-label="expanded ? `收起 ${group.name}` : `展开 ${group.name}`"
          :aria-expanded="expanded" :aria-controls="contentID"
          @click="emit('toggle')"
        >
          <ChevronDown :size="16" aria-hidden="true" />
        </button>
      </div>
    </header>

    <Transition name="nd-collapse" @enter="onEnter" @after-enter="onAfterEnter" @leave="onLeave" @after-leave="onAfterLeave">
      <div v-if="expanded" :id="contentID" class="nd-body" :aria-busy="busy || probing ? 'true' : undefined">
        <div class="nd-bar">
          <div class="ui-input">
            <Search :size="16" aria-hidden="true" />
            <input v-model="query" type="text" placeholder="搜索节点" :aria-label="`搜索 ${group.name} 的节点`" />
            <button v-if="query" class="ui-input__affix" type="button" aria-label="清除搜索" @click="query = ''">
              <X :size="16" aria-hidden="true" />
            </button>
          </div>
          <UiTabs
            variant="segment" size="sm" :model-value="sortMode" :items="sortItems"
            :label="`${group.name} 排序方式`" @update:model-value="changeSort"
          />
          <button
            class="ui-btn ui-btn--secondary nd-probe" type="button"
            :disabled="probeDisabled" :aria-busy="probing || undefined"
            @click="startProbe"
          >{{ probeLabel }}</button>
        </div>

        <p v-if="error" class="nd-note nd-note--error" role="status">{{ error }}</p>
        <p v-else-if="probe?.error" class="nd-note nd-note--error" role="status">{{ probe.error }}</p>

        <div v-if="visibleNodes.length" class="nd-list">
          <button
            v-for="node in visibleNodes" :key="node.id"
            class="ui-node" type="button"
            :disabled="!selectable || busy" :aria-pressed="isSelected(node)" :title="nodeTitle(node)"
            @click="selectNode(node)"
          >
            <span class="ui-node__name">
              {{ node.name }}
              <Check v-if="isSelected(node)" :size="14" aria-hidden="true" />
              <span v-if="noUDP(node)" class="ui-tag ui-tag--unknown nd-tag">无 UDP</span>
            </span>
            <span class="ui-node__ms" :class="msClass(node)">{{ msText(node) }}</span>
          </button>
        </div>
        <p v-else class="nd-note">{{ query ? '没有匹配的节点' : '这个分组还没有节点' }}</p>
      </div>
    </Transition>
  </UiCard>
</template>
