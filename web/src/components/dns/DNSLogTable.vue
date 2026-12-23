<script setup lang="ts">
import { computed } from 'vue'
import UiNewItemsBanner from '../ui/UiNewItemsBanner.vue'
import type { DNSRecord } from '../../types/api'
import { formatLogTime } from '../../utils/logs'
import { dnsResult, dnsSource } from '../../utils/dnsLog'
import { formatElapsedMs } from '../../utils/format'
import { useListNavigation } from '../../composables/useListNavigation'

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
const { list, onScroll, move } = useListNavigation({
  rows: () => props.rows,
  selectedId: () => props.selectedId,
  atTop,
  onSelect: (row) => emit('select', row),
  onLoadMore: () => emit('load-more'),
})

const display = computed(() => props.rows.map((row) => {
  const source = dnsSource(row, props.names)
  return {
    row,
    result: dnsResult(row),
    source,
    dim: source === '缓存' || source === '规则',
    time: formatLogTime(row.at, new Date(row.at)),
  }
}))
</script>

<template>
  <div ref="list" class="cn-list" @scroll="onScroll">
    <UiNewItemsBanner v-if="hasNew" :label="`新增 ${newCount} 条`" @show="emit('show-latest')" />
    <div class="cn-head" aria-hidden="true">
      <span>时间</span><span>域名</span><span>类型</span><span>客户端</span><span>结果</span><span>来源</span><span class="ql-end">耗时</span>
    </div>
    <button
      v-for="(item, index) in display" :key="item.row.id" class="cn-row" :class="{ on: item.row.id === selectedId }" type="button"
      :data-id="item.row.id" :aria-current="item.row.id === selectedId ? 'true' : undefined"
      @click="emit('select', item.row)" @keydown.down.prevent="move(index, 1)" @keydown.up.prevent="move(index, -1)"
    >
      <span class="ql-time">{{ item.time }}</span>
      <span class="ql-name">{{ item.row.name }}<i>{{ item.row.type }}</i></span>
      <span class="ql-type">{{ item.row.type }}</span>
      <span class="ql-client">{{ item.row.client || '—' }}</span>
      <span class="ql-ans" :class="item.result.tone">{{ item.result.text }}</span>
      <span class="ql-src" :class="{ dim: item.dim }">{{ item.source }}</span>
      <span class="ql-end">{{ formatElapsedMs(item.row.elapsedMs) }}</span>
    </button>
  </div>
</template>
