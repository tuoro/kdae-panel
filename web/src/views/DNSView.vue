<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import EditSplit from '../components/config/EditSplit.vue'
import FixedTTL from '../components/config/FixedTTL.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import RuleList from '../components/config/RuleList.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import SettingRow from '../components/config/SettingRow.vue'
import Unparsed from '../components/config/Unparsed.vue'
import UpstreamEditor from '../components/config/UpstreamEditor.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useEntries } from '../composables/useEntries'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useRules } from '../composables/useRules'
import { useSettings } from '../composables/useSettings'
import { DNS_FIELDS, requestRules, responseRules } from '../utils/dns'

const phone = useMobileViewport(640)
const { loading } = injectConfigDraft()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const { supported, visible, row: setting } = useSettings('dns', DNS_FIELDS)

const { rows: upstreams, current: upstream, others, usesOf, unparsed, open, add, save, remove } = useEntries('upstream', editing)
const names = computed(() => [...new Set(upstreams.value.flatMap(({ name }) => name || []))])

const lists = [
  { note: '收到查询时，交给哪个上游', rules: useRules(computed(() => requestRules(names.value)), editing) },
  { note: '收到应答后，接受还是换个上游重查', rules: useRules(computed(() => responseRules(names.value)), editing) },
]
const rules = computed(() => lists.find((list) => list.rules.editor)?.rules)

const upstreamTitle = computed(() => upstream.value?.entry ? `上游 ${upstream.value.name}` : '添加上游')

const facts = computed<UiFact[]>(() => [
  { label: '上游', value: `${upstreams.value.length} 个`, lead: '上游' },
  ...lists.map((list) => ({ label: list.rules.set.noun, value: `${list.rules.rows.length} 条`, lead: list.rules.set.noun })),
])
</script>

<template>
  <div class="cf">
    <UiPageHeader title="DNS">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template v-if="!loading" #actions><SectionPlans kind="dns" replaces="DNS 设置" :phone="phone" @applied="key = ''" /></template>
    </UiPageHeader>
    <UiCard v-if="loading" flush><UiSkeleton :lines="8" label="正在读取 DNS 设置" /></UiCard>
    <EditSplit v-else :open="Boolean(rules || upstream)" :label="rules?.editor?.title ?? upstreamTitle" @close="edit('')">
      <UiCard flush class="cf-card">
        <header class="cf-title">
          <h2>上游</h2>
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="add"><Plus :size="14" aria-hidden="true" />添加上游</button>
        </header>
        <button
          v-for="item in upstreams" :key="item.key" class="cf-row cf-up" :class="{ on: item.key === key }" type="button"
          @click="open(item)"
        >
          <span class="cf-main"><b>{{ item.name || '没有名称' }}</b><i v-if="item.changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" /></span>
          <span class="cf-up__url">{{ item.entry.value }}</span>
          <small>{{ usesOf(item.name) ? `用在 ${usesOf(item.name)} 处` : '没有用到' }}</small>
        </button>
        <p v-if="!upstreams.length" class="cf-none">还没有上游</p>
        <Unparsed :lines="unparsed" />
      </UiCard>
      <UiCard v-for="list in lists" :key="list.rules.set.path" flush class="cf-card">
        <header class="cf-title">
          <h2>{{ list.rules.set.noun }}</h2>
          <small>{{ list.note }}</small>
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" :aria-label="`添加${list.rules.set.noun}`" @click="list.rules.edit('new')"><Plus :size="14" aria-hidden="true" />{{ phone ? '添加' : '添加规则' }}</button>
        </header>
        <RuleList :rules="list.rules" />
      </UiCard>
      <UiCard flush class="cf-card">
        <header class="cf-title"><h2>缓存与监听</h2></header>
        <div class="ui-setrows cf-settings">
          <template v-for="field in DNS_FIELDS.values()" :key="field.key">
            <FixedTTL v-if="field.key === 'bind' && supported('fixed_domain_ttl')" />
            <SettingRow v-if="visible(field)" v-bind="setting(field)" />
          </template>
        </div>
      </UiCard>
      <template #editor>
        <RuleEditor v-if="rules?.editor" :key="`${opened} ${rules.editor.text}`" ref="editor" v-bind="rules.editor" @done="rules.done" @close="edit('')" @action="rules.act" />
        <UpstreamEditor
          v-else-if="upstream" :key="`${opened} ${upstream.name} ${upstream.entry?.value}`" ref="editor" :title="upstreamTitle" :name="upstream.name" :url="upstream.entry?.value ?? ''"
          :others="others" :uses="usesOf(upstream.name)" @done="save" @close="edit('')" @remove="remove"
        />
      </template>
    </EditSplit>
  </div>
</template>
