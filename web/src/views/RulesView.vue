<script setup lang="ts">
import { computed, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ArrowDown, GitBranch, Plus, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect, { type UiSelectOption } from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { parseGroups, parseRoutingRules, readSectionBody, setSectionBody } from '../utils/daeconf'
import {
  buildSimpleRouting,
  canMoveRule,
  copyRoutingRule,
  currentFallback,
  deleteRoutingRule,
  formatConditionValues,
  insertRoutingRule,
  MAC_ADDRESS_REGEX,
  moveRoutingRuleAt,
  outboundLabel,
  outboundNotes,
  replaceRuleText,
  ROUTING_KINDS,
  ROUTING_TEMPLATES,
  ruleDisplay,
  ruleRawText,
  setFallbackRule,
  type SimpleRoutingMode,
} from '../utils/routing'

const confirm = useConfirm()
const phone = useMobileViewport(640)
const draft = injectConfigDraft()
const { loading, content, document } = draft
const routingBody = computed(() => readSectionBody(content.value, 'routing'))

const rules = computed(() => parseRoutingRules(content.value))
const normalRules = computed(() => rules.value.filter((rule) => !rule.isFallback))
const fallback = computed(() => rules.value.filter((rule) => rule.isFallback).at(-1))
const fallbackOutbound = computed(() => currentFallback(content.value))
const groups = computed(() => parseGroups(content.value).map((group) => group.name))

const facts = computed<UiFact[]>(() => [
  { label: '规则', value: `${normalRules.value.length} 条`, lead: '规则' },
  { label: '其余流量', value: outboundLabel(fallbackOutbound.value.name), lead: '其余流量' },
  { label: '分组', value: `${groups.value.length} 个`, hideMobile: true },
])

const outboundOptions = computed<UiSelectOption[]>(() => [
  { value: 'direct', label: '直连' },
  { value: 'block', label: '拒绝' },
  ...groups.value.map((name) => ({ value: name, label: name })),
  { value: 'must_rules', label: '继续往下匹配' },
])
const fallbackOptions = computed<UiSelectOption[]>(() => {
  const options = [
    { value: 'direct', label: '直连' },
    { value: 'block', label: '拒绝' },
    ...groups.value.map((name) => ({ value: name, label: name })),
  ]
  const current = fallbackOutbound.value.name
  if (current !== 'must_rules' && !options.some((option) => option.value === current)) {
    options.push({ value: current, label: `${current}（没有这个分组）` })
  }
  return options
})

const diskRules = computed(() => parseRoutingRules(document.value?.content ?? ''))
const diskCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const rule of diskRules.value) {
    if (rule.isFallback) continue
    const raw = ruleRawText(document.value?.content ?? '', rule)
    counts.set(raw, (counts.get(raw) ?? 0) + 1)
  }
  return counts
})
const fallbackDirty = computed(() => {
  const current = fallback.value ? ruleRawText(content.value, fallback.value) : 'fallback: direct'
  const disk = diskRules.value.filter((rule) => rule.isFallback).at(-1)
  const original = disk ? ruleRawText(document.value?.content ?? '', disk) : 'fallback: direct'
  return current !== original
})

const search = ref('')
const filter = ref('')
const filterOptions = computed<UiSelectOption[]>(() => {
  const seen = new Map<string, string>()
  for (const rule of normalRules.value) {
    const display = ruleDisplay(rule, content.value)
    const name = display.outbound?.name ?? rule.outbound
    if (!seen.has(name)) seen.set(name, outboundLabel(name))
  }
  return [{ value: '', label: '全部去向' }, ...[...seen].map(([value, label]) => ({ value, label }))]
})

const rows = computed(() => {
  const counts = new Map<string, number>()
  return normalRules.value.map((rule, index) => {
    const display = ruleDisplay(rule, content.value)
    const raw = ruleRawText(content.value, rule)
    const count = (counts.get(raw) ?? 0) + 1
    counts.set(raw, count)
    const outboundName = display.outbound?.name ?? rule.outbound
    const haystack = [raw, display.conditionText, display.outboundText, ...display.outboundNotes, rule.match, rule.outbound].join(' ').toLowerCase()
    return { rule, index, raw, display, outboundName, dirty: count > (diskCounts.value.get(raw) ?? 0), haystack }
  })
})
const filteredRows = computed(() => {
  const needle = search.value.trim().toLowerCase()
  return rows.value.filter((row) => (!filter.value || row.outboundName === filter.value) && (!needle || row.haystack.includes(needle)))
})

const adding = ref(false)
const selectedIndex = ref<number | null>(null)
const editorKey = ref(0)
const editorDirty = ref(false)
const selectedRule = computed(() => selectedIndex.value !== null ? normalRules.value[selectedIndex.value] ?? null : null)
const editorOpen = computed(() => adding.value || selectedRule.value !== null)
const editorTitle = computed(() => adding.value ? '添加规则' : `第 ${(selectedIndex.value ?? 0) + 1} 条规则`)
const editorRaw = computed(() => selectedRule.value ? ruleRawText(content.value, selectedRule.value) : '')
const canMoveSelected = computed(() => selectedRule.value !== null && selectedIndex.value !== null && canMoveRule(content.value, normalRules.value, selectedIndex.value))
const canMoveUp = computed(() => canMoveSelected.value && (selectedIndex.value ?? 0) > 0)
const canMoveDown = computed(() => canMoveSelected.value && (selectedIndex.value ?? 0) < normalRules.value.length - 1)
const canMoveFirst = computed(() => canMoveUp.value)
const canMoveLast = computed(() => canMoveDown.value)

function discardEditor(): void {
  adding.value = false
  selectedIndex.value = null
  editorDirty.value = false
}

async function askDiscardEditor(): Promise<boolean> {
  if (!editorOpen.value || !editorDirty.value) return true
  const ok = await confirm.ask({
    title: '放弃还没完成的修改？',
    body: '这条规则还没有点「完成」，离开编辑后正在填的内容会丢掉。',
    confirmLabel: '放弃修改',
    cancelLabel: '继续编辑',
    destructive: true,
  })
  if (ok) discardEditor()
  return ok
}

async function selectRule(index: number): Promise<void> {
  if (selectedIndex.value === index && !adding.value) return
  if (!(await askDiscardEditor())) return
  adding.value = false
  selectedIndex.value = index
  editorDirty.value = false
  editorKey.value += 1
}

async function openNew(): Promise<void> {
  if (!(await askDiscardEditor())) return
  selectedIndex.value = null
  adding.value = true
  editorDirty.value = false
  editorKey.value += 1
}

async function requestClose(): Promise<void> {
  if (await askDiscardEditor()) {
    adding.value = false
    selectedIndex.value = null
  }
}

function onDone(ruleText: string): void {
  if (adding.value) {
    const inserted = insertRoutingRule(content.value, ruleText)
    content.value = inserted.text
    adding.value = false
    selectedIndex.value = Math.max(0, parseRoutingRules(content.value).filter((rule) => !rule.isFallback).length - 1)
    editorDirty.value = false
    editorKey.value += 1
    return
  }
  const current = selectedRule.value
  if (!current) return
  content.value = replaceRuleText(content.value, current, ruleText)
  discardEditor()
}

function onAction(action: string): void {
  const index = selectedIndex.value
  const current = selectedRule.value
  if (index === null || !current) return
  if (['up', 'down', 'first', 'last'].includes(action)) {
    const target = action === 'up' ? index - 1 : action === 'down' ? index + 1 : action === 'first' ? 0 : normalRules.value.length - 1
    const moved = moveRoutingRuleAt(content.value, index, target)
    if (!moved) return
    content.value = moved.text
    selectedIndex.value = moved.index
    return
  }
  if (action === 'copy') {
    const copied = copyRoutingRule(content.value, current)
    if (copied) content.value = copied.text
    return
  }
  if (action === 'delete') {
    content.value = deleteRoutingRule(content.value, current)
    discardEditor()
  }
}

function onFallbackChange(name: string): void {
  if (name === fallbackOutbound.value.name) return
  content.value = setFallbackRule(content.value, name)
}

// 常用模板
const templateOpen = ref(false)
const templateMode = ref<SimpleRoutingMode>('nonCn')
const templateGroup = ref('')
const templateMacs = ref('')
const templateError = ref('')
const template = computed(() => ROUTING_TEMPLATES.find((item) => item.value === templateMode.value) ?? ROUTING_TEMPLATES[0])
const templateNeedsMac = computed(() => Boolean(template.value.needsMac))

async function openTemplates(): Promise<void> {
  if (!(await askDiscardEditor())) return
  templateMode.value = 'nonCn'
  templateGroup.value = groups.value[0] ?? ''
  templateMacs.value = ''
  templateError.value = ''
  templateOpen.value = true
}

function applyTemplate(): void {
  templateError.value = ''
  let macs: string[] = []
  if (template.value.needsMac) {
    macs = templateMacs.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    const invalid = macs.find((mac) => !MAC_ADDRESS_REGEX.test(mac))
    if (macs.length === 0 || invalid) {
      templateError.value = invalid ? `没有写进配置：MAC 地址格式不正确：${invalid}` : '没有写进配置：至少填一个 MAC 地址'
      return
    }
  }
  if (template.value.needsGroup && groups.value.length === 0) {
    templateError.value = '还没有分组，先在代理配置里建一个'
    return
  }
  const body = buildSimpleRouting(templateMode.value, templateGroup.value, macs)
  content.value = setSectionBody(content.value, 'routing', body)
  templateOpen.value = false
}

async function applyPlan(body: string): Promise<void> {
  if (editorOpen.value && !(await askDiscardEditor())) return
  content.value = setSectionBody(content.value, 'routing', body)
  discardEditor()
}

function onPlanExtra(value: string): void {
  if (value === 'templates') void openTemplates()
}

onBeforeRouteLeave(async () => {
  if (!editorOpen.value || !editorDirty.value) return true
  return confirm.ask({
    title: '放弃还没完成的修改？',
    body: '离开这一页后，编辑器里还没点「完成」的内容会丢掉。',
    confirmLabel: '离开',
    cancelLabel: '继续编辑',
    destructive: true,
  })
})

</script>

<template>
  <div class="cf rules-page">
    <UiPageHeader title="分流规则">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template #actions>
        <button v-if="phone" class="ui-icon-btn" type="button" aria-label="添加规则" title="添加规则" @click="openNew"><Plus :size="16" aria-hidden="true" /></button>
        <SectionPlans
          kind="routing" :body="routingBody" :count="normalRules.length" :phone="phone"
          :extra-items="phone ? [{ value: 'templates', label: '常用模板' }] : []"
          @apply="applyPlan" @extra-select="onPlanExtra"
        />
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" @click="openTemplates">常用模板</button>
          <button class="ui-btn ui-btn--secondary" type="button" @click="openNew"><Plus :size="14" aria-hidden="true" /><span>添加规则</span></button>
        </template>
      </template>
    </UiPageHeader>

    <div class="rules-split" :class="{ open: editorOpen && !phone }">
      <UiCard flush class="rules-card">
        <template v-if="normalRules.length === 0">
          <UiEmpty :icon="GitBranch" title="还没有规则，所有连接都按「其余流量」走">
            <div class="rules-empty-actions">
              <button class="ui-btn ui-btn--secondary" type="button" @click="openTemplates">常用模板</button>
              <button class="ui-btn ui-btn--secondary" type="button" @click="openNew">添加规则</button>
            </div>
          </UiEmpty>
        </template>
        <template v-else>
          <div class="rules-bar">
            <label class="ui-input rules-search">
              <Search :size="16" aria-hidden="true" />
              <input v-model="search" type="search" :placeholder="phone ? '搜索' : '搜索域名、地址或去向'" aria-label="搜索规则" autocomplete="off">
            </label>
            <UiSelect v-model="filter" :options="filterOptions" label="按去向筛选" class="rules-filter" />
          </div>
          <div v-if="!phone" class="rules-head"><span>#</span><span>条件，从上往下看，第一条符合的生效</span><span>去向</span></div>
          <div v-if="filteredRows.length" class="rules-list">
            <button
              v-for="row in filteredRows" :key="row.index" class="rule-row" :class="{ on: !adding && selectedIndex === row.index, 'is-raw': !row.display.parsed }"
              type="button" @click="selectRule(row.index)"
            >
              <span class="rule-num">{{ row.index + 1 }}</span>
              <template v-if="row.display.parsed">
                <span class="rule-main">
                  <span class="rule-cond">
                    <template v-for="(condition, conditionIndex) in row.display.conditions" :key="conditionIndex">
                      <span v-if="conditionIndex" class="rule-and">且</span>
                      <span class="rule-cond-item"><span>{{ ROUTING_KINDS.find((kind) => kind.name === condition.name)?.label ?? condition.name }}{{ condition.not ? '不是 ' : ' ' }}</span><strong>{{ formatConditionValues(condition.values, ROUTING_KINDS.find((kind) => kind.name === condition.name)) }}</strong></span>
                    </template>
                  </span>
                  <i v-if="row.dirty" class="ui-dot ui-dot--ink rule-dirty" aria-label="已修改" />
                </span>
                <span class="rule-out" :class="{ 'is-builtin': ['direct', 'block', 'must_rules'].includes(row.display.outbound!.name) }">
                  <span class="rule-out-label">{{ row.display.outboundText }}</span><small v-for="note in row.display.outboundNotes" :key="note">{{ note }}</small>
                </span>
              </template>
              <code v-else class="rule-raw">{{ row.display.conditionText }}</code>
            </button>
          </div>
          <p v-else class="rules-no-result">没有找到匹配的规则</p>
        </template>

        <div class="rule-row rule-rest">
          <span class="rule-num"><ArrowDown :size="16" aria-hidden="true" /></span>
          <span class="rule-main rule-rest-title"><b>其余流量<i v-if="fallbackDirty" class="ui-dot ui-dot--ink rule-dirty" aria-label="已修改" /></b><small>上面一条都不符合的连接</small></span>
          <UiSelect :model-value="fallbackOutbound.name" :options="fallbackOptions" label="其余流量去向" class="rule-rest-select" @update:model-value="onFallbackChange" />
        </div>
      </UiCard>

      <UiCard v-if="editorOpen && !phone" flush class="rules-editor-card">
        <RuleEditor
          :key="editorKey" :rule-text="editorRaw" :kinds="ROUTING_KINDS" :outbound-options="outboundOptions"
          :title="editorTitle" :adding="adding" :can-move="canMoveSelected" :can-move-up="canMoveUp" :can-move-down="canMoveDown"
          :can-move-first="canMoveFirst" :can-move-last="canMoveLast"
          @done="onDone" @cancel="requestClose" @action="onAction" @dirty="(value) => { editorDirty = value }"
        />
      </UiCard>
    </div>

    <UiSheet :open="phone && editorOpen" :label="editorTitle" @close="requestClose">
      <RuleEditor
        v-if="phone && editorOpen" :key="editorKey" :rule-text="editorRaw" :kinds="ROUTING_KINDS"
        :outbound-options="outboundOptions" :title="editorTitle" :adding="adding" :can-move="canMoveSelected"
        :can-move-up="canMoveUp" :can-move-down="canMoveDown" :can-move-first="canMoveFirst" :can-move-last="canMoveLast"
        @done="onDone" @cancel="requestClose" @action="onAction" @dirty="(value) => { editorDirty = value }"
      />
    </UiSheet>

    <UiSheet class="rules-template-sheet" :open="templateOpen" label="常用模板" @close="templateOpen = false">
      <form class="cf-dialog" @submit.prevent="applyTemplate">
        <header class="cf-dialog__head"><h2>常用模板</h2></header>
        <div class="cf-dialog__body">
          <p class="rules-template-desc">会替换现在的 {{ normalRules.length }} 条规则。保存之前可以放弃修改。</p>
          <div class="pick">
            <label v-for="item in ROUTING_TEMPLATES" :key="item.value" :class="{ on: templateMode === item.value }">
              <input v-model="templateMode" type="radio" name="routing-template" :value="item.value" @change="templateError = ''">
              <i aria-hidden="true" /><b>{{ item.label }}</b><small>{{ item.description }}</small>
            </label>
          </div>
          <div v-if="template.needsGroup" class="cf-form__field">
            <span>走代理时用哪个分组</span>
            <UiSelect v-if="groups.length" v-model="templateGroup" :options="groups.map((name) => ({ value: name, label: name }))" label="走代理时用哪个分组" />
            <p v-else class="ui-field-error">还没有分组，先在代理配置里建一个</p>
          </div>
          <label v-if="templateNeedsMac" class="cf-form__field">
            <span>设备 MAC 地址，一行一个</span>
            <span class="ui-input ui-textarea"><textarea v-model="templateMacs" rows="3" placeholder="02:42:ac:11:00:02" aria-label="设备 MAC 地址"></textarea></span>
          </label>
          <p v-if="templateError" class="ui-field-error" role="alert">{{ templateError }}</p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" @click="templateOpen = false">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="template.needsGroup && groups.length === 0">替换规则</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
