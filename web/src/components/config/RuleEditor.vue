<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, X } from '@lucide/vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSelect, { type UiSelectOption } from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'
import { maskComments } from '../../utils/daeconf'
import { formatConditions, formatOutbound, parseConditions, parseOutbound, type Condition, type ConditionKind, type Outbound } from '../../utils/rules'
import { formatRuleText, parseRuleText } from '../../utils/routing'

interface EditorCondition { name: string; not: boolean; valuesText: string }

const props = withDefaults(defineProps<{
  ruleText: string
  kinds: readonly ConditionKind[]
  outboundOptions: readonly UiSelectOption[]
  title: string
  adding?: boolean
  canMove?: boolean
  canMoveUp?: boolean
  canMoveDown?: boolean
  canMoveFirst?: boolean
  canMoveLast?: boolean
}>(), { adding: false, canMove: true, canMoveUp: false, canMoveDown: false, canMoveFirst: false, canMoveLast: false })
const emit = defineEmits<{
  done: [ruleText: string]
  cancel: []
  action: [action: string]
  dirty: [dirty: boolean]
}>()

const rawMode = ref(false)
const rawText = ref(props.ruleText)
const originalRuleText = ref(props.ruleText)
const rawError = ref('')
const conditions = ref<EditorCondition[]>([])
const conditionErrors = ref<string[]>([])
const outbound = ref<Outbound>({ name: 'direct', must: false, mark: '' })
const outboundError = ref('')

function normalizeKindValue(kind: ConditionKind | undefined, value: string): string {
  if (!kind?.options) return value
  return kind.options.find((option) => option.value.toLowerCase() === value.toLowerCase())?.value ?? value
}

function formFromRaw(text: string): { conditions: EditorCondition[]; outbound: Outbound } | null {
  if (maskComments(text) !== text) return null
  const rule = parseRuleText(text)
  if (!rule) return null
  const parsedConditions = parseConditions(rule.match, [...props.kinds])
  const parsedOutbound = parseOutbound(rule.outbound)
  if (!parsedConditions || !parsedConditions.length || !parsedOutbound) return null
  if (parsedOutbound.name === 'must_rules' && (parsedOutbound.must || parsedOutbound.mark)) return null
  for (const condition of parsedConditions) {
    const kind = props.kinds.find((item) => item.name === condition.name)
    if (!kind) return null
    if (kind.options && condition.values.length !== 1) return null
    if (!kind.options && condition.values.length === 0) return null
  }
  return {
    conditions: parsedConditions.map((condition) => ({
      name: condition.name,
      not: condition.not,
      valuesText: condition.values.map((value) => normalizeKindValue(props.kinds.find((item) => item.name === condition.name), value)).join('\n'),
    })),
    outbound: parsedOutbound,
  }
}

function firstGroup(): string {
  return props.outboundOptions.find((option) => !['direct', 'block', 'must_rules'].includes(option.value))?.value ?? 'direct'
}

function initialize(): void {
  rawError.value = ''
  conditionErrors.value = []
  outboundError.value = ''
  if (props.adding) {
    rawMode.value = false
    rawText.value = ''
    conditions.value = [{ name: props.kinds[0]?.name ?? 'domain', not: false, valuesText: '' }]
    conditionErrors.value = ['']
    outbound.value = { name: firstGroup(), must: false, mark: '' }
    return
  }
  const form = formFromRaw(props.ruleText)
  rawText.value = props.ruleText
  if (!form) {
    rawMode.value = true
    conditions.value = []
    outbound.value = { name: 'direct', must: false, mark: '' }
    return
  }
  rawMode.value = false
  conditions.value = form.conditions
  conditionErrors.value = form.conditions.map(() => '')
  outbound.value = form.outbound
}

initialize()

const currentFormText = computed(() => {
  if (rawMode.value) return rawText.value
  const parsed: Condition[] = conditions.value.map((condition) => ({
    name: condition.name,
    not: condition.not,
    values: condition.valuesText.split('\n').map((value) => value.trim()).filter(Boolean),
  }))
  return formatRuleText(parsed, outbound.value)
})
const initialFormText = ref(props.adding ? currentFormText.value : (rawMode.value ? props.ruleText : currentFormText.value))
const dirty = computed(() => rawMode.value ? rawText.value !== (initialFormText.value) : currentFormText.value !== initialFormText.value)
watch(dirty, (value) => emit('dirty', value), { immediate: true })

const outboundChoices = computed<UiSelectOption[]>(() => {
  const options = props.outboundOptions.map((option) => ({ ...option }))
  if (!options.some((option) => option.value === outbound.value.name)) {
    options.push({ value: outbound.value.name, label: `${outbound.value.name}（没有这个分组）` })
  }
  return options
})
const markVisible = computed(() => outbound.value.mark !== '')
const formToggleAllowed = computed(() => rawMode.value ? formFromRaw(rawText.value) !== null : true)
const menuItems = computed<UiMenuItem[]>(() => [
  { value: 'up', label: '上移', disabled: !props.canMove || !props.canMoveUp },
  { value: 'down', label: '下移', disabled: !props.canMove || !props.canMoveDown },
  { value: 'first', label: '移到最前', disabled: !props.canMove || !props.canMoveFirst },
  { value: 'last', label: '移到最后', disabled: !props.canMove || !props.canMoveLast },
  { value: 'raw', label: rawMode.value ? '用表单改' : '编辑原文', disabled: !formToggleAllowed.value },
  { value: 'copy', label: '复制', disabled: !props.canMove },
  { value: 'delete', label: '删除', danger: true, disabled: !props.canMove },
])

function onMenu(value: string): void {
  if (value === 'raw') {
    if (rawMode.value) {
      const form = formFromRaw(rawText.value)
      if (!form) return
      conditions.value = form.conditions
      conditionErrors.value = form.conditions.map(() => '')
      outbound.value = form.outbound
      rawMode.value = false
    } else {
      rawText.value = currentFormText.value
      rawMode.value = true
    }
    rawError.value = ''
    return
  }
  emit('action', value)
}

function normalizeValues(text: string): string {
  return text.split('\n').flatMap((line) => /^\s*regex:/.test(line) ? [line] : line.split(/[,，]/)).join('\n')
}

function onValuesInput(index: number, event: Event): void {
  const input = event.target as HTMLTextAreaElement
  const normalized = normalizeValues(input.value)
  if (input.value !== normalized) input.value = normalized
  conditions.value[index].valuesText = normalized
}

function onKindChange(index: number, name: string): void {
  const kind = props.kinds.find((item) => item.name === name)
  conditions.value[index] = { name, not: conditions.value[index].not, valuesText: kind?.options ? kind.options[0]?.value ?? '' : '' }
}

function addCondition(): void {
  conditions.value.push({ name: props.kinds[0]?.name ?? 'domain', not: false, valuesText: '' })
  conditionErrors.value.push('')
}

function removeCondition(index: number): void {
  if (conditions.value.length <= 1) return
  conditions.value.splice(index, 1)
  conditionErrors.value.splice(index, 1)
}

function onOutbound(name: string): void {
  outbound.value.name = name
  if (name === 'must_rules') {
    outbound.value.must = false
    outbound.value.mark = ''
  }
}

function submit(): void {
  if (rawMode.value) {
    if (!parseRuleText(rawText.value.trim())) {
      rawError.value = '没有写进配置：这里只能解析出一条规则'
      return
    }
    rawError.value = ''
    if (!dirty.value && !props.adding) {
      emit('done', originalRuleText.value.trim())
      return
    }
    emit('done', rawText.value.trim())
    return
  }
  const parsedConditions: Condition[] = []
  let hasError = false
  conditionErrors.value = conditions.value.map(() => '')
  for (let index = 0; index < conditions.value.length; index += 1) {
    const condition = conditions.value[index]
    const kind = props.kinds.find((item) => item.name === condition.name)
    if (!kind) { conditionErrors.value[index] = '请选择条件种类'; hasError = true; continue }
    const values = kind.options
      ? (condition.valuesText ? [condition.valuesText.trim()] : [])
      : condition.valuesText.split('\n').map((value) => value.trim()).filter(Boolean)
    if (values.length === 0) { conditionErrors.value[index] = `请填写${kind.label}`; hasError = true; continue }
    if (kind.options && values.length !== 1) { conditionErrors.value[index] = `${kind.label}只能选一个值`; hasError = true; continue }
    for (const value of values) {
      const reason = kind.check?.(value) ?? ''
      if (reason) { conditionErrors.value[index] = reason; hasError = true; break }
    }
    parsedConditions.push({ name: condition.name, not: condition.not, values })
  }
  outboundError.value = ''
  if (!outbound.value.name) { outboundError.value = '请选择去向'; hasError = true }
  if (hasError) return
  if (!dirty.value && !props.adding) {
    emit('done', props.ruleText.trim())
    return
  }
  emit('done', formatConditions(parsedConditions, [...props.kinds]) + ' -> ' + formatOutbound(outbound.value))
}

function hintOf(condition: EditorCondition): string {
  return props.kinds.find((item) => item.name === condition.name)?.hint ?? ''
}

function kindOptions(kind: ConditionKind | undefined): UiSelectOption[] {
  return kind?.options ?? []
}
</script>

<template>
  <div class="ed">
    <div class="ed-h">
      <h2>{{ title }}</h2>
      <UiMenu v-if="!adding" :items="menuItems" label="规则操作" @select="onMenu" />
    </div>
    <template v-if="rawMode">
      <div class="ed-s">
        <span class="ui-lbl">原文</span>
        <textarea v-model="rawText" class="ed-t ed-t--raw" rows="8" aria-label="规则原文" spellcheck="false" :aria-invalid="rawError ? true : undefined" />
        <p v-if="rawError" class="ui-field-error" role="alert">{{ rawError }}</p>
      </div>
    </template>
    <template v-else>
      <div class="ed-s">
        <span class="ui-lbl">条件</span>
        <div class="ed-c">
          <div v-for="(condition, index) in conditions" :key="index" class="ed-cond">
            <div class="ed-l">
              <UiSelect :model-value="condition.name" :options="kinds.map((kind) => ({ value: kind.name, label: kind.label }))" label="条件种类" @update:model-value="(value) => onKindChange(index, value)" />
              <UiSelect :model-value="condition.not ? 'yes' : 'no'" :options="[{ value: 'no', label: '是' }, { value: 'yes', label: '不是' }]" label="是或不是" @update:model-value="(value) => { condition.not = value === 'yes' }" />
              <button class="ui-icon-btn" type="button" aria-label="去掉条件" :disabled="conditions.length <= 1" @click="removeCondition(index)"><X :size="16" aria-hidden="true" /></button>
            </div>
            <UiSelect v-if="kindOptions(kinds.find((kind) => kind.name === condition.name)).length" :model-value="condition.valuesText" :options="kindOptions(kinds.find((kind) => kind.name === condition.name))" :label="kinds.find((kind) => kind.name === condition.name)?.label ?? '值'" :invalid="Boolean(conditionErrors[index])" @update:model-value="(value) => { condition.valuesText = value }" />
            <textarea v-else class="ed-t" :rows="Math.max(2, Math.min(6, condition.valuesText.split('\n').length))" :value="condition.valuesText" :aria-label="kinds.find((kind) => kind.name === condition.name)?.label ?? '条件值'" spellcheck="false" :aria-invalid="conditionErrors[index] ? true : undefined" @input="onValuesInput(index, $event)" />
            <p class="ed-n">{{ hintOf(condition) }}</p>
            <p v-if="conditionErrors[index]" class="ui-field-error" role="alert">{{ conditionErrors[index] }}</p>
          </div>
        </div>
        <button class="ui-btn ui-btn--text ui-btn--sm ed-a" type="button" @click="addCondition"><Plus :size="14" aria-hidden="true" /><span>添加条件</span></button>
      </div>
      <div class="ed-s">
        <span class="ui-lbl">去向</span>
        <UiSelect :model-value="outbound.name" :options="outboundChoices" label="去向" :invalid="Boolean(outboundError)" @update:model-value="onOutbound" />
        <p v-if="outboundError" class="ui-field-error" role="alert">{{ outboundError }}</p>
        <div v-if="outbound.name !== 'must_rules'" class="ed-w">
          <div><span>不接管 DNS</span><small>符合这条规则的 DNS 查询不交给 dae 处理，用来避免绕圈。</small></div>
          <UiSwitch v-model="outbound.must" label="不接管 DNS" />
        </div>
        <label v-if="markVisible" class="ui-input ed-mark">
          <span>流量标记</span>
          <input v-model="outbound.mark" type="text" placeholder="0x800" aria-label="流量标记" autocomplete="off" spellcheck="false">
        </label>
      </div>
      <p v-if="rawError" class="ui-field-error" role="alert">{{ rawError }}</p>
    </template>
    <div class="ed-f">
      <button class="ui-btn ui-btn--secondary" type="button" @click="emit('cancel')">取消</button>
      <button class="ui-btn ui-btn--primary" type="button" @click="submit">完成</button>
    </div>
  </div>
</template>
