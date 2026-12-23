<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import SettingRow from '../components/config/SettingRow.vue'
import { getJSON } from '../api/client'
import type { NetworkInterface } from '../types/api'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useSettings } from '../composables/useSettings'
import { GLOBAL_FIELDS, GLOBAL_GROUPS, timeText, type GlobalGroup } from '../utils/global'
import type { SettingField } from '../utils/settings'

const route = useRoute()
const router = useRouter()
const phone = useMobileViewport(640)
const { loading } = injectConfigDraft()
const { draft, defaultOf, changed, visible, row, openSource } = useSettings('global', GLOBAL_FIELDS)
const interfaces = ref<NetworkInterface[]>([])
const query = ref('')

const valueOf = (key: string) => draft.value.items.get(key)?.value ?? defaultOf(GLOBAL_FIELDS.get(key)!) ?? ''

/** 改过默认值的项数。 */
const customized = (fields: Iterable<SettingField>) => [...fields].filter((field) => {
  const value = draft.value.items.get(field.key)?.value
  return value && value !== defaultOf(field)
}).length

// 电脑上没写分组就看第一组，手机上先看分组列表
const current = computed(() => GLOBAL_GROUPS.find((group) => group.key === route.query.group) ?? (phone.value ? undefined : GLOBAL_GROUPS[0]))
const keyword = computed(() => query.value.trim().toLowerCase())
const sections = computed(() => (keyword.value ? GLOBAL_GROUPS : current.value ? [current.value] : [])
  .map((group) => ({
    ...group,
    fields: group.fields.filter((field) => visible(field)
      && (!keyword.value || `${field.key} ${field.label} ${field.description}`.toLowerCase().includes(keyword.value))),
  }))
  .filter((group) => group.fields.length))

const facts = computed<UiFact[]>(() => [
  { label: '改过默认值', value: `${customized(GLOBAL_FIELDS.values())} 项`, lead: '改过默认值' },
  { label: '节点检查', value: `每 ${timeText(valueOf('check_interval'))}`, lead: '节点检查' },
])

const interfaceText = (key: string) => {
  const value = valueOf(key).replace(/,\s*/g, '、')
  return value === 'auto' ? '自动识别' : value ? ` ${value}` : '未接管'
}
function summary(group: GlobalGroup): string {
  switch (group.key) {
    case 'interface': return `局域网${interfaceText('lan_interface')} · 广域网${interfaceText('wan_interface')}`
    case 'check': return `每 ${timeText(valueOf('check_interval'))}检查一次`
    case 'tls': return `拨号模式 ${valueOf('dial_mode')}`
    case 'log': return `日志级别 ${valueOf('log_level')}`
    default: {
      const count = customized(group.fields)
      return count ? `改过 ${count} 项` : '全部默认'
    }
  }
}

function openGroup(key?: string): void {
  query.value = ''
  const to = { query: { group: key } }
  void (phone.value ? router.push(to) : router.replace(to))
}

// 读不到也能用，接口名自己填
onMounted(() => { getJSON<NetworkInterface[]>('/api/v1/host/interfaces').then((list) => { interfaces.value = list }, () => {}) })
</script>

<template>
  <div class="cf">
    <UiPageHeader title="全局设置">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
    </UiPageHeader>
    <UiCard v-if="loading" flush><UiSkeleton :lines="8" label="正在读取全局设置" /></UiCard>
    <template v-else>
      <section class="ui-card set">
        <nav v-if="!phone || !current" class="set-nav" aria-label="设置分组">
          <label class="ui-input"><Search :size="16" aria-hidden="true" /><input v-model="query" type="search" placeholder="搜索设置" aria-label="搜索设置"></label>
          <template v-if="!phone || !keyword">
            <button v-for="group in GLOBAL_GROUPS" :key="group.key" class="set-group" type="button" :aria-current="!keyword && group === current || undefined" @click="openGroup(group.key)">
              <span>{{ group.label }}<i v-if="group.fields.some(changed)" class="ui-dot ui-dot--ink" role="img" aria-label="有没保存的修改" /></span>
              <small>{{ summary(group) }}</small>
              <ChevronRight :size="16" aria-hidden="true" />
            </button>
          </template>
        </nav>
        <div v-if="current || keyword" class="set-pane">
          <button v-if="phone && current" class="ui-btn ui-btn--text ui-btn--sm set-back" type="button" @click="openGroup()"><ChevronLeft :size="16" aria-hidden="true" />全部设置</button>
          <p v-if="!sections.length" class="set-none">没有找到匹配的设置</p>
          <section v-for="section in sections" :key="section.key" class="ui-setrows">
            <h2>{{ section.label }}</h2>
            <p v-if="!keyword">{{ section.description }}</p>
            <SettingRow v-for="field in section.fields" :key="field.key" v-bind="row(field)" :interfaces="interfaces" :show-key="Boolean(keyword)" />
          </section>
        </div>
      </section>
      <p v-if="draft.others.length" class="set-others">
        还有 {{ draft.others.length }} 项无法在这里编辑：{{ draft.others.map((item) => item.name).join('、') }}
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openSource(draft.others[0]!.line)">编辑原文</button>
      </p>
    </template>
  </div>
</template>
