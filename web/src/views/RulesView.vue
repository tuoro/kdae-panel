<script setup lang="ts">
import { computed, ref } from 'vue'
import { GitBranch, Plus, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import EditSplit from '../components/config/EditSplit.vue'
import RoutingTemplates from '../components/config/RoutingTemplates.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import RuleList from '../components/config/RuleList.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useRules } from '../composables/useRules'
import { parseGroups, setSectionBody } from '../utils/daeconf'
import { routingRules } from '../utils/routing'
import { targetLabel } from '../utils/rules'

const phone = useMobileViewport(640)
const { loading, content } = injectConfigDraft()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const groups = computed(() => parseGroups(content.value).map(({ name }) => name))
const set = computed(() => routingRules(groups.value))
const rules = useRules(set, editing)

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
        <button v-if="phone" class="ui-icon-btn" type="button" aria-label="添加规则" title="添加规则" @click="rules.edit('new')"><Plus :size="16" aria-hidden="true" /></button>
        <SectionPlans kind="routing" :replaces="`${rules.rows.length} 条规则`" :phone="phone" :extra="[{ value: 'templates', label: '常用模板' }]" @applied="key = ''" @extra="templates = true" />
        <template v-if="!phone">
          <button class="ui-btn ui-btn--secondary" type="button" @click="templates = true">常用模板</button>
          <button class="ui-btn ui-btn--secondary" type="button" @click="rules.edit('new')"><Plus :size="14" aria-hidden="true" />添加规则</button>
        </template>
      </template>
    </UiPageHeader>
    <UiCard v-if="loading" flush><UiSkeleton :lines="8" label="正在读取分流规则" /></UiCard>
    <EditSplit v-else :open="Boolean(rules.editor)" :label="rules.editor?.title ?? ''" @close="edit('')">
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
        <RuleList :rules="rules" :shown="shown" />
      </UiCard>
      <template #editor>
        <RuleEditor v-if="rules.editor" :key="`${opened} ${rules.editor.text}`" ref="editor" v-bind="rules.editor" @done="done" @close="edit('')" @action="rules.act" />
      </template>
    </EditSplit>
    <UiSheet :open="templates" label="常用模板" @close="templates = false">
      <RoutingTemplates :groups="groups" :count="rules.rows.length" @apply="useTemplate" @close="templates = false" />
    </UiSheet>
  </div>
</template>
