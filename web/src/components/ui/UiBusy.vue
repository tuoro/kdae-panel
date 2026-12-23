<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { formatElapsedSeconds } from '../../utils/format'

// 转圈 + 文字；给了开始时间就再写已用多久。跳动的时间对读屏隐藏，不会每秒念一遍。
const props = defineProps<{ text: string; startedAt?: string }>()
const now = ref(Date.now())
const timer = setInterval(() => { now.value = Date.now() }, 1000)
onBeforeUnmount(() => clearInterval(timer))
const elapsed = computed(() => props.startedAt
  ? `，已用 ${formatElapsedSeconds(Math.max(0, Math.floor((now.value - Date.parse(props.startedAt)) / 1000)))}` : '')
</script>

<template>
  <span class="ui-busy" role="status">
    <span class="ui-spin" aria-hidden="true" />
    <span>{{ text }}<span aria-hidden="true">{{ elapsed }}</span></span>
  </span>
</template>

<style scoped>
.ui-busy { display: inline-flex; align-items: center; gap: var(--s-2); color: var(--l-ink); font-size: var(--t-3); }
</style>
