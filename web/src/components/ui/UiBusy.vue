<script setup lang="ts">
import { computed } from 'vue'
import { useElapsedSeconds } from '../../composables/useElapsedSeconds'

// 转圈 + 文字；给了 startedAt 就再写出「，已用 N 秒」。
// 秒数每秒会变，但它在 aria-hidden 的可见文字里；role=status 里给读屏的只有不含秒数的静态文字，
// 所以读屏不会每秒念一遍（任务文字变化时才更新）。
const props = defineProps<{ text: string; startedAt?: number }>()
const seconds = useElapsedSeconds(() => props.startedAt)
const visibleText = computed(() =>
  seconds.value === undefined ? props.text : `${props.text}，已用 ${seconds.value} 秒`)
</script>

<template>
  <span class="ui-busy" role="status">
    <span class="ui-spin" aria-hidden="true"></span>
    <span class="ui-busy__visible" aria-hidden="true">{{ visibleText }}</span>
    <span class="visually-hidden">{{ text }}</span>
  </span>
</template>

<style scoped>
.ui-busy { display: inline-flex; align-items: center; gap: var(--s-2); min-width: 0; color: var(--l-ink); font-size: var(--t-3); line-height: var(--lh-base); }
.ui-busy__visible { min-width: 0; }
</style>
