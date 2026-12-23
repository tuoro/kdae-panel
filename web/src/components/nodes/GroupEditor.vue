<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { Plus, X } from '@lucide/vue'
import EditForm from '../config/EditForm.vue'
import ConditionRows from '../config/ConditionRows.vue'
import NodePicker from './NodePicker.vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSelect from '../ui/UiSelect.vue'
import { checkGroupName, type Group } from '../../utils/daeconf'
import { checkRows, newRow, toCondition, toRow, type ConditionRow } from '../../utils/conditionRows'
import {
  GROUP_KINDS, describeGroup, groupMembers, policyOptions, readGroup, singleGroup, writeGroup,
  type GroupForm, type NodeItem, type GroupFilter,
} from '../../utils/group'

interface FilterDraft { key: number; from?: number; rows: ConditionRow[]; latency: string; latencyError: string }

const props = withDefaults(defineProps<{
  source: string
  title: string
  uses: number
  nodes: readonly NodeItem[]
  subscriptions: readonly string[]
  groups?: readonly string[]
  latencies?: ReadonlyMap<string, string>
}>(), { groups: () => [], latencies: undefined })
const emit = defineEmits<{ done: [source: string]; close: []; action: ['delete'] }>()

let nextKey = 0
const filters = ref<FilterDraft[]>([])
const name = ref('')
const policy = ref('min_moving_avg')
const raw = ref<string | null>(null)
const error = ref('')
const nameError = ref('')
const nameTouched = ref(false)
const picker = ref<{ row: ConditionRow } | null>(null)
const pickerTrigger = ref<HTMLElement | null>(null)
let baseline = ''
let originalGroup: Group | null = null

const toDraft = (from: number | undefined, rows: ConditionRow[], latency: string): FilterDraft => ({
  key: nextKey++, from, rows, latency, latencyError: '',
})

function fill(group: Group): boolean {
  const form = readGroup(group)
  if (!form) return false
  name.value = form.name
  policy.value = form.policy
  filters.value = form.filters.map((filter) => toDraft(filter.from, filter.conditions.map(toRow), filter.latency))
  return true
}

originalGroup = props.source ? singleGroup(props.source) : null
if (props.source && !(originalGroup && fill(originalGroup))) raw.value = props.source

const groupForm = computed<GroupForm>(() => ({
  name: name.value,
  policy: policy.value,
  filters: filters.value.map((filter) => ({
    from: filter.from,
    conditions: filter.rows.map((row) => toCondition(row, GROUP_KINDS)),
    latency: filter.latency.trim(),
  })),
}))
const formSource = computed(() => writeGroup(props.source, groupForm.value))
const result = computed(() => raw.value === null ? formSource.value : raw.value)
const dirty = computed(() => result.value !== baseline)
baseline = raw.value ?? formSource.value
defineExpose({ dirty })

watch(() => props.source, (next) => {
  // 别处改了同一段（重载、放弃修改）时，编辑栏重新从这里开始。
  if (next === result.value) return
  nextKey = 0
  error.value = ''
  nameError.value = ''
  nameTouched.value = false
  picker.value = null
  raw.value = null
  originalGroup = next ? singleGroup(next) : null
  if (next && !(originalGroup && fill(originalGroup))) raw.value = next
  else if (!next) { name.value = ''; policy.value = 'min_moving_avg'; filters.value = [] }
  baseline = raw.value ?? (next ? writeGroup(next, groupForm.value) : writeGroup('', groupForm.value))
})

// 去掉一组里最后一个条件，就是去掉这一组；一组都不剩就是全部节点。
watch(filters, (list) => {
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (list[index].rows.length === 0) list.splice(index, 1)
  }
}, { deep: true })

watch(name, () => {
  if (nameTouched.value) nameError.value = checkGroupName(name.value, props.groups)
})

const policies = computed(() => policyOptions(policy.value))
const policyHint = computed(() => policies.value.find((option) => option.value === policy.value)?.hint ?? '')
const automatic = computed(() => /^(?:min|min_avg10|min_moving_avg)(?:\(|$)/.test(policy.value))

function setPolicy(value: string): void { policy.value = value }
function addGroup(): void {
  filters.value.push(toDraft(undefined, [newRow(GROUP_KINDS[0])], ''))
}

function removeLatency(filter: FilterDraft): void {
  filter.latency = ''
  filter.latencyError = ''
}
function addLatency(filter: FilterDraft): void {
  if (!automatic.value || filter.latency !== '') return
  filter.latency = '0'
  filter.latencyError = ''
}
function validateLatency(filter: FilterDraft): boolean {
  const value = filter.latency.trim()
  if (value === '') { filter.latencyError = ''; return true }
  if (/^-?\d+(?:\.\d+)?$/.test(value)) { filter.latencyError = ''; return true }
  filter.latencyError = '延迟要填数字，可以是负数，例如 200 或 -500'
  return false
}

const usedSubscriptions = (row: ConditionRow) => new Set(toCondition(row, GROUP_KINDS).values)
const subscriptionMenu = (row: ConditionRow): UiMenuItem[] => props.subscriptions
  .filter((tag) => tag && !usedSubscriptions(row).has(tag))
  .map((tag) => ({ value: tag, label: tag }))
function addSubscription(row: ConditionRow, tag: string): void {
  if (!tag || usedSubscriptions(row).has(tag)) return
  row.text = [...toCondition(row, GROUP_KINDS).values, tag].join('\n')
}

function openPicker(row: ConditionRow, event: MouseEvent): void {
  pickerTrigger.value = event.currentTarget as HTMLElement
  picker.value = { row }
}
async function restorePickerFocus(): Promise<void> {
  await nextTick()
  pickerTrigger.value?.focus()
}
function closePicker(): void {
  picker.value = null
  void restorePickerFocus()
}
function pickerConfirm(names: string[]): void {
  if (picker.value) picker.value.row.text = names.join('\n')
  picker.value = null
  void restorePickerFocus()
}
const pickerSelected = computed(() => picker.value ? toCondition(picker.value.row, GROUP_KINDS).values : [])

const memberSummary = computed(() => {
  const members = groupMembers(groupForm.value.filters, props.nodes)
  if (members === null) return ''
  if (members.length === 0) return '现在没有符合的节点'
  const names = members.map((node) => node.name || '没有名称')
  const shown = names.slice(0, 3).join('、')
  return `现在有 ${names.length} 个节点：${shown}${names.length > 3 ? ` 和另外 ${names.length - 3} 个` : ''}。`
})
const memberEmpty = computed(() => groupMembers(groupForm.value.filters, props.nodes)?.length === 0)

const menu = computed<UiMenuItem[] | undefined>(() => {
  if (!props.source) return undefined
  const rawTarget = raw.value === null ? null : singleGroup(raw.value)
  return [
    raw.value === null ? { value: 'raw', label: '编辑原文' } : { value: 'form', label: '用表单改', disabled: !rawTarget || !readGroup(rawTarget) },
    { value: 'delete', label: '删除', danger: true, disabled: props.uses > 0, description: props.uses > 0 ? `还有 ${props.uses} 处在用` : undefined },
  ]
})

function select(action: string): void {
  error.value = ''
  if (action === 'raw') raw.value = dirty.value ? result.value : props.source
  else if (action === 'form') {
    const group = raw.value ? singleGroup(raw.value) : null
    if (group && fill(group)) raw.value = null
  } else if (action === 'delete') emit('action', 'delete')
}

function checkRaw(): string {
  const group = singleGroup(raw.value ?? '')
  if (!group) return '要正好是一个分组，写成「名称 { … }」'
  return checkGroupName(group.name, props.groups)
}

function submit(): void {
  if (props.source && !dirty.value) return emit('close')
  error.value = ''
  if (raw.value !== null) {
    error.value = checkRaw()
    if (!error.value) emit('done', raw.value)
    return
  }
  nameTouched.value = true
  nameError.value = checkGroupName(name.value, props.groups)
  let ok = nameError.value === ''
  for (const filter of filters.value) {
    if (!checkRows(filter.rows, GROUP_KINDS)) ok = false
    if (!validateLatency(filter)) ok = false
  }
  if (!ok) return
  emit('done', formSource.value)
}
</script>

<template>
  <EditForm :title="title" :menu="menu" menu-label="分组操作" @done="submit" @close="emit('close')" @action="select">
    <template v-if="raw !== null">
      <section class="ed-part">
        <span class="ui-lbl">原文</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="raw" rows="10" aria-label="分组原文" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined" /></span>
        <p v-if="error" class="ui-field-error" role="alert">没有写进配置：{{ error }}</p>
      </section>
    </template>
    <template v-else>
      <section class="ed-part">
        <label class="cf-form__field">
          <span>名称</span>
          <span class="ui-input"><input v-model.trim="name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(nameError) || undefined"></span>
        </label>
        <p v-if="nameError" class="ui-field-error" role="alert">没有写进配置：{{ nameError }}</p>
        <label class="cf-form__field">
          <span>怎么选节点</span>
          <UiSelect :model-value="policy" :options="policies" label="怎么选节点" @update:model-value="setPolicy" />
        </label>
        <p v-if="policyHint" class="ed-hint">{{ policyHint }}</p>
      </section>
      <section class="ed-part">
        <span class="ui-lbl">成员</span>
        <template v-if="filters.length">
          <template v-for="(filter, index) in filters" :key="filter.key">
            <div v-if="index > 0" class="mem-or">或者</div>
            <div class="mem">
              <ConditionRows v-model="filter.rows" :kinds="GROUP_KINDS" allow-remove-last>
                <template v-slot:add="{ row }">
                  <template v-if="row.name === 'subtag'">
                    <UiMenu v-if="subscriptionMenu(row).length" :items="subscriptionMenu(row)" label="添加订阅" trigger-class="ui-btn ui-btn--text ui-btn--sm" @select="addSubscription(row, $event)"><Plus :size="14" aria-hidden="true" />添加</UiMenu>
                    <button v-else class="ui-btn ui-btn--text ui-btn--sm" type="button" disabled aria-label="添加订阅"><Plus :size="14" aria-hidden="true" />添加</button>
                  </template>
                  <button v-else class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openPicker(row, $event)"><Plus :size="14" aria-hidden="true" />添加</button>
                </template>
                <template #after-add>
                  <button v-if="automatic && filter.latency === ''" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="addLatency(filter)"><Plus :size="14" aria-hidden="true" />修正延迟</button>
                </template>
              </ConditionRows>
              <div v-if="filter.latency !== ''" class="mem-lat">
                <span>比较时，延迟加上</span>
                <span class="ui-input mem-lat-input"><input v-model="filter.latency" type="text" inputmode="text" autocomplete="off" aria-label="比较时延迟加上" :aria-invalid="Boolean(filter.latencyError) || undefined" @input="filter.latencyError = ''"><small>ms</small></span>
                <button class="ui-icon-btn" type="button" aria-label="去掉延迟修正" title="去掉延迟修正" @click="removeLatency(filter)"><X :size="16" aria-hidden="true" /></button>
              </div>
              <p v-if="filter.latencyError" class="ui-field-error" role="alert">{{ filter.latencyError }}</p>
            </div>
          </template>
        </template>
        <template v-else>
          <p class="ed-hint">没有条件，用全部节点</p>
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="addGroup"><Plus :size="14" aria-hidden="true" />添加条件</button>
        </template>
        <button v-if="filters.length" class="ui-btn ui-btn--text ui-btn--sm mem-add" type="button" @click="addGroup"><Plus :size="14" aria-hidden="true" />再加一组</button>
        <p v-if="memberSummary" class="ed-hint" :class="{ 'mem-empty': memberEmpty }">{{ memberSummary }}</p>
      </section>
    </template>
  </EditForm>
  <NodePicker
    :open="picker !== null" :nodes="nodes" :subscriptions="subscriptions" :selected="pickerSelected" :latencies="latencies"
    @close="closePicker" @confirm="pickerConfirm"
  />
</template>
