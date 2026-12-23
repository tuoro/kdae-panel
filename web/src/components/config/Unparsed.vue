<script setup lang="ts">
import { useOpenSource } from '../../composables/useOpenSource'

/** 列表下面：表单读不懂的行，去原文里改。 */
defineProps<{ lines: readonly number[] }>()
const openSource = useOpenSource()
</script>

<template>
  <p v-if="lines.length" class="cf-none">
    还有 {{ lines.length }} 行无法在这里编辑
    <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openSource(lines[0]!)">编辑原文</button>
  </p>
</template>
