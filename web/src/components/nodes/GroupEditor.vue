<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, X } from '@lucide/vue'
import UiMenu from '../ui/UiMenu.vue'
import UiSelect from '../ui/UiSelect.vue'
import ConditionRows from '../config/ConditionRows.vue'
import EditForm from '../config/EditForm.vue'
import NodePicker from './NodePicker.vue'
import type { PageNode } from '../../composables/useNodePage'
import { checkRows, newRow, toCondition, toRow, type ConditionRow } from '../../utils/conditionRows'
import { checkGroupName } from '../../utils/daeconf'
import { findGroupProblems, GROUP_KINDS, groupMembers, policyOptions, readGroup, singleGroup, writeGroup, type GroupForm } from '../../utils/group'

const props = defineProps<{
  title: string
  /** 分组的整段原文；空的是新建。 */
  source: string
  others: readonly string[]
  /** 规则里用到它的地方有几处。 */
  uses: number
  nodes: readonly PageNode[]
  /** 有的订阅还不知道有什么节点，就不写现在有几个。 */
  complete: boolean
  subscriptions: readonly string[]
}>()
const emit = defineEmits<{ done: [source: string]; close: []; remove: [] }>()

interface Filter { key: number; from?: number; rows: ConditionRow[]; latency: string | null; error: string }

const name = ref('')
const policy = ref('min_moving_avg')
const filters = ref<Filter[]>([])
/** 表单改的是哪段原文；在原文里改过再回到表单，就从改过的开始。 */
const base = ref('')
/** 不是 null 就是在改原文。 */
const raw = ref<string | null>(null)
/** 名称的问题；改原文时是整段的问题。 */
const error = ref('')
let nextKey = 0

/** 表单能完整表达这个分组才填进去。 */
function fill(source: string): boolean {
  const group = singleGroup(source)
  const form = group && readGroup(group)
  if (!form) return false
  base.value = source
  name.value = form.name
  policy.value = form.policy
  filters.value = form.filters.map(({ from, conditions, latency }) => ({ key: nextKey++, from, rows: conditions.map(toRow), latency: latency || null, error: '' }))
  return true
}

if (props.source && !fill(props.source)) raw.value = props.source

const form = computed<GroupForm>(() => ({
  name: name.value,
  policy: policy.value,
  filters: filters.value.map(({ from, rows, latency }) => ({ from, conditions: rows.map((row) => toCondition(row, GROUP_KINDS)), latency: latency ?? '' })),
}))
const original = JSON.stringify(form.value)
const dirty = computed(() => (raw.value?.trimEnd() ?? base.value) !== props.source || (raw.value === null && JSON.stringify(form.value) !== original))
defineExpose({ dirty })

const policies = computed(() => policyOptions(policy.value))
const policyHint = computed(() => policies.value.find(({ value }) => value === policy.value)?.hint)
const automatic = computed(() => policy.value.startsWith('min'))
const rest = computed(() => singleGroup(base.value)?.others ?? 0)
const members = computed(() => props.complete ? groupMembers(form.value.filters, props.nodes) : null)
const summary = computed(() => {
  if (!members.value) return ''
  const names = members.value.map((node) => node.name || '没有名称')
  if (!names.length) return '现在没有符合的节点'
  return `现在有 ${names.length} 个节点：${names.slice(0, 3).join('、')}${names.length > 3 ? ` 和另外 ${names.length - 3} 个` : ''}。`
})

const menu = computed(() => [
  raw.value === null ? { value: 'raw', label: '编辑原文' } : { value: 'form', label: '表单编辑', disabled: checkRaw(raw.value) !== '' || !readGroup(singleGroup(raw.value)!) },
  { value: 'delete', label: '删除', danger: true, disabled: props.uses > 0, description: props.uses ? `还有 ${props.uses} 处在用` : undefined },
])

function select(action: string): void {
  error.value = ''
  if (action === 'raw') raw.value = formSource() || null
  else if (action === 'form') { if (fill(raw.value!)) raw.value = null }
  else emit('remove')
}

const addFilter = () => filters.value.push({ key: nextKey++, rows: [newRow(GROUP_KINDS[0])], latency: null, error: '' })

/** 正在给哪条条件挑节点。 */
const picking = ref<ConditionRow | null>(null)
const picked = computed(() => picking.value ? toCondition(picking.value, GROUP_KINDS).values : [])
const pick = (row: ConditionRow, values: readonly string[]) => { row.text = values.join('\n') }

function checkRaw(text: string): string {
  const group = singleGroup(text)
  if (!group) return '只能写一个分组，格式为「名称 { … }」'
  return checkGroupName(group.name, props.others) || (findGroupProblems(group)[0]?.reason ?? '')
}

/** 表单写成原文；有问题是空的，问题写在各自的框下面。 */
function formSource(): string {
  error.value = checkGroupName(name.value, props.others)
  for (const filter of filters.value) filter.error = filter.latency === null || /^-?\d+(?:\.\d+)?$/.test(filter.latency) ? '' : '要填数字，例如 200，可以是负数'
  const wrong = filters.value.filter(({ rows, error }) => !checkRows(rows, GROUP_KINDS) || error)
  return error.value || wrong.length ? '' : writeGroup(base.value, form.value)
}

function submit(): void {
  if (props.source && !dirty.value) return emit('close')
  const source = raw.value?.trimEnd() ?? formSource()
  if (raw.value !== null) error.value = checkRaw(source)
  if (source && !error.value) emit('done', source)
}
</script>

<template>
  <EditForm :title="title" :menu="source ? menu : undefined" menu-label="分组操作" @done="submit" @close="emit('close')" @action="select">
    <section v-if="raw !== null" class="ed-part">
      <span class="ui-lbl">原文</span>
      <span class="ui-input ui-textarea ed-raw"><textarea v-model="raw" rows="12" aria-label="分组原文" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined" /></span>
      <p v-if="error" class="ui-field-error" role="alert">{{ error }}</p>
    </section>
    <template v-else>
      <section class="ed-part">
        <label class="cf-form__field">
          <span>名称</span>
          <span class="ui-input"><input v-model.trim="name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined"></span>
        </label>
        <p v-if="error" class="ui-field-error" role="alert">{{ error }}</p>
        <div class="cf-form__field">
          <span>选择策略</span>
          <UiSelect v-model="policy" :options="policies" label="选择策略" />
        </div>
        <p v-if="policyHint" class="ed-hint">{{ policyHint }}</p>
      </section>
      <section class="ed-part">
        <span class="ui-lbl">成员</span>
        <template v-for="(filter, index) in filters" :key="filter.key">
          <p v-if="index" class="mem-or">或者</p>
          <ConditionRows v-model="filter.rows" :kinds="GROUP_KINDS" removable @empty="filters.splice(index, 1)">
            <template #pick="{ row, values }">
              <button v-if="row.name === 'name'" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="picking = row"><Plus :size="14" aria-hidden="true" />添加</button>
              <UiMenu
                v-else-if="subscriptions.some((tag) => !values.includes(tag))" :items="subscriptions.filter((tag) => !values.includes(tag)).map((tag) => ({ value: tag, label: tag }))"
                label="添加订阅" align="start" trigger-class="ui-btn ui-btn--text ui-btn--sm" @select="pick(row, [...values, $event])"
              ><Plus :size="14" aria-hidden="true" />添加</UiMenu>
            </template>
            <template v-if="filter.latency !== null">
              <div class="mem-lat">
                <span>延迟偏移</span>
                <span class="ui-input"><input v-model.trim="filter.latency" type="text" inputmode="text" autocomplete="off" aria-label="延迟偏移（毫秒）" :aria-invalid="Boolean(filter.error) || undefined"><small>ms</small></span>
                <button class="ui-icon-btn" type="button" aria-label="去掉延迟偏移" title="去掉延迟偏移" @click="filter.latency = null"><X :size="16" aria-hidden="true" /></button>
              </div>
              <p v-if="filter.error" class="ui-field-error" role="alert">{{ filter.error }}</p>
              <p v-else class="ed-hint">比较延迟时加上这个值，可以是负数。</p>
            </template>
            <template #actions>
              <button v-if="automatic && filter.latency === null" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="filter.latency = ''"><Plus :size="14" aria-hidden="true" />延迟偏移</button>
            </template>
          </ConditionRows>
        </template>
        <p v-if="!filters.length" class="ed-hint">没有条件，用全部节点</p>
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="addFilter"><Plus :size="14" aria-hidden="true" />{{ filters.length ? '添加条件组' : '添加条件' }}</button>
        <p v-if="summary" class="ed-hint" :class="{ 'mem-none': !members?.length }" aria-live="polite">{{ summary }}</p>
      </section>
      <section v-if="rest" class="ed-part"><p class="ed-hint">还有 {{ rest }} 项设置需要在原文里改</p></section>
    </template>
  </EditForm>
  <NodePicker :open="Boolean(picking)" :nodes="nodes" :selected="picked" @close="picking = null" @done="pick(picking!, $event); picking = null" />
</template>
