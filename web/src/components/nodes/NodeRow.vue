<script setup lang="ts">
/** 订阅和手动节点的一行：名称、中间、右边和右下的小字。 */
defineProps<{ name: string; changed: boolean; active: boolean }>()
</script>

<template>
  <button class="cf-row nr" :class="{ on: active }" type="button">
    <span class="cf-main"><b>{{ name || '没有名称' }}</b><i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" /></span>
    <span class="nr-mid"><slot /></span>
    <span class="nr-end"><slot name="end" /></span>
    <small class="nr-end"><slot name="note" /></small>
  </button>
</template>
