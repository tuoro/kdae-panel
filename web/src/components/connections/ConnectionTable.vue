<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import UiNewItemsBanner from '../ui/UiNewItemsBanner.vue'
import type { ConnectionEntry } from '../../types/api'
import { formatMetric } from '../../utils/format'
import { formatLogTime } from '../../utils/logs'
import { connectionDurationText, connectionFast, connectionRate, connectionTarget } from '../../utils/connections'

const props = defineProps<{
  rows: ConnectionEntry[]
  /** 进行中、最近结束，或来自日志（没有状态和流量）。 */
  mode: 'live' | 'done' | 'log'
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
function onScroll(): void {
  const el = list.value
  if (!el) return
  atTop.value = el.scrollTop <= 4
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 400) emit('load-more')
}

watch(atTop, (top) => {
  if (top && list.value) list.value.scrollTop = 0
})

// 关掉详情后，焦点回到刚才那一行。
watch(() => props.selectedId, (id, previous) => {
  if (!id && previous) list.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(previous)}"]`)?.focus({ preventScroll: true })
})

// 只列最近 15 分钟的，不写日期。
const clock = (at: string) => formatLogTime(at, new Date(at))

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
    <div class="cn-head" aria-hidden="true">
      <span v-if="mode === 'log'" class="cn-time">时间</span>
      <span class="cn-t">目标</span>
      <span class="cn-client">客户端</span>
      <span class="cn-proto">协议</span>
      <span class="cn-route">去向</span>
      <template v-if="mode === 'live'">
        <span class="cn-rate cn-rate-d cn-r">下载速度</span>
        <span class="cn-rate cn-rate-u cn-r cn-u">上传速度</span>
        <span class="cn-down cn-r">已下载</span>
        <span class="cn-up cn-r cn-u">已上传</span>
        <span class="cn-duration cn-r">时长</span>
      </template>
      <template v-if="mode === 'done'">
        <span class="cn-duration cn-r">时长</span>
        <span class="cn-ended cn-r">结束于</span>
      </template>
    </div>

    <UiNewItemsBanner v-if="hasNew" label="列表有更新" @show="emit('show-latest')" />

    <button
      v-for="(row, index) in rows" :key="row.id" type="button" class="cn-row" :class="{ on: selectedId === row.id }"
      :data-id="row.id" :aria-current="selectedId === row.id ? 'true' : undefined" :title="connectionTarget(row).join('')"
      @click="emit('select', row)" @keydown.down.prevent="move(index, 1)" @keydown.up.prevent="move(index, -1)"
    >
      <span v-if="mode === 'log'" class="cn-time">{{ clock(row.at) }}</span>
      <span class="cn-t" :class="{ 'cn-0': !row.host }">{{ connectionTarget(row)[0] }}<span class="cn-port">{{ connectionTarget(row)[1] }}</span></span>
      <span class="cn-client">{{ row.client }}</span>
      <span class="cn-proto cn-p">{{ row.network.toUpperCase() }}</span>
      <span class="cn-route">{{ row.group || '—' }}<span v-if="row.node" class="cn-node"> · {{ row.node }}</span></span>
      <template v-if="mode === 'live'">
        <span class="cn-rate cn-rate-d cn-r" :class="{ 'cn-0': !row.downloadRate }">{{ connectionRate(row.downloadRate) }}</span>
        <span class="cn-rate cn-rate-u cn-r cn-u" :class="{ 'cn-0': !row.uploadRate }">{{ connectionRate(row.uploadRate) }}</span>
        <span class="cn-down cn-r" :class="{ 'cn-0': row.download === undefined }">{{ formatMetric(row.download) }}</span>
        <span class="cn-up cn-r cn-u" :class="{ 'cn-0': row.upload === undefined }">{{ formatMetric(row.upload) }}</span>
        <span class="cn-duration cn-r">{{ connectionDurationText(row.at, row.endedAt, now) }}</span>
        <span class="cn-fast" :class="{ 'cn-0': !row.uploadRate && !row.downloadRate }">{{ connectionFast(row) }}</span>
      </template>
      <template v-if="mode === 'done'">
        <span class="cn-duration cn-r">{{ connectionDurationText(row.at, row.endedAt || row.at, now) }}</span>
        <span class="cn-ended cn-r">{{ clock(row.endedAt || row.at) }}</span>
      </template>
    </button>
  </div>
</template>
