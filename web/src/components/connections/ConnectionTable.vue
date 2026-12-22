<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { ConnectionEntry } from '../../types/api'
import {
  connectionMobileFast,
  connectionTargetText,
  connectionTimeText,
  formatConnectionBytes,
  formatConnectionRate,
  type ConnectionState,
} from '../../utils/connections'
import ConnectionDuration from './ConnectionDuration.vue'

const props = defineProps<{
  rows: ConnectionEntry[]
  source: 'api' | 'log'
  state: ConnectionState
  selectedId: string | null
  matched: number
  limit: number
}>()
const emit = defineEmits<{
  select: [row: ConnectionEntry]
  scroll: [state: { atTop: boolean; nearBottom: boolean }]
  'load-more': []
}>()

const list = ref<HTMLDivElement | null>(null)
const isApi = computed(() => props.source === 'api')
const isLive = computed(() => isApi.value && props.state === 'active')
const isDone = computed(() => isApi.value && props.state === 'closed')
const mode = computed(() => !isApi.value ? 'log' : isLive.value ? 'live' : 'done')

function metrics(): { atTop: boolean; nearBottom: boolean } {
  const el = list.value
  if (!el) return { atTop: true, nearBottom: false }
  return {
    atTop: el.scrollTop <= 4,
    nearBottom: el.scrollHeight - el.scrollTop - el.clientHeight <= 400,
  }
}

function onScroll(): void {
  const next = metrics()
  emit('scroll', next)
  if (next.nearBottom) emit('load-more')
}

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

function scrollToTop(): void {
  if (list.value) list.value.scrollTop = 0
  emit('scroll', { atTop: true, nearBottom: false })
}

onMounted(() => emit('scroll', metrics()))
watch(() => [props.rows.length, props.matched, props.limit], async () => {
  await nextTick()
  const next = metrics()
  emit('scroll', next)
  if (next.nearBottom) emit('load-more')
})
defineExpose({ scrollToTop })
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

    <slot name="empty" />

    <button
      v-for="(row, index) in rows" :key="row.id" type="button" class="cn-row" :class="[`cn--${mode}`, { on: selectedId === row.id, 'is-has-down': row.download !== undefined }]"
      :aria-current="selectedId === row.id ? 'true' : undefined" :title="connectionTargetText(row)"
      v-memo="[mode, row.id, row.at, row.endedAt, row.network, row.client, row.host, row.port, row.group, row.node, row.upload, row.download, row.uploadRate, row.downloadRate, selectedId === row.id]"
      @click="select(row)" @keydown.down.prevent="move(index, 1)" @keydown.up.prevent="move(index, -1)"
    >
      <span v-if="!isApi" class="cn-time">{{ connectionTimeText(row.at) }}</span>
      <span class="cn-t" :class="{ 'cn-0': !row.host }">{{ row.host || '多个目标' }}<span v-if="row.host && row.port !== undefined && row.port !== 443" class="cn-port">:{{ row.port }}</span></span>
      <span class="cn-meta">
        <span class="cn-client">{{ row.client || '—' }}</span>
        <span v-if="row.group || row.node" class="cn-dot">·</span>
        <span class="cn-route" :class="{ 'cn-0': !row.group && !row.node }"><template v-if="row.group">{{ row.group }}<template v-if="row.node"> · </template></template><span v-if="row.node" class="cn-node">{{ row.node }}</span><template v-if="!row.group && !row.node">—</template></span>
      </span>
      <span class="cn-proto cn-p">{{ row.network.toUpperCase() }}</span>
      <template v-if="isLive">
        <span class="cn-rate cn-rate-d cn-r" :class="{ 'cn-0': row.downloadRate === undefined || row.downloadRate === 0 }">{{ formatConnectionRate(row.downloadRate) }}</span>
        <span class="cn-rate cn-rate-u cn-r cn-u" :class="{ 'cn-0': row.uploadRate === undefined || row.uploadRate === 0 }">{{ formatConnectionRate(row.uploadRate) }}</span>
        <span class="cn-down cn-r" :class="{ 'cn-0': row.download === undefined }">{{ formatConnectionBytes(row.download) }}</span>
        <span class="cn-up cn-r cn-u" :class="{ 'cn-0': row.upload === undefined }">{{ formatConnectionBytes(row.upload) }}</span>
        <span class="cn-duration cn-r"><ConnectionDuration :at="row.at" :ended-at="row.endedAt" /></span>
        <span class="cn-fast" :class="{ 'cn-0': connectionMobileFast(row).muted }">{{ connectionMobileFast(row).text }}</span>
      </template>
      <template v-if="isDone">
        <span class="cn-duration cn-r"><ConnectionDuration :at="row.at" :ended-at="row.endedAt || row.at" /></span>
        <span class="cn-ended cn-r">{{ connectionTimeText(row.endedAt || row.at) }}</span>
      </template>
    </button>
  </div>
</template>
