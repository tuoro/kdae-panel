<script setup lang="ts">
/** 订阅和手动节点的一行：名称、来源、用在哪些分组，数字靠右。 */
defineProps<{ name: string; changed: boolean; active: boolean; use: string }>()
</script>

<template>
  <button class="cf-row nr" :class="{ on: active }" type="button">
    <span class="cf-main"><b>{{ name || '没有名称' }}</b><i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" /></span>
    <span class="nr-mid"><slot /></span>
    <small class="nr-use">{{ use }}</small>
    <span class="nr-end"><slot name="end" /></span>
    <small v-if="$slots.time" class="nr-end nr-time"><slot name="time" /></small>
  </button>
</template>
