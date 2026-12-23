<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus, X } from '@lucide/vue'
import UiMenu from '../ui/UiMenu.vue'
import UiSelect, { type UiSelectOption } from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'
import { checkValues, formatRule, parseOutbound, readForm, singleRule, splitValues, type ConditionKind, type Outbound } from '../../utils/rules'

const props = withDefaults(defineProps<{
  title: string
  /** 规则的原文；空的是新加一条。 */
  text: string
  kinds: readonly ConditionKind[]
  outbounds: readonly UiSelectOption[]
  first: boolean
  last: boolean
  passOn: string
  flags?: boolean
  hints?: Record<string, string>
  validate?: (text: string) => string
}>(), { flags: true })
const emit = defineEmits<{ done: [text: string]; close: []; action: [action: string] }>()

interface Row { name: string; not: boolean; text: string; error: string }
const newRow = (name: string): Row => ({ name, not: false, text: kindOf(name).options?.[0]?.value ?? '', error: '' })
const kindOf = (name: string) => props.kinds.find((kind) => kind.name === name)!

const rows = ref<Row[]>([newRow(props.kinds[0].name)])
// 新规则先选第一个分组；分组的名称就是它自己
const outbound = ref<Outbound>({ name: (props.outbounds.find(({ value, label }) => value === label) ?? props.outbounds[0]).value, must: false, mark: '' })
const markError = ref('')
/** 不是 null 就是在改原文。 */
const raw = ref<string | null>(null)
const rawError = ref('')
const ruleError = ref('')

/** 表单能完整表达这条规则才填进去。 */
function fill(text: string): boolean {
  const form = readForm(singleRule(text), text, props.kinds)
  if (!form) return false
  if (props.flags === false && (form.outbound.must || form.outbound.mark)) return false
  rows.value = form.conditions.map(({ name, not, values }) => ({ name, not, text: values.map((value) => kindOf(name).display?.(value) ?? value).join('\n'), error: '' }))
  outbound.value = form.outbound
  return true
}

if (props.text && !fill(props.text)) raw.value = props.text
const hasMark = outbound.value.mark !== ''

const result = computed(() => raw.value?.trim() ?? formatRule({
  conditions: rows.value.map(({ name, not, text }) => ({ name, not, values: splitValues(text).map((value) => kindOf(name).store?.(value) ?? value) })), outbound: outbound.value,
}, props.kinds))
const original = result.value
const dirty = computed(() => result.value !== original && result.value !== props.text)
defineExpose({ dirty })

const menu = computed(() => [
  { value: 'up', label: '上移', disabled: props.first },
  { value: 'down', label: '下移', disabled: props.last },
  { value: 'first', label: '移到最前', disabled: props.first },
  { value: 'last', label: '移到最后', disabled: props.last },
  raw.value === null ? { value: 'raw', label: '编辑原文' } : { value: 'form', label: '用表单改', disabled: checkRaw(raw.value) !== '' || !readForm(singleRule(raw.value), raw.value, props.kinds) },
  { value: 'copy', label: '复制' },
  { value: 'delete', label: '删除', danger: true },
])

function select(action: string): void {
  if (action === 'raw') raw.value = dirty.value ? result.value : props.text
  else if (action === 'form') { if (fill(raw.value!)) raw.value = null }
  else emit('action', action)
}

function setOutbound(name: string): void {
  outbound.value.name = name
  if (name === props.passOn) outbound.value.must = false
}

function checkRaw(text: string): string {
  const rule = singleRule(text)
  if (!rule) return '要正好是一条规则，写成「条件 -> 去向」'
  const name = parseOutbound(rule.outbound.replace(/\(.*/s, ''))?.name ?? rule.outbound
  return props.outbounds.some(({ value }) => value === name) ? '' : `没有「${name}」这个分组`
}

function submit(): void {
  if (props.text && !dirty.value) return emit('close')
  if (raw.value !== null) rawError.value = checkRaw(raw.value)
  else {
    for (const row of rows.value) row.error = checkValues(splitValues(row.text), kindOf(row.name).check)
    markError.value = props.flags === false ? '' : /^(?:0x[\da-f]+|\d+|)$/i.test(outbound.value.mark) ? '' : '要填数字，例如 0x800'
  }
  if (raw.value !== null ? !rawError.value : !markError.value && rows.value.every((row) => !row.error)) {
    ruleError.value = props.validate?.(result.value) ?? ''
    if (!ruleError.value) emit('done', result.value)
  }
}
</script>

<template>
  <form class="ed" novalidate @submit.prevent="submit">
    <header class="ed-head">
      <h2>{{ title }}</h2>
      <UiMenu v-if="text" :items="menu" label="规则操作" @select="select" />
    </header>
    <section v-if="raw !== null" class="ed-part">
      <span class="ui-lbl">原文</span>
      <span class="ui-input ui-textarea ed-raw"><textarea v-model="raw" rows="8" aria-label="规则原文" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(rawError) || undefined" /></span>
      <p v-if="rawError" class="ui-field-error" role="alert">没有写进配置：{{ rawError }}</p>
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
        <UiSelect :model-value="outbound.name" :options="outbounds" label="去向" @update:model-value="setOutbound" />
        <p v-if="hints?.[outbound.name]" class="ed-hint">{{ hints[outbound.name] }}</p>
        <p v-else-if="flags !== false && outbound.name === passOn" class="ed-hint">这里不定去向，只让符合的 DNS 查询不交给 dae 处理，再接着看下面的规则。</p>
        <div v-else-if="flags !== false" class="ui-setrows">
          <div class="ui-setrow ui-setrow--switch">
            <div class="ui-setrow__label"><span>不接管 DNS</span><small>符合这条规则的 DNS 查询不交给 dae 处理，用来避免绕圈。</small></div>
            <UiSwitch v-model="outbound.must" label="不接管 DNS" />
          </div>
        </div>
        <label v-if="flags !== false && hasMark" class="cf-form__field">
          <span>流量标记</span>
          <span class="ui-input"><input v-model.trim="outbound.mark" type="text" placeholder="不标记" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(markError) || undefined"></span>
          <span v-if="markError" class="ui-field-error" role="alert">没有写进配置：{{ markError }}</span>
        </label>
      </section>
    </template>
    <p v-if="ruleError" class="ui-field-error" role="alert">没有写进配置：{{ ruleError }}</p>
    <footer class="ed-foot">
      <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
      <button class="ui-btn ui-btn--secondary" type="submit">完成</button>
    </footer>
  </form>
</template>
