<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, X } from '@lucide/vue'
import UiSelect from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'
import EditForm from './EditForm.vue'
import { checkValues, formatRule, parseOutbound, readForm, singleRule, splitValues, targetsWith, type Outbound, type RuleForm, type RuleSet } from '../../utils/rules'

const props = defineProps<{
  set: RuleSet
  title: string
  /** 规则的原文；空的是新加一条。 */
  text: string
  first: boolean
  last: boolean
}>()
const emit = defineEmits<{ done: [text: string]; close: []; action: [action: string] }>()

const { kinds } = props.set
interface Row { name: string; not: boolean; text: string; error: string }
const newRow = (name: string): Row => ({ name, not: false, text: kindOf(name).options?.[0]?.value ?? '', error: '' })
const kindOf = (name: string) => kinds.find((kind) => kind.name === name)!

const rows = ref<Row[]>([newRow(kinds[0].name)])
// 新规则先选用户自己的第一个去向
const outbound = ref<Outbound>({ name: (props.set.targets.find(({ value, label }) => value === label) ?? props.set.targets[0]).value, must: false, mark: '' })
/** 不是 null 就是在改原文。 */
const raw = ref<string | null>(null)
/** 整条规则的问题；某个条件填错了写在那个条件下面。 */
const error = ref('')

/** 表单能完整表达这条规则才填进去。 */
function fill(text: string): boolean {
  const form = readForm(singleRule(text), text, props.set)
  if (!form) return false
  rows.value = form.conditions.map(({ name, not, values }) => ({ name, not, text: values.join('\n'), error: '' }))
  outbound.value = form.outbound
  return true
}

if (props.text && !fill(props.text)) raw.value = props.text
const hasMark = outbound.value.mark !== ''
const targets = targetsWith(props.set, outbound.value.name)
const target = computed(() => targets.find(({ value }) => value === outbound.value.name))

const form = computed<RuleForm>(() => ({ conditions: rows.value.map(({ name, not, text }) => ({ name, not, values: splitValues(text) })), outbound: outbound.value }))
const result = computed(() => raw.value?.trim() ?? formatRule(form.value, kinds))
const original = result.value
const dirty = computed(() => result.value !== original && result.value !== props.text)
defineExpose({ dirty })

const menu = computed(() => [
  { value: 'up', label: '上移', disabled: props.first },
  { value: 'down', label: '下移', disabled: props.last },
  { value: 'first', label: '移到最前', disabled: props.first },
  { value: 'last', label: '移到最后', disabled: props.last },
  raw.value === null ? { value: 'raw', label: '编辑原文' } : { value: 'form', label: '用表单改', disabled: checkRaw(raw.value) !== '' || !readForm(singleRule(raw.value), raw.value, props.set) },
  { value: 'copy', label: '复制' },
  { value: 'delete', label: '删除', danger: true },
])

function select(action: string): void {
  error.value = ''
  if (action === 'raw') raw.value = dirty.value ? result.value : props.text
  else if (action === 'form') { if (fill(raw.value!)) raw.value = null }
  else emit('action', action)
}

function setOutbound(name: string): void {
  outbound.value.name = name
  if (target.value?.ruleOnly) outbound.value.must = false
}

function checkRaw(text: string): string {
  const rule = singleRule(text)
  if (!rule) return '要正好是一条规则，写成「条件 -> 去向」'
  const name = parseOutbound(rule.outbound.replace(/\(.*/s, ''))?.name ?? rule.outbound
  if (!targets.some(({ value }) => value === name)) return `没有「${name}」这个${props.set.targetNoun}`
  const parsed = readForm(rule, text, props.set)
  return parsed ? props.set.check?.(parsed) ?? '' : ''
}

function checkForm(): string {
  for (const row of rows.value) row.error = checkValues(splitValues(row.text), kindOf(row.name).check)
  if (!/^(?:0x[\da-f]+|\d+|)$/i.test(outbound.value.mark)) return '流量标记要填数字，例如 0x800'
  return props.set.check?.(form.value) ?? ''
}

function submit(): void {
  if (props.text && !dirty.value) return emit('close')
  error.value = raw.value === null ? checkForm() : checkRaw(raw.value)
  if (!error.value && (raw.value !== null || rows.value.every((row) => !row.error))) emit('done', result.value)
}
</script>

<template>
  <EditForm :title="title" :menu="text ? menu : undefined" menu-label="规则操作" @done="submit" @close="emit('close')" @action="select">
    <section v-if="raw !== null" class="ed-part">
      <span class="ui-lbl">原文</span>
      <span class="ui-input ui-textarea ed-raw"><textarea v-model="raw" rows="8" aria-label="规则原文" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined" /></span>
      <p v-if="error" class="ui-field-error" role="alert">没有写进配置：{{ error }}</p>
    </section>
    <template v-else>
      <section class="ed-part">
        <span class="ui-lbl">条件</span>
        <div v-for="(row, index) in rows" :key="index" class="ed-cond" role="group" :aria-label="`条件 ${index + 1}`">
          <div class="ed-line">
            <UiSelect :model-value="row.name" :options="kinds.map(({ name, label }) => ({ value: name, label }))" label="条件种类" @update:model-value="rows[index] = { ...newRow($event), not: row.not }" />
            <UiSelect :model-value="row.not ? 'not' : 'is'" :options="[{ value: 'is', label: '是' }, { value: 'not', label: '不是' }]" label="是或不是" @update:model-value="row.not = $event === 'not'" />
            <button v-if="rows.length > 1" class="ui-icon-btn" type="button" aria-label="去掉这个条件" title="去掉这个条件" @click="rows.splice(index, 1)"><X :size="16" aria-hidden="true" /></button>
          </div>
          <UiSelect v-if="kindOf(row.name).options" v-model="row.text" :options="kindOf(row.name).options!" :label="kindOf(row.name).label" />
          <span v-else class="ui-input ui-textarea"><textarea v-model="row.text" :rows="Math.min(12, Math.max(2, row.text.split('\n').length))" :aria-label="kindOf(row.name).label" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(row.error) || undefined" /></span>
          <p v-if="row.error" class="ui-field-error" role="alert">没有写进配置：{{ row.error }}</p>
          <p v-if="kindOf(row.name).hint" class="ed-hint">{{ kindOf(row.name).hint }}</p>
        </div>
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="rows.push(newRow(kinds[0].name))"><Plus :size="14" aria-hidden="true" />添加条件</button>
      </section>
      <section class="ed-part">
        <span class="ui-lbl">去向</span>
        <UiSelect :model-value="outbound.name" :options="targets" label="去向" @update:model-value="setOutbound" />
        <p v-if="target?.hint" class="ed-hint">{{ target.hint }}</p>
        <div v-if="set.flags && !target?.ruleOnly" class="ui-setrows">
          <div class="ui-setrow ui-setrow--switch">
            <div class="ui-setrow__label"><span>不接管 DNS</span><small>符合这条规则的 DNS 查询不交给 dae 处理，用来避免绕圈。</small></div>
            <UiSwitch v-model="outbound.must" label="不接管 DNS" />
          </div>
        </div>
        <label v-if="hasMark" class="cf-form__field">
          <span>流量标记</span>
          <span class="ui-input"><input v-model.trim="outbound.mark" type="text" placeholder="不标记" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined"></span>
        </label>
        <p v-if="error" class="ui-field-error" role="alert">没有写进配置：{{ error }}</p>
      </section>
    </template>
  </EditForm>
</template>
