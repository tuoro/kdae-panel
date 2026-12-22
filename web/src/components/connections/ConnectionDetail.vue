<script setup lang="ts">
import { computed } from 'vue'
import { TriangleAlert, X } from '@lucide/vue'
import type { ConnectionEntry } from '../../types/api'
import { connectionTimeText, formatConnectionBytes, formatConnectionRate } from '../../utils/connections'
import ConnectionDuration from './ConnectionDuration.vue'

const props = defineProps<{
  entry: ConnectionEntry
  /** 只有 dae API 才有连接状态、流量计数和断开按钮。 */
  api: boolean
  disconnecting?: boolean
  error?: string
}>()
const emit = defineEmits<{
  close: []
  'filter-client': [client: string]
  'filter-target': [target: string]
  disconnect: [id: string]
}>()

const title = computed(() => props.entry.host || '多个目标')
const ended = computed(() => props.entry.state === 'closed')
const meta = computed(() => {
  const parts = [props.entry.network.toUpperCase()]
  if (props.entry.client) parts.push(`来自 ${props.entry.client}`)
  if (props.entry.process) parts.push(props.entry.process)
  parts.push(`${connectionTimeText(props.entry.at)} 建立`)
  return parts.join(' · ')
})
const route = computed(() => {
  const { group, node } = props.entry
  if (node) return { primary: node, secondary: group ? `分组「${group}」` : '' }
  return { primary: group || '—', secondary: '' }
})
const traffic = computed(() => `↓ ${formatConnectionBytes(props.entry.download)}　↑ ${formatConnectionBytes(props.entry.upload)}`)
const currentRate = computed(() => `现在 ↓ ${formatConnectionRate(props.entry.downloadRate)}　↑ ${formatConnectionRate(props.entry.uploadRate)}`)
const targetText = computed(() => props.entry.host
  ? props.entry.address || props.entry.host
  : 'UDP 会话可以同时连多个地址')
</script>

<template>
  <section class="cn-detail" :aria-label="`连接详情：${title}`">
    <header class="cn-detail__head">
      <div class="cn-detail__titles">
        <h2 class="cn-detail__title">{{ title }}</h2>
        <p class="cn-detail__meta">{{ meta }}</p>
      </div>
      <span v-if="api" class="ui-tag" :class="{ 'ui-tag--ok': !ended }">{{ ended ? '已结束' : '进行中' }}</span>
      <button class="ui-icon-btn" type="button" aria-label="关闭详情" title="关闭详情（Esc）" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </header>

    <div class="cn-detail__facts">
      <div class="cn-detail__fact">
        <span class="ui-lbl">去向</span>
        <b>{{ route.primary }}</b>
        <small v-if="route.secondary">{{ route.secondary }}</small>
      </div>
      <div v-if="api" class="cn-detail__fact">
        <span class="ui-lbl">流量</span>
        <b>{{ traffic }}</b>
        <small v-if="!ended">{{ currentRate }}</small>
      </div>
      <div class="cn-detail__fact">
        <span class="ui-lbl">目标地址</span>
        <b :class="{ 'cn-detail__multi': !entry.host }">{{ targetText }}</b>
        <small v-if="api">
          {{ ended ? '持续 ' : '已持续 ' }}<ConnectionDuration :at="entry.at" :ended-at="entry.endedAt" />
        </small>
      </div>
    </div>

    <p v-if="error" class="ui-notice ui-notice--err cn-detail__error" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" /><span>{{ error }}</span>
    </p>

    <footer class="cn-acts">
      <button v-if="entry.client" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="emit('filter-client', entry.client)">只看这个客户端</button>
      <button v-if="entry.host" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="emit('filter-target', entry.host)">只看这个目标</button>
      <button
        v-if="api" class="ui-btn ui-btn--danger ui-btn--sm" type="button" :disabled="ended || disconnecting"
        @click="emit('disconnect', entry.id)"
      >{{ disconnecting ? '断开中…' : '断开连接' }}</button>
    </footer>
  </section>
</template>
