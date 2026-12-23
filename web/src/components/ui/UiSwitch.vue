<script setup lang="ts">
withDefaults(defineProps<{ modelValue: boolean; label?: string }>(), { label: '开关' })
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <label class="ui-switch">
    <input type="checkbox" role="switch" :checked="modelValue" :aria-label="label" @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)">
    <i aria-hidden="true" />
  </label>
</template>
