<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { X } from '@lucide/vue'
import type { DNSRecord } from '../../types/api'
import { dnsResult, dnsSource } from '../../utils/dnsLog'
import { formatLogTime } from '../../utils/logs'

const props = defineProps<{
  record: DNSRecord
  names: ReadonlyMap<string, string>
}>()
const emit = defineEmits<{
  close: []
  filter: [patch: { client?: string; domain?: string }]
  resolve: []
}>()

const result = computed(() => dnsResult(props.record))
const source = computed(() => dnsSource(props.record, props.names))
const sameType = computed(() => props.record.answers.filter((answer) => answer.type.toUpperCase() === props.record.type.toUpperCase()))
const first = computed(() => sameType.value[0]?.data ?? result.value.text)
const rest = computed(() => sameType.value.slice(1).map(({ data }) => data).join('、'))
const cnames = computed(() => props.record.answers.filter(({ type }) => type.toUpperCase() === 'CNAME').map(({ data }) => data))
const ttl = computed(() => props.record.answers.length ? Math.min(...props.record.answers.map(({ ttl }) => ttl)) : null)
const ttlText = computed(() => ttl.value === null ? '' : `${props.record.cached ? '缓存还剩' : '缓存'} ${ttl.value} 秒`)
const meta = computed(() => [
  props.record.type,
  `来自 ${props.record.client || '—'}`,
  formatLogTime(props.record.at, new Date(props.record.at)),
].join(' · '))

function elapsedText(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} 秒` : `${Math.round(ms)} ms`
}
</script>

<template>
  <section class="cn-detail" :aria-label="`查询详情：${record.name}`">
    <header class="cn-detail__head">
      <div class="cn-detail__titles">
        <h2 class="cn-detail__title">{{ record.name }}</h2>
        <p class="cn-detail__meta">{{ meta }}</p>
      </div>
      <button class="ui-icon-btn" type="button" aria-label="关闭详情" title="关闭详情（Esc）" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </header>
    <div class="cn-detail__facts">
      <div class="cn-detail__fact">
        <span class="ui-lbl">结果</span>
        <b>{{ first }}</b>
        <small v-if="rest">{{ rest }}</small>
        <small v-for="name in cnames" :key="name">经过 {{ name }}</small>
      </div>
      <div class="cn-detail__fact">
        <span class="ui-lbl">来源</span>
        <b>{{ source }}</b>
        <small v-if="record.upstream">{{ record.upstream }}</small>
      </div>
      <div class="cn-detail__fact">
        <span class="ui-lbl">耗时</span>
        <b>{{ elapsedText(record.elapsedMs) }}</b>
        <small v-if="ttlText">{{ ttlText }}</small>
      </div>
    </div>
    <footer class="cn-acts">
      <button v-if="record.client" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="emit('filter', { client: record.client })">只看这个客户端</button>
      <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="emit('filter', { domain: record.name })">只看这个域名</button>
      <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="emit('resolve')">解析测试</button>
      <RouterLink class="ui-btn ui-btn--text ui-btn--sm" :to="{ path: '/rules', query: { test: record.name } }">规则测试</RouterLink>
    </footer>
  </section>
</template>
