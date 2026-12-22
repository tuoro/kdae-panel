<script setup lang="ts">
// 事实行：一份 DOM，桌面标签在上、值在下；手机排成一行用「·」隔开。
export interface UiFact {
  label: string
  value: string
  dot?: 'ok' | 'warn' | 'err' | 'off'
}
defineProps<{ facts: readonly UiFact[] }>()
</script>

<template>
  <div class="ui-facts">
    <div v-for="(fact, index) in facts" :key="`${fact.label}-${index}`" class="ui-fact">
      <span class="ui-lbl">{{ fact.label }}</span>
      <b><i v-if="fact.dot" class="ui-dot" :class="fact.dot === 'ok' ? 'ui-dot--ok' : `ui-dot--${fact.dot}`" aria-hidden="true" />{{ fact.value }}</b>
    </div>
  </div>
</template>
