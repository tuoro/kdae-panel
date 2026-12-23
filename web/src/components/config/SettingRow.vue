<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Plus, Undo2 } from '@lucide/vue'
import UiChip from '../ui/UiChip.vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSelect, { type UiSelectOption } from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'
import type { NetworkInterface } from '../../types/api'
import {
  joinInterfaceValues,
  resolveInterfaceSelection,
  splitInterfaceValue,
  type GlobalField,
} from '../../utils/global'

const props = defineProps<{
  field: GlobalField
  value: string | null
  defaultValue?: string
  written: boolean
  special?: boolean
  unsupported?: boolean
  legacy?: boolean
  changed?: boolean
  line?: number
  interfaces?: NetworkInterface[]
  description?: string
  showKey?: boolean
}>()
const emit = defineEmits<{ update: [value: string | null]; 'go-raw': [line: number] }>()
const error = ref('')
const textValue = ref(props.value ?? '')
const customOpen = ref(false)
const customText = ref('')
const customInput = ref<HTMLInputElement | null>(null)

const effectiveValue = computed(() => props.value ?? props.defaultValue ?? '')
const switchChecked = computed(() => props.value !== null ? props.value === 'true' : props.defaultValue === 'true')
const showReset = computed(() => props.written && !props.special && !props.unsupported && !props.legacy && props.field.kind !== 'interface')
const showDefault = computed(() => !props.written && !props.special && !props.unsupported && !props.legacy)
const placeholder = computed(() => props.field.key === 'bootstrap_resolver' ? '不填就用内置的' : props.defaultValue ?? '')
const selectValue = computed(() => effectiveValue.value)
const selectOptions = computed<UiSelectOption[]>(() => {
  const options = (props.field.options ?? []).map((option) => ({ value: option.value, label: option.value }))
  if (selectValue.value && !options.some((option) => option.value === selectValue.value)) options.push({ value: selectValue.value, label: selectValue.value })
  return options
})
const interfaceValues = computed(() => splitInterfaceValue(props.value))
const interfaceMenuItems = computed<UiMenuItem[]>(() => {
  const items: UiMenuItem[] = props.field.key === 'wan_interface' ? [{ value: 'auto', label: '自动识别' }] : []
  for (const network of props.interfaces ?? []) {
    items.push({ value: network.name, label: network.name, description: network.addresses?.join(' · ') || undefined })
  }
  items.push({ value: '__custom__', label: '输入接口名' })
  return items
})

watch([() => props.value, () => props.field.key], () => {
  textValue.value = props.value ?? ''
  error.value = ''
})

function onTextChange(): void {
  const text = textValue.value.trim()
  if (text === '' && props.field.key === 'bootstrap_resolver') {
    error.value = ''
    emit('update', null)
    return
  }
  const reason = text === '' ? `${props.field.label}不能为空` : (props.field.check?.(text) ?? '')
  if (reason) {
    error.value = `没有写进配置：${reason}`
    return
  }
  error.value = ''
  textValue.value = text
  emit('update', text)
}

function onSelect(value: string): void {
  error.value = ''
  emit('update', value)
}

function onSwitch(value: boolean): void {
  error.value = ''
  emit('update', value ? 'true' : 'false')
}

function interfaceLabel(item: string): string {
  return props.field.key === 'wan_interface' && item === 'auto' ? '自动识别' : item
}

function removeInterface(item: string): void {
  error.value = ''
  emit('update', joinInterfaceValues(interfaceValues.value.filter((value) => value !== item)))
}

function addInterface(value: string): void {
  const next = resolveInterfaceSelection(props.field.key, props.value, value)
  if (next !== props.value) emit('update', next)
}

function cancelCustom(): void {
  customOpen.value = false
  customText.value = ''
}

function onInterfaceMenu(value: string): void {
  if (value !== '__custom__') {
    error.value = ''
    addInterface(value)
    return
  }
  customOpen.value = true
  customText.value = ''
  error.value = ''
  void nextTick(() => customInput.value?.focus())
}

function addCustom(): void {
  const name = customText.value.trim()
  if (!name) {
    cancelCustom()
    return
  }
  if (/[\s,{}:]/.test(name)) {
    error.value = '没有写进配置：接口名不能包含空格、逗号、冒号或花括号'
    return
  }
  error.value = ''
  addInterface(name)
  cancelCustom()
}

function goRaw(): void {
  emit('go-raw', props.line ?? 1)
}
</script>

<template>
  <div class="ui-setrow set-row" :class="{ 'ui-setrow--toggle': field.kind === 'switch' }">
    <div class="ui-setrow__label">
      <span>{{ field.label }}<i v-if="changed" class="ui-dot ui-dot--ink" aria-label="已修改" /></span>
      <small>{{ description ?? field.description }}</small>
      <code v-if="showKey" class="set-key">{{ field.key }}</code>
    </div>
    <div class="ui-setrow__control">
      <div class="ui-setrow__line">
        <template v-if="special">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="goRaw">去原文改</button>
        </template>
        <template v-else-if="unsupported || legacy">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="emit('update', null)">去掉</button>
        </template>
        <template v-else-if="field.kind === 'interface'">
          <div class="set-chips">
            <UiChip v-for="item in interfaceValues" :key="item" :label="interfaceLabel(item)" remove-label="去掉" @remove="removeInterface(item)" />
            <span v-if="customOpen" class="ui-input set-custom-box">
              <input ref="customInput" v-model="customText" type="text" placeholder="接口名" aria-label="接口名" @keydown.enter.prevent="addCustom" @keydown.esc.prevent="cancelCustom" @blur="cancelCustom">
            </span>
            <UiMenu v-else :items="interfaceMenuItems" :label="`添加${field.label}`" trigger-class="ui-btn ui-btn--text ui-btn--sm set-add" @select="onInterfaceMenu">
              <Plus :size="14" aria-hidden="true" /><span>添加</span>
            </UiMenu>
          </div>
        </template>
        <template v-else-if="field.kind === 'switch'">
          <UiSwitch :model-value="switchChecked" :label="field.label" @update:model-value="onSwitch" />
        </template>
        <template v-else-if="field.kind === 'select'">
          <UiSelect :model-value="selectValue" :options="selectOptions" :label="field.label" :invalid="Boolean(error)" @update:model-value="onSelect" />
        </template>
        <template v-else>
          <label class="ui-input set-input" :class="{ 'set-input--short': field.numeric || field.key === 'check_interval' || field.key === 'check_tolerance' }">
            <input v-model="textValue" :placeholder="placeholder" :inputmode="field.numeric ? 'numeric' : undefined" :aria-label="field.label" :aria-invalid="error ? true : undefined" autocomplete="off" spellcheck="false" @change="onTextChange">
          </label>
        </template>
        <button v-if="showReset" class="ui-icon-btn ui-icon-btn--sm set-reset" type="button" aria-label="恢复默认" title="恢复默认" @click="emit('update', null)">
          <Undo2 :size="14" aria-hidden="true" />
        </button>
        <small v-else-if="showDefault" class="set-default">默认</small>
      </div>
      <p v-if="error" class="ui-field-error" role="alert">{{ error }}</p>
    </div>
  </div>
</template>
