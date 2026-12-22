<script setup lang="ts">
// 事实行：一份 DOM；桌面标签在上值在下，手机保留可选 lead 并用「·」分隔。
export interface UiFact {
  label: string
  value: string
  dot?: 'ok' | 'warn' | 'err' | 'off'
  lead?: string
  /** 手机上接在值后面的单位；桌面仍用 label + value。 */
  tail?: string
  /** 手机上隐藏这一项（例如连接页的最近 15 分钟计数）。 */
  hideMobile?: boolean
}

defineProps<{ facts: readonly UiFact[] }>()
</script>

<template>
  <div class="ui-facts">
    <div v-for="(fact, index) in facts" :key="`${fact.label}-${index}`" class="ui-fact" :class="{ 'ui-fact--hide-mobile': fact.hideMobile }">
      <span class="ui-lbl">{{ fact.label }}</span>
      <span v-if="fact.lead" class="ui-fact__lead">{{ fact.lead }}</span>
      <b><i v-if="fact.dot" class="ui-dot" :class="`ui-dot--${fact.dot}`" aria-hidden="true" />{{ fact.value }}</b>
      <span v-if="fact.tail" class="ui-fact__tail">{{ fact.tail }}</span>
    </div>
  </div>
</template>
