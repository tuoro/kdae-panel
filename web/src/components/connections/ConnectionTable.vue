<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import UiNewItemsBanner from '../ui/UiNewItemsBanner.vue'
import type { ConnectionEntry } from '../../types/api'
import { formatMetric } from '../../utils/format'
import { formatLogTime } from '../../utils/logs'
import {
  connectionDurationText,
  connectionMobileFast,
  connectionRate,
  connectionTargetHost,
  connectionTargetText,
  type ConnectionState,
} from '../../utils/connections'

const props = defineProps<{
  rows: ConnectionEntry[]
  source: 'api' | 'log'
  state: ConnectionState
  selectedId?: string
  now: number
  hasNew: boolean
}>()
const emit = defineEmits<{
  select: [row: ConnectionEntry]
  'load-more': []
  'show-latest': []
}>()
const atTop = defineModel<boolean>('atTop', { default: true })
const list = ref<HTMLDivElement | null>(null)
const isApi = computed(() => props.source === 'api')
const isLive = computed(() => isApi.value && props.state === 'active')
const isDone = computed(() => isApi.value && props.state === 'closed')
const mode = computed(() => !isApi.value ? 'log' : isLive.value ? 'live' : 'done')

function onScroll(): void {
  const el = list.value
  if (!el) return
  atTop.value = el.scrollTop <= 4
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 400) emit('load-more')
}

watch(atTop, (top) => {
  if (top && list.value) list.value.scrollTop = 0
})

let lastSelectedId = props.selectedId
watch(() => props.selectedId, (id) => {
  const previous = lastSelectedId
  lastSelectedId = id
  if (id || !previous) return
  void nextTick(() => {
    const buttons = list.value?.querySelectorAll<HTMLButtonElement>('.cn-row')
    for (const button of buttons ?? []) if (button.dataset.id === previous) button.focus()
  })
})

function select(row: ConnectionEntry): void {
  emit('select', row)
}

function move(index: number, delta: number): void {
  const next = props.rows[index + delta]
  if (!next) return
  emit('select', next)
  void nextTick(() => {
    const buttons = list.value?.querySelectorAll<HTMLButtonElement>('.cn-row')
    buttons?.[index + delta]?.focus()
  })
}
</script>

<template>
  <div ref="list" class="cn-list" @scroll.passive="onScroll">
    <div class="cn-head" :class="`cn--${mode}`" aria-hidden="true">
      <span v-if="!isApi" class="cn-time">时间</span>
      <span class="cn-t">目标</span>
      <span class="cn-client">客户端</span>
      <span class="cn-proto">协议</span>
      <span class="cn-route">去向</span>
      <template v-if="isLive">
        <span class="cn-rate cn-rate-d cn-r">下载速度</span>
        <span class="cn-rate cn-rate-u cn-r cn-u">上传速度</span>
        <span class="cn-down cn-r">已下载</span>
        <span class="cn-up cn-r cn-u">已上传</span>
        <span class="cn-duration cn-r">时长</span>
      </template>
      <template v-if="isDone">
        <span class="cn-duration cn-r">时长</span>
        <span class="cn-ended cn-r">结束于</span>
      </template>
    </div>

    <UiNewItemsBanner v-if="hasNew" label="列表有更新" @show="emit('show-latest')" />

    <button
      v-for="(row, index) in rows" :key="row.id" type="button" class="cn-row" :class="[`cn--${mode}`, { on: selectedId === row.id }]"
      :data-id="row.id" :aria-current="selectedId === row.id ? 'true' : undefined" :title="connectionTargetText(row)"
      @click="select(row)" @keydown.down.prevent="move(index, 1)" @keydown.up.prevent="move(index, -1)"
    >
      <span v-if="!isApi" class="cn-time">{{ formatLogTime(row.at, new Date(now)) }}</span>
      <span class="cn-t" :class="{ 'cn-0': !row.host }">{{ row.host ? connectionTargetHost(row) : '多个目标' }}<span v-if="row.host && row.port !== undefined && row.port !== 443" class="cn-port">:{{ row.port }}</span></span>
      <span class="cn-client">{{ row.client || '—' }}</span>
      <span class="cn-proto cn-p">{{ row.network.toUpperCase() }}</span>
      <span class="cn-route" :class="{ 'cn-0': !row.group && !row.node }"><template v-if="row.group">{{ row.group }}<template v-if="row.node"> · </template></template><span v-if="row.node" class="cn-node">{{ row.node }}</span><template v-if="!row.group && !row.node">—</template></span>
      <template v-if="isLive">
        <span class="cn-rate cn-rate-d cn-r" :class="{ 'cn-0': row.downloadRate === undefined || row.downloadRate === 0 }">{{ connectionRate(row.downloadRate) }}</span>
        <span class="cn-rate cn-rate-u cn-r cn-u" :class="{ 'cn-0': row.uploadRate === undefined || row.uploadRate === 0 }">{{ connectionRate(row.uploadRate) }}</span>
        <span class="cn-down cn-r" :class="{ 'cn-0': row.download === undefined }">{{ formatMetric(row.download) }}</span>
        <span class="cn-up cn-r cn-u" :class="{ 'cn-0': row.upload === undefined }">{{ formatMetric(row.upload) }}</span>
        <span class="cn-duration cn-r">{{ connectionDurationText(row.at, row.endedAt, now) }}</span>
        <span class="cn-fast" :class="{ 'cn-0': connectionMobileFast(row).muted }">{{ connectionMobileFast(row).text }}</span>
      </template>
      <template v-if="isDone">
        <span class="cn-duration cn-r">{{ connectionDurationText(row.at, row.endedAt || row.at, now) }}</span>
        <span class="cn-ended cn-r">{{ formatLogTime(row.endedAt || row.at, new Date(now)) }}</span>
      </template>
    </button>
  </div>
</template>
