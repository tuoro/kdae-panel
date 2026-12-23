<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import UiNewItemsBanner from '../ui/UiNewItemsBanner.vue'
import type { DNSRecord } from '../../types/api'
import { formatLogTime } from '../../utils/logs'
import { dnsResult, dnsSource } from '../../utils/dnsLog'

const props = defineProps<{
  rows: readonly DNSRecord[]
  selectedId?: string
  hasNew: boolean
  newCount: number
  names: ReadonlyMap<string, string>
}>()
const emit = defineEmits<{
  select: [row: DNSRecord]
  'load-more': []
  'show-latest': []
}>()
const atTop = defineModel<boolean>('atTop', { default: true })
const list = ref<HTMLDivElement | null>(null)

const display = computed(() => props.rows.map((row) => ({
  row,
  result: dnsResult(row),
  source: dnsSource(row, props.names),
  time: formatLogTime(row.at, new Date(row.at)),
})))

function elapsedText(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} 秒` : `${Math.round(ms)} ms`
}

function onScroll(): void {
  const el = list.value
  if (!el) return
  atTop.value = el.scrollTop <= 4
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= 400) emit('load-more')
}

watch(atTop, (top) => {
  if (top && list.value) list.value.scrollTop = 0
})
</script>

<template>
  <div ref="list" class="cn-list" @scroll="onScroll">
    <UiNewItemsBanner v-if="hasNew" :label="`新增 ${newCount} 条`" @show="emit('show-latest')" />
    <div class="cn-head" aria-hidden="true">
      <span>时间</span><span>域名</span><span>类型</span><span>客户端</span><span>结果</span><span>来源</span><span>耗时</span>
    </div>
    <button
      v-for="item in display" :key="item.row.id" class="cn-row" :class="{ on: item.row.id === selectedId }" type="button"
      @click="emit('select', item.row)"
    >
      <span class="ql-time">{{ item.time }}</span>
      <span class="ql-name">{{ item.row.name }}<i>{{ item.row.type }}</i></span>
      <span class="ql-type">{{ item.row.type }}</span>
      <span class="ql-client">{{ item.row.client || '—' }}</span>
      <span class="ql-ans" :class="item.result.tone">{{ item.result.text }}</span>
      <span class="ql-src">{{ item.source }}</span>
      <span class="ql-end">{{ elapsedText(item.row.elapsedMs) }}</span>
    </button>
  </div>
</template>
