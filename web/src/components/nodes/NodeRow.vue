<script setup lang="ts">
withDefaults(defineProps<{ name: string; changed?: boolean; active?: boolean; disabled?: boolean }>(), {
  changed: false, active: false, disabled: false,
})
const emit = defineEmits<{ open: [] }>()
</script>

<template>
  <button class="cf-row nr" :class="{ on: active }" type="button" :disabled="disabled" @click="emit('open')">
    <span class="cf-main">
      <b>{{ name || '没有名称' }}</b>
      <i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" />
    </span>
    <span class="mid"><slot /></span>
    <span class="r"><slot name="meta" /></span>
    <small class="r r2"><slot name="sub" /></small>
  </button>
</template>
