<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Plus, Undo2 } from '@lucide/vue'
import UiChip from '../ui/UiChip.vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSelect from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'
import type { NetworkInterface } from '../../types/api'
import type { SettingField, SettingItem } from '../../utils/settings'

const props = defineProps<{
  field: SettingField
  /** 配置里写了的内容；没写就是 undefined，显示 fallback。 */
  item?: SettingItem
  fallback?: string
  changed: boolean
  /** 这一项该去掉的原因；空字符串是正常。 */
  problem: string
  interfaces?: readonly NetworkInterface[]
  showKey?: boolean
}>()
const emit = defineEmits<{ update: [value: string | null]; source: [line: number] }>()

const value = computed(() => props.item?.value ?? props.fallback ?? '')
const locked = computed(() => props.item?.value === null)
const choices = computed(() => (props.field.options ?? []).map((option) => ({ value: option.value, label: option.label ?? option.value })))
const description = computed(() => (locked.value ? '配置里写了不止一次，或者写法特殊，无法在这里编辑。' : props.problem)
  || props.field.options?.find((option) => option.value === value.value)?.description
  || props.field.description)

// 没通过检查的内容留在框里，不写进草稿
const rejected = ref<{ text: string; reason: string } | null>(null)
watch(() => props.item?.value, () => { rejected.value = null })

function commit(event: Event): void {
  const text = (event.target as HTMLInputElement).value.trim()
  const reason = text && props.field.check?.(text)
  rejected.value = reason ? { text, reason } : null
  if (!reason) emit('update', text || null)
}

const names = computed(() => (props.item?.value ?? '').split(',').map((name) => name.trim()).filter(Boolean))
const nameLabel = (name: string) => name === 'auto' ? '自动识别' : name
const addable = computed<UiMenuItem[]>(() => [
  ...(props.field.key === 'wan_interface' ? [{ value: 'auto', label: nameLabel('auto') }] : []),
  // lo 和 dae 自己建的接口不用接管；fe80 开头的地址每个接口都有，认不出是哪个
  ...(props.interfaces ?? []).filter(({ name }) => name !== 'lo' && name !== 'dae0').map(({ name, addresses }) => ({
    value: name, label: name, description: addresses?.filter((address) => !address.startsWith('fe80:')).join(' · '),
  })),
  { value: '', label: '输入接口名' },
].filter((item) => !names.value.includes(item.value)))

const typing = ref(false)
const chips = ref<HTMLElement>()
const focusIn = (selector: string) => chips.value?.querySelector<HTMLElement>(selector)?.focus()

/** 自动识别和具体接口只能留一种，后加的算数。 */
function addName(name: string): void {
  if (name) emit('update', name === 'auto' ? name : [...names.value.filter((item) => item !== 'auto' && item !== name), name].join(','))
  else {
    typing.value = true
    void nextTick(() => focusIn('input'))
  }
}

/** 回车和点到别处都算填完，Esc 或空着就不加。 */
function finishTyping(event: Event): void {
  const text = (event.target as HTMLInputElement).value.trim()
  rejected.value = /[\s,:'"/]/.test(text) ? { text, reason: '接口名里不能有空格、逗号、冒号、引号和斜杠' } : null
  typing.value = Boolean(rejected.value)
  if (text && !rejected.value) addName(text)
}

function cancelTyping(event: Event): void {
  (event.target as HTMLInputElement).value = ''
  focusIn('[aria-haspopup]')
}
</script>

<template>
  <div class="ui-setrow" :class="{ 'ui-setrow--switch': field.kind === 'switch' }">
    <div class="ui-setrow__label">
      <span>{{ field.label }}<i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" /></span>
      <small>{{ description }}</small>
      <code v-if="showKey">{{ field.key }}</code>
    </div>
    <div class="ui-setrow__control">
      <button v-if="locked" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="emit('source', item!.line)">编辑原文</button>
      <button v-else-if="problem" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="emit('update', null)">去掉</button>
      <div v-else-if="field.kind === 'interface'" ref="chips" class="set-chips">
        <UiChip v-for="name in names" :key="name" :label="nameLabel(name)" remove-label="去掉" @remove="emit('update', names.filter((item) => item !== name).join(',') || null)" />
        <label v-if="typing" class="ui-input ui-input--sm ui-setrow__short">
          <input
            :value="rejected?.text" type="text" aria-label="接口名" placeholder="接口名" autocomplete="off" autocapitalize="off" spellcheck="false"
            :aria-invalid="Boolean(rejected) || undefined" @blur="finishTyping" @keydown.enter.prevent="focusIn('[aria-haspopup]')" @keydown.esc="cancelTyping"
          >
        </label>
        <UiMenu :items="addable" :label="`添加${field.label}`" align="start" trigger-class="ui-btn ui-btn--text ui-btn--sm" @select="addName">
          <Plus :size="14" aria-hidden="true" />添加
        </UiMenu>
      </div>
      <template v-else>
        <UiSwitch v-if="field.kind === 'switch'" :model-value="value === 'true'" :label="field.label" @update:model-value="emit('update', String($event))" />
        <UiSelect v-else-if="field.kind === 'select'" class="ui-setrow__short" :model-value="value" :options="choices" :label="field.label" @update:model-value="emit('update', $event)" />
        <label v-else class="ui-input" :class="{ 'ui-setrow__short': field.kind !== 'text' }">
          <input
            :value="rejected?.text ?? item?.value ?? ''" type="text" :aria-label="field.label" :placeholder="fallback ?? field.placeholder"
            :inputmode="field.kind === 'number' ? 'numeric' : undefined" autocomplete="off" autocapitalize="off" spellcheck="false"
            :aria-invalid="Boolean(rejected) || undefined" @change="commit"
          >
          <small v-if="field.unit">{{ field.unit }}</small>
        </label>
        <button v-if="item" class="ui-icon-btn ui-icon-btn--sm" type="button" :aria-label="`${field.label}恢复默认`" title="恢复默认" @click="emit('update', null)">
          <Undo2 :size="14" aria-hidden="true" />
        </button>
        <small v-else-if="fallback !== undefined">默认</small>
      </template>
      <p v-if="rejected" class="ui-field-error" role="alert">没有生效：{{ rejected.reason }}</p>
    </div>
  </div>
</template>
