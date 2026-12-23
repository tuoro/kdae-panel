<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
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
import { useTask } from '../composables/useTask'
import { formatBytes, formatRecentTime } from '../utils/format'
import { GEO_INTERVALS, geoCurrentSource, geoFacts, geoFilePlaces, geoJobText, geoNotice, geoSourceRows, geoSwitchConfirm, type GeoNotice, type GeoSourceRow } from '../utils/geo'

const confirm = useConfirm()
const { key, opened, editor, edit } = useEditing('来源还没保存，现在离开就不会保存。')
const { data, held, loadError, startError, busy, load, start } = useTask<{ status: GeoStatus; job?: InstallJob }>('/api/v1/dae/geo')
const status = computed(() => held.value?.status)
const job = computed(() => data.value?.job)
const schedule = ref<ScheduleStatus>()
/** 正在编辑的自定义来源；列表里没有它的地址，点编辑时再读。 */
const editing = shallowRef<CustomGeoSource>()
/** 清理和恢复不是后台任务，做完才返回。 */
const fixing = ref('')

const locked = computed(() => busy.value || Boolean(fixing.value))
const facts = computed(() => status.value ? geoFacts(status.value, schedule.value) : [])
const rows = computed(() => status.value ? geoSourceRows(status.value, job.value) : [])
const current = computed(() => status.value && geoCurrentSource(status.value))
const notice = computed<GeoNotice | undefined>(() => {
  if (loadError.value instanceof APIError && loadError.value.code === 'geo_update_disabled') return { tone: 'off', lines: [loadError.value.message] }
  if (loadError.value) return { tone: 'err', lines: [`读不到 Geo 数据状态：${loadError.value.message}`], action: '重试' }
  if (fixing.value) return { tone: 'off', lines: [fixing.value] }
  const shown = status.value && geoNotice(status.value, busy.value)
  return startError.value ? { ...shown, tone: 'err', lines: [startError.value, ...shown?.lines ?? []] } : shown
})
onMounted(() => load())

/** 做一件马上有结果的事，做完重新读状态。 */
async function run(failed: string, request: () => Promise<unknown>): Promise<void> {
  startError.value = ''
  try {
    await request()
  } catch (error) {
    startError.value = `${failed}：${(error as Error).message}`
  }
  await load()
}

async function act(): Promise<void> {
  const residual = notice.value?.residual
  if (!residual) return load()
  const accepted = await confirm.ask(residual.path
    ? { title: '恢复更新前的数据？', body: '把更新前的那一份放回原位，dae 正在运行时会重新加载。', confirmLabel: '恢复' }
    : { title: '清理用不到的文件？', body: '只删除上次更新中断留下的文件，正在使用的数据不受影响。', confirmLabel: '清理' })
  if (!accepted) return
  fixing.value = residual.path ? '正在恢复…' : '正在清理…'
  await (residual.path
    ? run('恢复失败', () => postJSON('/api/v1/dae/geo/residuals/restore', { path: residual.path }))
    : run('清理失败', () => postJSON('/api/v1/dae/geo/residuals/cleanup')))
  fixing.value = ''
}

async function use(source: GeoSource): Promise<void> {
  if (source === status.value!.managed?.source || await confirm.ask(geoSwitchConfirm(status.value!, source))) await start('/api/v1/dae/geo', { source })
}

const menu = (using: boolean): UiMenuItem[] => [
  { value: 'edit', label: '编辑' },
  { value: 'delete', label: '删除', danger: true, disabled: using, description: using ? '正在使用，先切换到别的来源' : undefined },
]

async function change({ source }: GeoSourceRow): Promise<void> {
  startError.value = ''
  try {
    const { sources } = await getJSON<{ sources: CustomGeoSource[] }>('/api/v1/dae/geo/sources')
    await edit(source.source)
    if (key.value === source.source) editing.value = sources.find((item) => item.source === source.source)
  } catch (error) {
    startError.value = `读不到 ${source.label} 的地址：${(error as Error).message}`
  }
}

async function remove({ source }: GeoSourceRow): Promise<void> {
  const accepted = await confirm.ask({ title: `删除来源 ${source.label}？`, body: '只删除保存的地址，已经下载的数据不受影响。', confirmLabel: '删除', destructive: true })
  if (!accepted) return
  if (key.value === source.source) key.value = ''
  await run(`没有删掉 ${source.label}`, () => deleteJSON(`/api/v1/dae/geo/sources/${source.source.replace('custom:', '')}`))
}
</script>

<template>
  <div class="sys">
    <UiPageHeader title="Geo 数据">
      <template v-if="status" #meta><UiFacts :facts="facts" /></template>
      <template v-if="status" #actions>
        <button class="ui-btn ui-btn--secondary" type="button" aria-label="立即更新" :disabled="locked || !status.updatable || !current" @click="use(current!)">
          <span v-if="busy" class="ui-spin" aria-hidden="true" /><RefreshCw v-else :size="16" aria-hidden="true" /><span class="sys-action">立即更新</span>
        </button>
      </template>
    </UiPageHeader>

    <PageNotice v-if="notice" :notice="notice" @action="act" />
    <UiCard v-if="!status && !loadError" flush><UiSkeleton :lines="5" label="正在读取 Geo 数据" /></UiCard>

    <EditSplit v-if="status" :open="Boolean(key)" :label="key === 'new' ? '添加来源' : '编辑来源'" @close="edit('')">
      <div class="sys">
        <UiCard flush class="cf-card sys-card">
          <header class="cf-title"><h2>数据文件</h2></header>
          <div v-for="file in status.files" :key="file.name" class="cf-row sr fr">
            <div class="m"><b>{{ file.name }}</b></div>
            <div class="z" :class="{ warn: !file.present }">{{ file.present ? formatBytes(file.size) : '缺少' }}</div>
            <div class="t">{{ file.present ? formatRecentTime(file.modTime) : '' }}</div>
            <div class="d"><div v-for="line in geoFilePlaces(file)" :key="line">{{ line }}</div></div>
          </div>
        </UiCard>

        <UiCard flush class="cf-card sys-card">
          <header class="cf-title">
            <h2>来源</h2>
            <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="edit('new')"><Plus :size="16" aria-hidden="true" />添加来源</button>
          </header>
          <div v-for="row in rows" :key="row.source.source" class="cf-row sr gr" :class="{ on: key === row.source.source || (row.job && busy) }">
            <div class="m">
              <b>{{ row.source.label }}</b>
              <span v-if="row.using" class="ui-tag ui-tag--ok">使用中</span>
            </div>
            <div class="d">
              <JobState v-if="row.job" :job="row.job" :verb="row.using ? '更新' : '切换'" :text="geoJobText(status, row.job)" />
              <template v-else>{{ row.source.note }}</template>
            </div>
            <div class="t">{{ row.source.repositories.join('、') }}</div>
            <div class="a">
              <UiMenu v-if="row.source.custom" :items="menu(row.using)" :label="`${row.source.label} 的操作`" :disabled="locked" @select="$event === 'edit' ? change(row) : remove(row)" />
              <button v-if="!row.using" class="ui-btn ui-btn--sm ui-btn--secondary" type="button" :disabled="locked || !status.updatable" @click="use(row.source.source)">切换</button>
            </div>
          </div>
        </UiCard>

        <AutoUpdate v-model:status="schedule" endpoint="/api/v1/schedule/geo" :intervals="GEO_INTERVALS" hint="使用当前来源。" />
      </div>

      <template #editor>
        <GeoSourceEditor v-if="key === 'new' || editing?.source === key" :key="`${opened} ${key}`" ref="editor" :source="key === 'new' ? undefined : editing" @done="key = ''; load()" @close="edit('')" />
      </template>
    </EditSplit>
  </div>
</template>
