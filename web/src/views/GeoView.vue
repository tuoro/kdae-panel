<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Plus, RefreshCw } from '@lucide/vue'
import { APIError, deleteJSON, getJSON, postJSON } from '../api/client'
import type { CustomGeoSource, GeoSource, GeoStatus, InstallJob, ScheduleStatus } from '../types/api'
import AutoUpdate from '../components/AutoUpdate.vue'
import EditSplit from '../components/config/EditSplit.vue'
import GeoSourceEditor from '../components/geo/GeoSourceEditor.vue'
import JobState from '../components/JobState.vue'
import PageNotice from '../components/PageNotice.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiFacts from '../components/ui/UiFacts.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { useConfirm } from '../composables/useConfirm'
import { useEditing } from '../composables/useEditing'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useTask } from '../composables/useTask'
import { GEO_INTERVALS, geoFacts, geoFileRows, geoNotice, geoSourceRows, geoSwitchConfirm, type GeoNotice, type GeoSourceRow } from '../utils/geo'

type ShownNotice = Omit<GeoNotice, 'act'> & { act?: GeoNotice['act'] | 'retry' | 'sources' }

const confirm = useConfirm()
const mobile = useMobileViewport(640)
const { key, opened, editor, edit } = useEditing('来源还没保存，现在离开就不会保存。')

const { data, held, loadError, startError, busy, load, start } = useTask<{ status: GeoStatus; job?: InstallJob }>('/api/v1/dae/geo', () => { void readSources() })
const status = computed(() => held.value?.status)
const job = computed(() => data.value?.job)
const schedule = ref<ScheduleStatus>()
const sources = ref<CustomGeoSource[]>([])
const sourcesError = ref('')
const acting = ref<'' | 'cleanup' | 'restore'>('')
const actingError = ref('')
const locked = computed(() => busy.value || Boolean(acting.value))

const facts = computed(() => (status.value ? geoFacts(status.value, schedule.value) : []))
const files = computed(() => (status.value ? geoFileRows(status.value.files) : []))
const rows = computed(() => (status.value ? geoSourceRows(status.value, job.value) : []))
const currentSource = computed(() => {
  const state = status.value
  const source = state?.managed?.source ?? state?.defaultSource
  return source && state?.sources.some((item) => item.source === source) ? source : undefined
})
const editingSource = computed(() => sources.value.find((item) => item.source === key.value))
const editingTitle = computed(() => (editingSource.value ? `来源 ${editingSource.value.label}` : '添加来源'))

const notice = computed<ShownNotice | undefined>(() => {
  const error = loadError.value
  if (error instanceof APIError && error.code === 'geo_update_disabled') return { tone: 'off', lines: [error.message] }
  if (error) return { tone: 'err', lines: [`读不到 Geo 数据状态：${error.message}`], action: '重试', act: 'retry' }
  if (startError.value) return { tone: 'err', lines: [startError.value] }
  if (acting.value) return { tone: 'off', lines: [acting.value === 'cleanup' ? '正在清理…' : '正在恢复…'] }
  if (actingError.value) {
    const base = status.value && geoNotice(status.value, job.value)
    return { ...base, tone: 'err', lines: [actingError.value, ...(base?.lines ?? [])] }
  }
  const shown = status.value && geoNotice(status.value, job.value)
  if (shown) return shown
  if (sourcesError.value) return { tone: 'err', lines: [`读不到自定义来源：${sourcesError.value}`], action: '重试', act: 'sources' }
  return undefined
})

async function readSources(): Promise<void> {
  try {
    sources.value = (await getJSON<{ sources: CustomGeoSource[] }>('/api/v1/dae/geo/sources')).sources
    sourcesError.value = ''
  } catch (error) {
    sourcesError.value = (error as Error).message
  }
}
onMounted(() => { void load(); void readSources() })

function act(): void {
  const shown = notice.value
  if (shown?.act === 'retry') void load()
  else if (shown?.act === 'sources') void readSources()
  else if (shown?.act === 'cleanup') void resolve('cleanup')
  else if (shown?.act === 'restore') void resolve('restore', shown.path)
}

async function updateNow(): Promise<void> {
  const state = status.value
  const source = currentSource.value
  if (!state || !source) return
  if (state.managed?.source !== source && !(await confirm.ask(geoSwitchConfirm(state, source)))) return
  await start('/api/v1/dae/geo', { source })
}

async function switchTo(source: GeoSource): Promise<void> {
  if (status.value && await confirm.ask(geoSwitchConfirm(status.value, source))) await start('/api/v1/dae/geo', { source })
}

async function resolve(kind: 'cleanup' | 'restore', path?: string): Promise<void> {
  if (kind === 'restore' && !path) return
  const count = (status.value?.residuals ?? []).filter((item) => item.deletable).length
  const accepted = await confirm.ask(kind === 'cleanup'
    ? { title: '清理 Geo 残留？', body: `会删掉 ${count} 个临时文件，正在使用的数据不受影响。`, confirmLabel: '清理' }
    : { title: '恢复更新前的 Geo 数据？', body: '会把更新前的一份放回原位。dae 正在运行时会重新加载。', confirmLabel: '恢复' })
  if (!accepted) return
  acting.value = kind
  actingError.value = ''
  startError.value = ''
  try {
    if (kind === 'cleanup') await postJSON('/api/v1/dae/geo/residuals/cleanup')
    else await postJSON('/api/v1/dae/geo/residuals/restore', { path })
  } catch (error) {
    actingError.value = `${kind === 'cleanup' ? '清理' : '恢复'}失败：${(error as Error).message}`
  } finally {
    acting.value = ''
    await load()
  }
}

function menuItems(row: GeoSourceRow): UiMenuItem[] {
  return [
    { value: 'edit', label: '编辑' },
    { value: 'delete', label: '删除', danger: true, disabled: row.using, description: row.using ? '这个来源正在使用，先切换到别的来源再删。' : undefined },
  ]
}

function sourceMenu(row: GeoSourceRow, action: string): void {
  if (action === 'edit') void editSource(row.source.source)
  else void removeSource(row)
}

async function editSource(source: GeoSource): Promise<void> {
  if (source.startsWith('custom:') && !sources.value.some((item) => item.source === source)) {
    await readSources()
    if (!sources.value.some((item) => item.source === source)) return
  }
  await edit(source)
}

async function removeSource(row: GeoSourceRow): Promise<void> {
  const item = sources.value.find((each) => each.source === row.source.source)
  const accepted = await confirm.ask({
    title: `删除来源 ${row.source.label}？`, body: '只删除面板保存的链接，不删除已经落盘的 geoip.dat 或 geosite.dat。', confirmLabel: '删除', destructive: true,
  })
  if (!accepted) return
  startError.value = ''
  try {
    await deleteJSON(`/api/v1/dae/geo/sources/${item?.id ?? row.source.source.slice(7)}`)
    if (key.value === row.source.source) key.value = ''
    await Promise.all([load(), readSources()])
  } catch (error) {
    startError.value = `没有删掉 ${row.source.label}：${(error as Error).message}`
  }
}

async function saved(): Promise<void> {
  key.value = ''
  await Promise.all([load(), readSources()])
}
</script>

<template>
  <div class="sys">
    <UiPageHeader title="Geo 数据">
      <template v-if="status" #meta><UiFacts :facts="facts" /></template>
      <template v-if="status" #actions>
        <button class="ui-btn ui-btn--secondary" type="button" aria-label="立即更新" :disabled="locked || !status?.updatable || !currentSource" @click="updateNow">
          <span v-if="busy" class="ui-spin" aria-hidden="true" /><RefreshCw v-else :size="16" aria-hidden="true" /><span class="sys-action">立即更新</span>
        </button>
      </template>
    </UiPageHeader>

    <PageNotice v-if="notice" :notice="notice" @action="act" />

    <UiCard v-if="!status && !loadError" flush class="cf-card sys-card"><UiSkeleton :lines="5" label="正在读取 Geo 数据" /></UiCard>

    <EditSplit v-if="status" :open="Boolean(key)" :label="editingTitle" @close="edit('')">
      <div class="sys">
        <UiCard flush class="cf-card sys-card">
          <header class="cf-title"><h2>数据文件</h2></header>
          <div v-for="file in files" :key="file.name" class="cf-row sr fr">
            <div class="m"><b>{{ file.name }}</b></div>
            <span class="sz" :class="{ warn: file.missing }">{{ file.size }}</span>
            <span class="t">{{ file.time }}</span>
            <span class="d">{{ file.path }}<small v-for="note in file.notes" :key="note">{{ note }}</small></span>
          </div>
        </UiCard>

        <UiCard flush class="cf-card sys-card">
          <header class="cf-title">
            <h2>来源</h2>
            <button v-if="mobile" class="ui-icon-btn ui-icon-btn--sm" type="button" aria-label="添加来源" @click="edit('new')"><Plus :size="16" aria-hidden="true" /></button>
            <button v-else class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="edit('new')"><Plus :size="16" aria-hidden="true" />添加来源</button>
          </header>
          <div v-for="row in rows" :key="row.source.source" class="cf-row sr gr" :class="{ on: key === row.source.source }">
            <div class="m">
              <b>{{ row.source.label }}</b>
              <span v-if="row.using" class="ui-tag ui-tag--ok">使用中</span>
            </div>
            <div class="d">
              <JobState v-if="row.job" :job="row.job" :verb="row.verb" :text="row.text" />
              <template v-else>{{ row.source.note }}</template>
            </div>
            <div class="t">{{ row.source.repositories.join('、') }}</div>
            <div class="a">
              <UiMenu v-if="row.source.custom" :items="menuItems(row)" size="md" label="来源操作" :disabled="locked" @select="sourceMenu(row, $event)" />
              <button v-if="!row.using" class="ui-btn ui-btn--sm ui-btn--secondary" type="button" :disabled="locked || !status?.updatable" @click="switchTo(row.source.source)">切换</button>
            </div>
          </div>
        </UiCard>

        <AutoUpdate v-model:status="schedule" endpoint="/api/v1/schedule/geo" :intervals="GEO_INTERVALS" hint="使用当前来源。更新时会重载 dae，已有连接不会断开。" :disabled="!status?.updatable" />
      </div>

      <template #editor>
        <GeoSourceEditor v-if="key === 'new' || editingSource" :key="`${opened} ${key}`" ref="editor" :source="editingSource" @done="saved" @close="edit('')" />
      </template>
    </EditSplit>
  </div>
</template>
