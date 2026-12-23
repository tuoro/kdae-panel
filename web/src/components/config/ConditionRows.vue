<script setup lang="ts">
import { Plus, X } from '@lucide/vue'
import UiChip from '../ui/UiChip.vue'
import UiSelect from '../ui/UiSelect.vue'
import { newRow, toCondition, type ConditionRow } from '../../utils/conditionRows'
import type { ConditionKind } from '../../utils/rules'

/** 一组条件，都符合才算。removable：最后一条也能去掉，去掉以后发 empty。 */
const props = defineProps<{ kinds: readonly ConditionKind[]; removable?: boolean }>()
const emit = defineEmits<{ empty: [] }>()
const rows = defineModel<ConditionRow[]>({ required: true })

const kindOf = (name: string) => props.kinds.find((kind) => kind.name === name)!
const valuesOf = (row: ConditionRow) => toCondition(row, props.kinds).values
const drop = (row: ConditionRow, value: string) => { row.text = valuesOf(row).filter((item) => item !== value).join('\n') }

function remove(index: number): void {
  rows.value.splice(index, 1)
  if (!rows.value.length) emit('empty')
}
</script>

<template>
  <div v-for="(row, index) in rows" :key="index" class="ed-cond" role="group" :aria-label="`条件 ${index + 1}`">
    <div class="ed-line">
      <UiSelect :model-value="row.name" :options="kinds.map(({ name, label }) => ({ value: name, label }))" label="条件种类" @update:model-value="rows[index] = { ...newRow(kindOf($event)), not: row.not }" />
      <UiSelect :model-value="row.not ? 'not' : 'is'" :options="[{ value: 'is', label: '是' }, { value: 'not', label: '不是' }]" label="是或不是" @update:model-value="row.not = $event === 'not'" />
      <button v-if="removable || rows.length > 1" class="ui-icon-btn" type="button" aria-label="去掉这个条件" title="去掉这个条件" @click="remove(index)"><X :size="16" aria-hidden="true" /></button>
    </div>
    <div v-if="kindOf(row.name).pick" class="set-chips">
      <UiChip v-for="value in valuesOf(row)" :key="value" :label="value" remove-label="去掉" @remove="drop(row, value)" />
      <slot name="pick" :row="row" :values="valuesOf(row)" />
    </div>
    <UiSelect v-else-if="kindOf(row.name).options" v-model="row.text" :options="kindOf(row.name).options!" :label="kindOf(row.name).label" />
    <span v-else class="ui-input ui-textarea"><textarea v-model="row.text" :rows="Math.min(12, Math.max(2, row.text.split('\n').length))" :aria-label="kindOf(row.name).label" :placeholder="kindOf(row.name).placeholder" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(row.error) || undefined" /></span>
    <p v-if="row.error" class="ui-field-error" role="alert">没有写进配置：{{ row.error }}</p>
    <p v-if="kindOf(row.name).hint" class="ed-hint">{{ kindOf(row.name).hint }}</p>
  </div>
  <slot />
  <div class="ed-adds">
    <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="rows.push(newRow(kinds[0]))"><Plus :size="14" aria-hidden="true" />添加条件</button>
    <slot name="actions" />
  </div>
</template>
