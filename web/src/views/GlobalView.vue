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
import type { DaeOutline, NetworkInterface } from '../types/api'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useMobileViewport } from '../composables/useMobileViewport'
import {
  findGlobalGroup,
  formatDurationZh,
  GLOBAL_FIELD_BY_KEY,
  GLOBAL_FIELD_GROUPS,
  GLOBAL_FIELDS,
  GLOBAL_LEGACY_FIELDS,
  globalFieldDefault,
  readGlobalCapabilities,
  readGlobalState,
  setGlobalValue,
  type GlobalCapabilities,
  type GlobalField,
  type GlobalFieldGroup,
} from '../utils/global'

interface SettingView {
  group: GlobalFieldGroup
  field: GlobalField
  value: string | null
  defaultValue?: string
  written: boolean
  special: boolean
  unsupported: boolean
  legacy: boolean
  changed: boolean
  description: string
  line?: number
  search: string
}

const router = useRouter()
const route = useRoute()
const phone = useMobileViewport(640)
const { loading, content, document } = injectConfigDraft()
const query = ref('')
const capabilities = ref<GlobalCapabilities | null>(null)
const networkInterfaces = ref<NetworkInterface[]>([])
const legacyKeys = new Set(GLOBAL_LEGACY_FIELDS.map((field) => field.key))
const allFields = [...GLOBAL_FIELDS, ...GLOBAL_LEGACY_FIELDS]

const state = computed(() => readGlobalState(content.value))
const originalState = computed(() => readGlobalState(document.value?.content ?? ''))
const searchActive = computed(() => query.value.trim() !== '')
const requestedGroup = computed(() => findGlobalGroup(typeof route.query.group === 'string' ? route.query.group : undefined))
const selectedGroup = computed(() => phone.value ? requestedGroup.value : (requestedGroup.value ?? GLOBAL_FIELD_GROUPS[0]))

function fieldFor(key: string): GlobalField | undefined {
  return GLOBAL_FIELD_BY_KEY.get(key) ?? GLOBAL_LEGACY_FIELDS.find((field) => field.key === key)
}

function buildRows(group: GlobalFieldGroup): SettingView[] {
  const current = state.value
  const original = originalState.value
  const caps = capabilities.value
  const sourceFields = group.key === 'tls' ? [...group.fields, ...GLOBAL_LEGACY_FIELDS] : group.fields
  const rows: SettingView[] = []
  for (const field of sourceFields) {
    const value = current.values[field.key] ?? null
    const written = current.writtenKeys.has(field.key)
    const legacy = legacyKeys.has(field.key)
    const special = current.duplicateKeys.has(field.key) || current.invalidKeys.has(field.key)
    const unsupported = !legacy && caps !== null && !caps.supported.has(field.key)
    if ((legacy || unsupported) && !written && !special) continue
    if (special && !written) continue
    const defaultValue = globalFieldDefault(field, caps)
    let description = field.description
    if (unsupported && !special) description = '当前的 dae 不认识这一项，会拒绝整份配置'
    else if (field.key === 'dial_mode' && !special) {
      const effective = value ?? defaultValue ?? ''
      description = field.options?.find((option) => option.value === effective)?.description ?? field.description
    }
    const changed = !special && value !== (original.values[field.key] ?? null)
    const search = [
      field.key, field.label, field.description, description,
      ...(field.options ?? []).flatMap((option) => [option.value, option.description ?? '']),
    ].join(' ').toLowerCase()
    rows.push({
      group, field, value, defaultValue, written, special, unsupported, legacy, changed, description,
      line: current.entryLines[field.key], search,
    })
  }
  return rows
}

const groupViews = computed(() => GLOBAL_FIELD_GROUPS.map((group) => ({ group, rows: buildRows(group) })))
const selectedRows = computed(() => selectedGroup.value
  ? groupViews.value.find((view) => view.group.key === selectedGroup.value?.key)?.rows ?? []
  : [])
const searchResults = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return []
  return groupViews.value
    .map(({ group, rows }) => ({ group, rows: rows.filter((row) => row.search.includes(needle)) }))
    .filter((result) => result.rows.length > 0)
})

function groupDirty(group: GlobalFieldGroup): boolean {
  const fields = group.key === 'tls' ? [...group.fields, ...GLOBAL_LEGACY_FIELDS] : group.fields
  return fields.some((field) => (state.value.values[field.key] ?? null) !== (originalState.value.values[field.key] ?? null))
}

function summary(group: GlobalFieldGroup): string {
  const values = state.value.values
  const caps = capabilities.value
  const fallback = (key: string) => globalFieldDefault(fieldFor(key)!, caps)
  if (group.key === 'interface') {
    const lan = splitSummary(values.lan_interface ?? null)
    const wanItems = splitSummary(values.wan_interface ?? null)
    const wan = wanItems.includes('auto') ? '自动识别' : wanItems.length ? wanItems.join('、') : '未设置'
    return `局域网 ${lan.length ? lan.join('、') : '未设置'} · 广域网${wan === '自动识别' ? wan : ` ${wan}`}`
  }
  if (group.key === 'check') return `每 ${formatDurationZh(values.check_interval ?? fallback('check_interval') ?? '30s')}检查一次`
  if (group.key === 'tls') return `拨号模式 ${values.dial_mode ?? fallback('dial_mode') ?? 'domain'}`
  if (group.key === 'log') return `日志级别 ${values.log_level ?? fallback('log_level') ?? 'info'}`
  const changed = group.fields.filter((field) => {
    const value = values[field.key]
    if (value === null || value === undefined) return false
    const def = globalFieldDefault(field, caps)
    return def === undefined || value !== def
  }).length
  return changed ? `改过 ${changed} 项` : '全部默认'
}

function splitSummary(value: string | null): string[] {
  if (!value) return []
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))]
}

const facts = computed<UiFact[]>(() => {
  let changed = 0
  for (const field of allFields) {
    const value = state.value.values[field.key]
    if (value === null || value === undefined) continue
    const def = globalFieldDefault(field, capabilities.value)
    if (def === undefined || value !== def) changed += 1
  }
  const interval = state.value.values.check_interval ?? globalFieldDefault(fieldFor('check_interval')!, capabilities.value) ?? '30s'
  return [
    { label: '改过默认值', value: `${changed} 项`, lead: '改过默认值' },
    { label: '节点检查', value: `每 ${formatDurationZh(interval)}`, lead: '节点检查' },
  ]
})

const uneditableNames = computed(() => {
  const names = [...new Set(state.value.unknownKeys.map((item) => item.key))]
  if (state.value.unparsedLines > 0) names.push(`${state.value.unparsedLines} 行读不懂的写法`)
  return names
})
const uneditableCount = computed(() => state.value.unknownKeys.length + state.value.unparsedLines)
const uneditableLine = computed(() => state.value.unknownKeys[0]?.line ?? state.value.firstUnreadableLine ?? 1)

function selectGroup(group: GlobalFieldGroup): void {
  query.value = ''
  if (phone.value) void router.push({ query: { ...route.query, group: group.key } })
  else void router.replace({ query: { ...route.query, group: group.key } })
}

function backToList(): void {
  query.value = ''
  const { group: _group, ...rest } = route.query
  void router.push({ query: rest })
}

function updateField(field: GlobalField, value: string | null): void {
  const next = setGlobalValue(content.value, field.key, value, {
    original: originalState.value.values[field.key] ?? null,
    defaultValue: globalFieldDefault(field, capabilities.value) ?? null,
  })
  if (next !== content.value) content.value = next
}

function goRaw(line: number): void {
  void router.push({ path: '/config', hash: `#L${line}` })
}

async function loadOutline(): Promise<void> {
  try {
    capabilities.value = readGlobalCapabilities(await getJSON<DaeOutline>('/api/v1/dae/outline'))
  } catch {
    capabilities.value = null
  }
}

async function loadInterfaces(): Promise<void> {
  try {
    const list = await getJSON<NetworkInterface[]>('/api/v1/host/interfaces')
    networkInterfaces.value = Array.isArray(list) ? list : []
  } catch {
    networkInterfaces.value = []
  }
}

onMounted(() => {
  void loadOutline()
  void loadInterfaces()
})
</script>

<template>
  <div class="cf set-page">
    <UiPageHeader title="全局设置">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
    </UiPageHeader>

    <UiCard v-if="loading" flush>
      <UiSkeleton :lines="8" label="正在读取全局设置" />
    </UiCard>
    <template v-else>
      <UiCard flush class="set-card">
        <div class="set-layout" :class="{ 'set-layout--list': phone && !selectedGroup }">
          <aside v-if="!phone || !selectedGroup" class="set-nav">
            <label class="ui-input set-search">
              <Search :size="16" aria-hidden="true" />
              <input v-model="query" type="search" placeholder="搜索设置" aria-label="搜索设置" autocomplete="off">
            </label>
            <div v-if="!(phone && searchActive)" class="set-groups">
              <button
                v-for="group in GLOBAL_FIELD_GROUPS" :key="group.key" class="set-i"
                :class="{ on: !searchActive && selectedGroup?.key === group.key }" type="button"
                :aria-current="selectedGroup?.key === group.key ? 'page' : undefined" @click="selectGroup(group)"
              >
                <span>{{ group.label }}<i v-if="groupDirty(group)" class="ui-dot ui-dot--ink" aria-label="有改动" /></span>
                <small>{{ summary(group) }}</small>
                <ChevronRight v-if="phone" :size="16" aria-hidden="true" />
              </button>
            </div>
          </aside>

          <section v-if="!phone || selectedGroup || searchActive" class="set-pane">
            <template v-if="searchActive">
              <p v-if="searchResults.length === 0" class="set-empty">没有找到匹配的设置</p>
              <template v-else>
                <div v-for="result in searchResults" :key="result.group.key" class="set-result-group">
                  <h2>{{ result.group.label }}</h2>
                  <div class="set-rows">
                    <SettingRow
                      v-for="row in result.rows" :key="row.field.key" :field="row.field" :value="row.value"
                      :default-value="row.defaultValue" :written="row.written" :special="row.special"
                      :unsupported="row.unsupported" :legacy="row.legacy" :changed="row.changed" :line="row.line"
                      :interfaces="networkInterfaces" :description="row.description" show-key
                      @update="(value) => updateField(row.field, value)" @go-raw="goRaw"
                    />
                  </div>
                </div>
              </template>
            </template>
            <template v-else-if="selectedGroup">
              <button v-if="phone" class="ui-btn ui-btn--text ui-btn--sm set-back" type="button" @click="backToList">
                <ChevronLeft :size="16" aria-hidden="true" /><span>全部设置</span>
              </button>
              <h2>{{ selectedGroup.label }}</h2>
              <p>{{ selectedGroup.description }}</p>
              <div class="set-rows">
                <SettingRow
                  v-for="row in selectedRows" :key="row.field.key" :field="row.field" :value="row.value"
                  :default-value="row.defaultValue" :written="row.written" :special="row.special"
                  :unsupported="row.unsupported" :legacy="row.legacy" :changed="row.changed" :line="row.line"
                  :interfaces="networkInterfaces" :description="row.description"
                  @update="(value) => updateField(row.field, value)" @go-raw="goRaw"
                />
              </div>
            </template>
          </section>
        </div>
      </UiCard>

      <p v-if="uneditableCount > 0" class="set-unknown">
        <span>还有 {{ uneditableCount }} 项在这里改不了：{{ uneditableNames.join('、') }}</span>
        <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="goRaw(uneditableLine)">去原文改</button>
      </p>
    </template>
  </div>
</template>
