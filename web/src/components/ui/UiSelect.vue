<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。输入框外框包原生 select，系统弹层与手机滚轮选择器保留，高度和输入框一致。
import { ChevronDown } from '@lucide/vue'

export interface UiSelectOption {
  value: string
  label: string
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  modelValue?: string
  options: readonly UiSelectOption[]
  label: string
  size?: 'md' | 'sm'
  disabled?: boolean
  invalid?: boolean
}>(), { size: 'md', disabled: false, invalid: false })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onChange(event: Event): void {
  const select = event.target as HTMLSelectElement
  const value = select.value
  emit('update:modelValue', value)
  // 真正受控：先发事件，再把原生值放回当前 prop；确认后 prop 更新，选择才会变。
  select.value = props.modelValue ?? ''
}
</script>

<template>
  <label class="ui-input ui-select" :class="{ 'ui-input--sm': size === 'sm' }">
    <select :value="modelValue ?? ''" :aria-label="label" :disabled="disabled" :aria-invalid="invalid || undefined" @change="onChange">
      <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">{{ option.label }}</option>
    </select>
    <ChevronDown :size="size === 'sm' ? 14 : 16" aria-hidden="true" />
  </label>
</template>
