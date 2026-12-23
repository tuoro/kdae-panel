<script setup lang="ts">
import { Plus, X } from '@lucide/vue'
import UiChip from '../ui/UiChip.vue'
import UiSelect from '../ui/UiSelect.vue'
import { newRow, toCondition, type ConditionRow } from '../../utils/conditionRows'
import type { ConditionKind } from '../../utils/rules'

const rows = defineModel<ConditionRow[]>({ required: true })
const props = withDefaults(defineProps<{ kinds: readonly ConditionKind[]; allowRemoveLast?: boolean }>(), { allowRemoveLast: false })
const kindOf = (name: string) => props.kinds.find((kind) => kind.name === name)!

function changeKind(index: number, name: string): void {
  const row = rows.value[index]
  rows.value[index] = { ...newRow(kindOf(name)), not: row.not }
}

const valuesOf = (row: ConditionRow) => row.text.split('\n').map((value) => value.trim()).filter(Boolean)

function removeValue(row: ConditionRow, index: number): void {
  row.text = valuesOf(row).filter((_, at) => at !== index).join('\n')
}
</script>

<template>
  <div v-for="(row, index) in rows" :key="index" class="ed-cond" role="group" :aria-label="`条件 ${index + 1}`">
    <div class="ed-line">
      <UiSelect :model-value="row.name" :options="kinds.map(({ name, label }) => ({ value: name, label }))" label="条件种类" @update:model-value="changeKind(index, $event)" />
      <UiSelect :model-value="row.not ? 'not' : 'is'" :options="[{ value: 'is', label: '是' }, { value: 'not', label: '不是' }]" label="是或不是" @update:model-value="row.not = $event === 'not'" />
      <button v-if="rows.length > 1 || allowRemoveLast" class="ui-icon-btn" type="button" aria-label="去掉这个条件" title="去掉这个条件" @click="rows.splice(index, 1)"><X :size="16" aria-hidden="true" /></button>
    </div>
    <template v-if="kindOf(row.name).pick">
      <div v-if="valuesOf(row).length" class="set-chips">
        <UiChip v-for="(value, vi) in valuesOf(row)" :key="`${value}-${vi}`" :label="value" remove-label="去掉" @remove="removeValue(row, vi)" />
      </div>
      <div v-if="$slots.add" class="ed-add"><slot name="add" :row="row" :values="valuesOf(row)" /></div>
      <span v-else class="ui-input ui-textarea"><textarea v-model="row.text" :rows="Math.min(12, Math.max(2, row.text.split('\n').length))" :aria-label="kindOf(row.name).label" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(row.error) || undefined" /></span>
    </template>
    <template v-else-if="kindOf(row.name).options">
      <UiSelect v-model="row.text" :options="kindOf(row.name).options!" :label="kindOf(row.name).label" />
    </template>
    <template v-else>
      <span class="ui-input ui-textarea"><textarea v-model="row.text" :rows="Math.min(12, Math.max(2, row.text.split('\n').length))" :aria-label="kindOf(row.name).label" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(row.error) || undefined" /></span>
    </template>
    <p v-if="row.error" class="ui-field-error" role="alert">没有写进配置：{{ row.error }}</p>
    <p v-if="kindOf(row.name).hint" class="ed-hint">{{ kindOf(row.name).hint }}</p>
  </div>
  <div class="condition-add-row">
    <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="rows.push(newRow(kinds[0]))"><Plus :size="14" aria-hidden="true" /><slot name="add-condition">添加条件</slot></button>
    <slot name="after-add" />
  </div>
</template>
