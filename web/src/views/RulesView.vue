<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ArrowDownToLine, GitBranch, Plus, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import RoutingTemplates from '../components/config/RoutingTemplates.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { addRoutingRule, copyRule, moveRule, parseGroups, parseRoutingRules, readSectionBody, removeLine, replaceRule, setFallback, setSectionBody } from '../utils/daeconf'
import { outboundLabel, outboundNotes, outboundOptions, PASS_ON, readFallback, ROUTING_KINDS } from '../utils/routing'
import { describeConditions, formatOutbound, readForm } from '../utils/rules'

const confirm = useConfirm()
const phone = useMobileViewport(640)
const { loading, content, document } = injectConfigDraft()

const saved = computed(() => document.value?.content ?? '')
const savedRules = computed(() => new Set(parseRoutingRules(saved.value).map(({ start, end }) => saved.value.slice(start, end))))
const groups = computed(() => parseGroups(content.value).map(({ name }) => name))
const rows = computed(() => parseRoutingRules(content.value).filter((rule) => !rule.isFallback).map((rule, index) => {
  const raw = content.value.slice(rule.start, rule.end)
  const form = readForm(rule, raw, ROUTING_KINDS)
  const conditions = describeConditions(form?.conditions ?? [], ROUTING_KINDS)
  const words = [raw, ...conditions.map(({ label, value }) => `${label} ${value}`), form ? outboundLabel(form.outbound.name) : '']
  return { index, rule, raw, conditions, outbound: form?.outbound, changed: !savedRules.value.has(raw), words: words.join('\n').toLowerCase() }
}))
const fallback = computed(() => readFallback(content.value))
const fallbackChanged = computed(() => formatOutbound(fallback.value) !== formatOutbound(readFallback(saved.value)))

const facts = computed<UiFact[]>(() => [
  { label: '规则', value: `${rows.value.length} 条`, lead: '规则' },
  { label: '其余流量', value: outboundLabel(fallback.value.name), lead: '其余流量' },
  { label: '分组', value: `${groups.value.length} 个`, hideMobile: true },
])

const query = ref('')
const target = ref('')
const targets = computed(() => [
  { value: '', label: '全部去向' },
  ...[...new Set(rows.value.map(({ outbound }) => outbound?.name).filter((name) => name !== undefined))].map((name) => ({ value: name, label: outboundLabel(name) })),
])
const shown = computed(() => rows.value.filter(({ outbound, words }) =>
  (!target.value || outbound?.name === target.value) && words.includes(query.value.trim().toLowerCase())))

// 编辑栏：正在改第几条，或者新加一条
const editing = ref<number | 'new' | null>(null)
const opened = ref(0)
const editor = ref<InstanceType<typeof RuleEditor>>()
const row = computed(() => typeof editing.value === 'number' ? rows.value[editing.value] : undefined)
const open = computed(() => editing.value === 'new' || Boolean(row.value))
const title = computed(() => row.value ? `第 ${row.value.index + 1} 条规则` : '添加规则')
const editorProps = computed(() => ({
  title: title.value, text: row.value?.raw ?? '', kinds: ROUTING_KINDS,
  outbounds: [...outboundOptions(groups.value, row.value?.outbound?.name), PASS_ON],
  first: editing.value === 0, last: editing.value === rows.value.length - 1,
}))
watch(editing, () => window.document.querySelector('.cf-row.on')?.scrollIntoView({ block: 'nearest' }), { flush: 'post' })

const leave = async () => !editor.value?.dirty || confirm.ask({
  title: '放弃没填完的修改？', body: '这条规则还没点「完成」，现在离开就不会写进配置。', confirmLabel: '放弃', cancelLabel: '继续编辑', destructive: true,
})
onBeforeRouteLeave(leave)

async function edit(next: number | 'new' | null): Promise<void> {
  if (next === editing.value || !(await leave())) return
  editing.value = next
  opened.value += 1
}

function done(text: string): void {
  const adding = !row.value
  content.value = row.value ? replaceRule(content.value, row.value.rule, text) : addRoutingRule(content.value, text)
  if (adding) query.value = target.value = ''
  // 新加的留着，方便接着挪位置；手机上面板会挡住列表，先收起来
  editing.value = adding && !phone.value ? rows.value.length - 1 : null
}

function act(action: string): void {
  const { rule, index } = row.value!
  if (action === 'delete') {
    content.value = removeLine(content.value, rule.lineStart, rule.lineEnd)
    editing.value = null
  } else if (action === 'copy') {
    content.value = copyRule(content.value, rule)
    editing.value = index + 1
  } else {
    const to = { up: index - 1, down: index + 1, first: 0 }[action] ?? rows.value.length - 1
    content.value = moveRule(content.value, rule, rows.value[to].rule)
    editing.value = to
  }
}

const templates = ref(false)
function replaceAll(body: string): void {
  content.value = setSectionBody(content.value, 'routing', body)
  editing.value = null
  templates.value = false
}

async function usePlan(body: string): Promise<void> {
  if (await confirm.ask({ title: '换成这个方案？', body: `会替换现在的 ${rows.value.length} 条规则。保存之前可以放弃修改。`, confirmLabel: '替换规则' })) replaceAll(body)
}
</script>

<template>
  <div class="cf">
    <UiPageHeader title="分流规则">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template v-if="!loading" #actions>
        <button v-if="phone" class="ui-icon-btn" type="button" aria-label="添加规则" title="添加规则" @click="edit('new')"><Plus :size="16" aria-hidden="true" /></button>
        <SectionPlans kind="routing" :body="readSectionBody(content, 'routing')" :phone="phone" :extra="[{ value: 'templates', label: '常用模板' }]" @apply="usePlan" @extra="templates = true" />
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" @click="templates = true">常用模板</button>
          <button class="ui-btn ui-btn--secondary" type="button" @click="edit('new')"><Plus :size="14" aria-hidden="true" />添加规则</button>
        </template>
      </template>
    </UiPageHeader>
    <UiCard v-if="loading" flush><UiSkeleton :lines="8" label="正在读取分流规则" /></UiCard>
    <div v-else class="cf-split" :class="{ open: open && !phone }">
      <UiCard flush class="cf-card">
        <UiEmpty v-if="!rows.length" :icon="GitBranch" title="还没有规则，所有连接都按「其余流量」走">
          <div class="cf-actions">
            <button class="ui-btn ui-btn--secondary" type="button" @click="templates = true">常用模板</button>
            <button class="ui-btn ui-btn--secondary" type="button" @click="edit('new')">添加规则</button>
          </div>
        </UiEmpty>
        <template v-else>
          <div class="cf-bar rule-bar">
            <label class="ui-input"><Search :size="16" aria-hidden="true" /><input v-model="query" type="search" :placeholder="phone ? '搜索' : '搜索域名、地址或去向'" aria-label="搜索规则"></label>
            <UiSelect v-model="target" :options="targets" label="按去向筛选" />
          </div>
          <div class="cf-head" aria-hidden="true"><span>#</span><span>条件，从上往下看，第一条符合的生效</span><span>去向</span></div>
          <button v-for="{ index, raw, conditions, outbound, changed } in shown" :key="index" class="cf-row" :class="{ on: index === editing }" type="button" @click="edit(index)">
            <span class="cf-num">{{ index + 1 }}</span>
            <span class="cf-main">
              <span v-if="outbound"><template v-for="(condition, at) in conditions" :key="at"><i v-if="at"> 且 </i>{{ condition.label }} <b>{{ condition.value }}</b></template></span>
              <code v-else>{{ raw }}</code>
              <i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" />
            </span>
            <span v-if="outbound" class="cf-out" :class="{ 'is-builtin': outboundLabel(outbound.name) !== outbound.name }">{{ outboundLabel(outbound.name) }}<small v-for="note in outboundNotes(outbound)" :key="note">{{ note }}</small></span>
          </button>
          <p v-if="!shown.length" class="cf-none">没有找到匹配的规则</p>
        </template>
        <div class="cf-row cf-rest">
          <ArrowDownToLine :size="16" aria-hidden="true" />
          <span class="cf-main">
            <span><b>其余流量</b><small>{{ ['上面一条都不符合的连接', ...outboundNotes(fallback)].join(' · ') }}</small></span>
            <i v-if="fallbackChanged" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" />
          </span>
          <UiSelect :model-value="fallback.name" :options="outboundOptions(groups, fallback.name)" label="其余流量的去向" @update:model-value="content = setFallback(content, formatOutbound({ ...fallback, name: $event }))" />
        </div>
      </UiCard>
      <UiCard v-if="open && !phone" flush class="cf-side">
        <RuleEditor :key="`${opened} ${row?.raw}`" ref="editor" v-bind="editorProps" pass-on="must_rules" @done="done" @close="edit(null)" @action="act" />
      </UiCard>
    </div>
    <UiSheet :open="open && phone" :label="title" @close="edit(null)">
      <RuleEditor :key="`${opened} ${row?.raw}`" ref="editor" v-bind="editorProps" pass-on="must_rules" @done="done" @close="edit(null)" @action="act" />
    </UiSheet>
    <UiSheet :open="templates" label="常用模板" @close="templates = false">
      <RoutingTemplates :groups="groups" :count="rows.length" @apply="replaceAll" @close="templates = false" />
    </UiSheet>
  </div>
</template>
