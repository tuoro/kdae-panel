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
import UpstreamEditor from '../components/config/UpstreamEditor.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useRules } from '../composables/useRules'
import { useSettings } from '../composables/useSettings'
import { lineAt, readSection, removeLine } from '../utils/daeconf'
import { DNS_FIELDS, requestRules, responseRules, saveUpstream, UPSTREAM } from '../utils/dns'
import { findReferences } from '../utils/references'

const phone = useMobileViewport(640)
const { loading, content, document } = injectConfigDraft()
const editing = useEditing()
const { key, opened, editor, edit } = editing
const { supported, visible, row: setting, openSource } = useSettings('dns', DNS_FIELDS)

const section = computed(() => readSection(content.value, UPSTREAM))
const savedUpstreams = computed(() => new Set(readSection(document.value?.content ?? '', UPSTREAM).entries.map(({ tag, value }) => `${tag} ${value}`)))
const upstreams = computed(() => section.value.entries.map((entry, index) => ({
  entry, key: `${UPSTREAM} ${index}`, name: entry.tag ?? '', url: entry.value,
  uses: entry.tag ? findReferences(content.value, 'upstream', entry.tag).length : 0, changed: !savedUpstreams.value.has(`${entry.tag} ${entry.value}`),
})))
const names = computed(() => [...new Set(upstreams.value.flatMap(({ name }) => name || []))])

const lists = [
  { note: '收到查询时，交给哪个上游', rules: useRules(computed(() => requestRules(names.value)), editing) },
  { note: '拿到结果后，采用还是换个上游再查', rules: useRules(computed(() => responseRules(names.value)), editing) },
]
const rules = computed(() => lists.find((list) => list.rules.editor)?.rules)

/** 正在改的上游；新加的两样都是空的。 */
const upstream = computed(() => key.value === `${UPSTREAM} new` ? { entry: undefined, name: '', url: '', uses: 0 } : upstreams.value.find((item) => item.key === key.value))
const upstreamTitle = computed(() => upstream.value?.entry ? `上游 ${upstream.value.name}` : '添加上游')

function saveOne(name: string, url: string): void {
  content.value = saveUpstream(content.value, name, url, upstream.value?.entry)
  key.value = ''
}

function removeOne(): void {
  const { lineStart, lineEnd } = upstream.value!.entry!
  content.value = removeLine(content.value, lineStart, lineEnd)
  key.value = ''
}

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
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="edit(`${UPSTREAM} new`)"><Plus :size="14" aria-hidden="true" />添加上游</button>
        </header>
        <button
          v-for="item in upstreams" :key="item.key" class="cf-row cf-up" :class="{ on: item.key === key }" type="button"
          @click="item.entry.editable ? edit(item.key) : openSource(lineAt(content, item.entry.lineStart))"
        >
          <span class="cf-main"><b>{{ item.name || '没有名称' }}</b><i v-if="item.changed" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" /></span>
          <span class="cf-up__url">{{ item.url }}</span>
          <small>{{ item.uses ? `用在 ${item.uses} 处` : '没有用到' }}</small>
        </button>
        <p v-if="!upstreams.length" class="cf-none">还没有上游</p>
        <p v-if="section.unparsed.length" class="cf-none">
          还有 {{ section.unparsed.length }} 行在这里改不了
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openSource(lineAt(content, section.unparsed[0]))">去原文改</button>
        </p>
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
          v-else-if="upstream" :key="`${opened} ${upstream.name} ${upstream.url}`" ref="editor" :title="upstreamTitle" :name="upstream.name" :url="upstream.url"
          :others="names.filter((name) => name !== upstream!.name)" :uses="upstream.uses" @done="saveOne" @close="edit('')" @remove="removeOne"
        />
      </template>
    </EditSplit>
  </div>
</template>
