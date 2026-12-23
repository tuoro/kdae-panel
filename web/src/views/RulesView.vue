<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { FlaskConical, GitBranch, Plus, Search } from '@lucide/vue'
import { useRoute } from 'vue-router'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import EditSplit from '../components/config/EditSplit.vue'
import RoutingTemplates from '../components/config/RoutingTemplates.vue'
import PageAction from '../components/config/PageAction.vue'
import PageNotice from '../components/PageNotice.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import RuleList from '../components/config/RuleList.vue'
import RuleTest from '../components/config/RuleTest.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { useAPINotice } from '../composables/useAPINotice'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useRuleTest } from '../composables/useRuleTest'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useRules } from '../composables/useRules'
import { parseGroups, readSection, setSectionBody } from '../utils/daeconf'
import { upstreamURL } from '../utils/dns'
import { findRuleIndex, ruleTestHighlight, ruleTestView } from '../utils/ruleTest'
import { routingRules } from '../utils/routing'
import { targetLabel } from '../utils/rules'
import { parseTarget } from '../utils/trace'

const phone = useMobileViewport(640)
const route = useRoute()
const { loading, content, dirty, status } = injectConfigDraft()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const groups = computed(() => parseGroups(content.value).map(({ name }) => name))
const set = computed(() => routingRules(groups.value))
const rules = useRules(set, editing)
const test = useRuleTest()
const upstreams = computed(() => new Map(readSection(content.value, 'dns.upstream').entries.flatMap(({ tag, value }) => tag ? [[upstreamURL(value), tag] as const] : [])))
const parsedTarget = computed(() => parseTarget(test.target.value))
const view = computed(() => test.result.value ? ruleTestView(test.result.value, test.groups.value, set.value, parsedTarget.value, upstreams.value) : null)
const highlight = computed(() => view.value ? ruleTestHighlight(view.value, rules.rows, rules.fallback, dirty.value) : { index: null, stale: false })
const port = computed(() => parsedTarget.value?.port ?? 443)
const apiFailure = computed(() => test.failure.value && ['dae_api_disabled', 'dae_api_unreachable', 'dae_api_unsupported'].includes(test.failure.value.code) ? test.failure.value : null)
const { notice, enableError, actionLabel, enabling, confirmEnable } = useAPINotice(apiFailure, test.run, {
  without: '无法测试规则，但仍可编辑。',
  unsupported: '当前 dae 不支持规则测试，请升级。',
  failed: '测试失败',
  checking: '正在检查 dae 的接口…',
})
const ruleMissing = ref(false)

const facts = computed<UiFact[]>(() => [
  { label: '规则', value: `${rules.rows.length} 条`, lead: '规则' },
  { label: '其余流量', value: targetLabel(set.value, rules.fallback.name), lead: '其余流量' },
  { label: '分组', value: `${groups.value.length} 个`, hideMobile: true },
])

const query = ref('')
const target = ref('')
const targets = computed(() => [
  { value: '', label: '全部去向' },
  ...[...new Set(rules.rows.flatMap(({ outbound }) => outbound?.name ?? []))].map((name) => ({ value: name, label: targetLabel(set.value, name) })),
])
const shown = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return rules.rows.filter(({ raw, outbound, conditions }) => (!target.value || outbound?.name === target.value)
    && [raw, ...conditions.map(({ label, value }) => `${label} ${value}`), outbound ? targetLabel(set.value, outbound.name) : ''].join('\n').toLowerCase().includes(keyword))
})

function done(text: string): void {
  // 新加的不能被筛选挡住
  if (rules.adding) query.value = target.value = ''
  rules.done(text)
}

const templates = ref(false)
function startTest(): void {
  void edit('test')
}
function closePane(): void {
  if (key.value === 'test') test.cancel()
  void edit('')
}
watch(key, (value, previous) => { if (previous === 'test' && value !== 'test') test.cancel() })
watch(() => status.value, (value) => { if (value.kind === 'saved' && value.text === '已保存并重载') test.clear() })
onBeforeUnmount(() => test.cancel())
watch([() => highlight.value.index, () => shown.value], async ([index]) => {
  if (index == null) return
  if (index >= 0 && !shown.value.some((row) => row.index === index)) query.value = target.value = ''
  await nextTick()
  document.querySelector('.cf-row.hit')?.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })
const appliedQuery = ref('')
watch([() => route.query.rule, () => route.query.test, loading], async () => {
  if (loading.value) return
  const rule = typeof route.query.rule === 'string' ? route.query.rule : ''
  const requested = typeof route.query.test === 'string' ? route.query.test : ''
  const signature = `${rule}\u0000${requested}`
  if (signature === appliedQuery.value) return
  appliedQuery.value = signature
  if (rule) {
    const found = findRuleIndex(rules.rows, rule)
    ruleMissing.value = found === null
    if (found !== null) void rules.edit(found)
    return
  }
  ruleMissing.value = false
  if (requested) {
    test.target.value = requested
    await edit('test')
    if (key.value === 'test') await test.run()
  }
}, { immediate: true })
function useTemplate(body: string): void {
  content.value = setSectionBody(content.value, 'routing', body)
  key.value = ''
  templates.value = false
}
</script>

<template>
  <div class="cf">
    <UiPageHeader title="分流规则">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template v-if="!loading" #actions>
        <PageAction v-if="phone" :icon="Plus" label="添加规则" @click="rules.edit('new')" />
        <PageAction v-if="phone" :icon="FlaskConical" label="规则测试" @click="startTest" />
        <SectionPlans kind="routing" :replaces="`${rules.rows.length} 条规则`" :phone="phone" :extra="[{ value: 'templates', label: '常用模板' }]" @applied="key = ''" @extra="templates = true" />
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" @click="templates = true">常用模板</button>
          <PageAction :icon="FlaskConical" label="规则测试" @click="startTest" />
          <PageAction :icon="Plus" label="添加规则" @click="rules.edit('new')" />
        </template>
      </template>
    </UiPageHeader>
    <PageNotice v-if="enableError" :notice="{ tone: 'err', lines: [enableError] }" />
    <p v-if="ruleMissing" class="ed-hint cf-missing" role="status">现在的配置里没有这条规则，可能已经改了或删了。</p>
    <UiCard v-if="loading" flush><UiSkeleton :lines="8" label="正在读取分流规则" /></UiCard>
    <EditSplit v-else :open="Boolean(rules.editor) || key === 'test'" :label="key === 'test' ? '规则测试' : rules.editor?.title ?? ''" @close="closePane">
      <UiCard flush class="cf-card">
        <UiEmpty v-if="!rules.rows.length" :icon="GitBranch" title="还没有规则，所有连接都按「其余流量」走">
          <div class="cf-actions">
            <button class="ui-btn ui-btn--secondary" type="button" @click="templates = true">常用模板</button>
            <button class="ui-btn ui-btn--secondary" type="button" @click="rules.edit('new')">添加规则</button>
          </div>
        </UiEmpty>
        <template v-else>
          <div class="cf-bar rule-bar">
            <label class="ui-input"><Search :size="16" aria-hidden="true" /><input v-model="query" type="search" :placeholder="phone ? '搜索' : '搜索域名、地址或去向'" aria-label="搜索规则"></label>
            <UiSelect v-model="target" :options="targets" label="按去向筛选" />
          </div>
          <div class="cf-head" aria-hidden="true"><span>#</span><span>条件，从上往下看，第一条符合的生效</span><span>去向</span></div>
          <p v-if="!shown.length" class="cf-none">没有找到匹配的规则</p>
        </template>
        <RuleList :rules="rules" :shown="shown" :hit="highlight.index" />
      </UiCard>
      <template #editor>
        <RuleTest v-if="key === 'test'" :test="test" :view="view" :stale="highlight.stale" :port="port" :notice="notice" :action-label="actionLabel" :enabling="enabling" :confirm-enable="confirmEnable" @close="closePane" />
        <RuleEditor v-else-if="rules.editor" :key="`${opened} ${rules.editor.text}`" ref="editor" v-bind="rules.editor" @done="done" @close="edit('')" @action="rules.act" />
      </template>
    </EditSplit>
    <UiSheet :open="templates" label="常用模板" @close="templates = false">
      <RoutingTemplates :groups="groups" :count="rules.rows.length" @apply="useTemplate" @close="templates = false" />
    </UiSheet>
  </div>
</template>
