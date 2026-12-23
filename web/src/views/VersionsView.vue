<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { PackageSearch, RefreshCw, RotateCcw, Trash2 } from '@lucide/vue'
import { APIError, deleteJSON, getJSON } from '../api/client'
import type { GitHubCredentialStatus, InstallJob, InstallProvision, InstallStatus, UpstreamSource, UpstreamVersion, VersionListResponse } from '../types/api'
import JobState from '../components/JobState.vue'
import PageNotice from '../components/PageNotice.vue'
import UninstallSheet from '../components/versions/UninstallSheet.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts from '../components/ui/UiFacts.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiTabs from '../components/ui/UiTabs.vue'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useTask } from '../composables/useTask'
import { formatBytes, formatRecentTime } from '../utils/format'
import { jobFailed } from '../utils/job'
import type { Notice } from '../utils/notice'
import { installed, SOURCE_NAMES, versionFacts, versionLabel, versionNotice, versionRows, type VersionLists, type VersionRow } from '../utils/versions'

const TABS = Object.entries(SOURCE_NAMES).map(([value, label]) => ({ value, label }))
const HINTS: Record<UpstreamSource, string> = { kdae: 'kdae 分支的自动构建，GitHub 保留 90 天', official: '正式发布的版本' }

const router = useRouter()
const confirm = useConfirm()
const mobile = useMobileViewport(640)
const { data, loadError, startError, busy, load, start } = useTask<{ status: InstallStatus; provision?: InstallProvision; job?: InstallJob }>('/api/v1/dae/install', () => reload())

const source = ref<UpstreamSource>('kdae')
/** 读过的来源留着，来回切换不用再读。 */
const lists = reactive<VersionLists>({})
const reading = reactive<Partial<Record<UpstreamSource, number>>>({})
let reads = 0
const hasToken = ref(false)
const all = ref(false)
const deleting = ref(false)
const uninstalling = ref(false)

/** 任务进行中状态会来回变，页面停在开始前的样子，结束了再换。 */
const status = shallowRef<InstallStatus>()
watch(data, (next) => { if (!status.value || !busy.value) status.value = next?.status }, { flush: 'sync' })
const job = computed(() => data.value?.job)
const list = computed(() => lists[source.value])
const disabled = computed(() => loadError.value instanceof APIError && loadError.value.code === 'dae_install_disabled')
const locked = computed(() => busy.value || deleting.value)
const facts = computed(() => status.value ? versionFacts(status.value, lists) : [])
const rows = computed(() => status.value ? versionRows(status.value, lists, source.value, job.value, all.value) : [])
/** 官方的版本没有说明，不留中间那一列。 */
const described = computed(() => !!list.value?.versions.some((version) => version.description || version.cachedOnly))
const notice = computed<Notice | undefined>(() => {
  if (disabled.value) return { tone: 'off', lines: [loadError.value!.message] }
  if (loadError.value) return { tone: 'err', lines: [`读不到 dae 状态：${loadError.value.message}`], action: '重试' }
  if (startError.value) return { tone: 'err', lines: [startError.value] }
  return status.value && versionNotice(status.value, data.value?.provision, job.value, list.value, hasToken.value)
})
const uninstallBlocked = computed(() => status.value?.drifted ? 'dae 被面板以外的程序替换过，先在这里重新安装一个版本'
  : status.value?.managed ? '' : '不是由面板安装的，不能在这里卸载')
const menu = computed<UiMenuItem[]>(() => [
  ...(mobile.value && status.value?.rollbackAvailable ? [{ value: 'rollback', label: '回退到上一版' }] : []),
  ...(status.value?.ready ? [{ value: 'uninstall', label: '卸载 dae', danger: true, disabled: !!uninstallBlocked.value, description: uninstallBlocked.value }] : []),
])

async function read(target: UpstreamSource): Promise<void> {
  const ticket = reading[target] = ++reads
  let next: VersionListResponse
  try {
    next = await getJSON(`/api/v1/dae/versions?source=${target}&limit=30`)
    if (next.limited) hasToken.value = (await getJSON<{ status: GitHubCredentialStatus }>('/api/v1/settings/github')).status.configured
  } catch (error) {
    next = { versions: lists[target]?.versions ?? [], error: (error as Error).message }
  }
  // 后来又读了一次，这一份就过时了。
  if (reading[target] !== ticket) return
  lists[target] = next
  delete reading[target]
}
const reload = () => { for (const name of Object.keys(lists)) void read(name as UpstreamSource) }
function refresh(): void {
  startError.value = ''
  void load()
  reload()
}

function choose(next: UpstreamSource): void {
  source.value = next
  all.value = false
  if (!lists[next] && !reading[next]) void read(next)
}

async function open(): Promise<void> {
  await load()
  if (!status.value) return
  const current = installed(status.value)?.source
  if (current) void read(current)
  const task = busy.value || jobFailed(job.value) ? job.value?.source as UpstreamSource : undefined
  choose(task || current || 'kdae')
}
onMounted(open)

function act(): void {
  if (loadError.value) void open()
  else if (list.value?.limited) void router.push('/settings#github')
  else void read(source.value)
}

async function install({ version, action }: VersionRow): Promise<void> {
  const { serviceActive } = status.value!
  const provision = data.value?.provision
  const download = version.cached ? '' : '先下载并校验，再'
  const accepted = await confirm.ask(action === '安装' ? {
    title: `安装 ${version.label}`,
    body: [`${download}把 dae 装到 ${provision?.binaryPath}，并写入服务和 Geo 数据。`, '装好后不会自动启动，先写好配置再启动。'],
    items: provision?.notes,
    confirmLabel: '安装',
  } : {
    title: `${action}到 ${version.label}`,
    body: serviceActive
      ? [`${download}用新版本检查现在的配置，通过后重启 dae，连接会断开几秒。`, `失败时自动回退到 ${versionLabel(status.value!)}。`]
      : [`${download}用新版本检查现在的配置，通过后替换。dae 没有运行，替换后也不会启动。`],
    confirmLabel: action!,
  })
  if (accepted) await start('/api/v1/dae/install', { source: version.source, ref: version.ref, label: version.label })
}

async function rollback(): Promise<void> {
  const accepted = await confirm.ask({
    title: '回退到上一版？',
    body: status.value!.serviceActive ? '用上一版检查现在的配置，通过后重启 dae，连接会断开几秒。' : '用上一版检查现在的配置，通过后替换。dae 没有运行，替换后也不会启动。',
    confirmLabel: '回退',
  })
  if (accepted) await start('/api/v1/dae/rollback')
}

async function remove(version: UpstreamVersion): Promise<void> {
  const accepted = await confirm.ask({
    title: `删除已下载的 ${version.label}？`, body: `会释放 ${formatBytes(version.cachedBytes)}，要用时再重新下载。`, confirmLabel: '删除', destructive: true,
  })
  if (!accepted) return
  deleting.value = true
  startError.value = ''
  try {
    await deleteJSON('/api/v1/dae/cache', { source: version.source, ref: version.ref })
    await read(version.source)
  } catch (error) {
    startError.value = `没有删掉 ${version.label}：${(error as Error).message}`
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="sys">
    <UiPageHeader title="dae 版本">
      <template v-if="status" #meta><UiFacts :facts="facts" /></template>
      <template v-if="status" #actions>
        <button class="ui-btn ui-btn--secondary" type="button" aria-label="检查更新" :disabled="locked || !!reading[source]" @click="refresh">
          <span v-if="list && reading[source]" class="ui-spin" aria-hidden="true" /><RefreshCw v-else :size="16" aria-hidden="true" /><span class="sys-action">检查更新</span>
        </button>
        <button v-if="!mobile && status.rollbackAvailable" class="ui-btn ui-btn--secondary" type="button" :disabled="locked" @click="rollback">
          <RotateCcw :size="16" aria-hidden="true" />回退到上一版
        </button>
        <UiMenu v-if="menu.length" :items="menu" size="md" label="dae 版本操作" :disabled="locked" @select="$event === 'rollback' ? rollback() : uninstalling = true" />
      </template>
    </UiPageHeader>

    <PageNotice v-if="notice" :notice="notice" @action="act" />

    <UiCard v-if="!loadError || status" flush class="cf-card sys-card">
      <div class="sys-bar">
        <UiTabs :model-value="source" :items="TABS" label="版本来源" variant="segment" @update:model-value="choose($event as UpstreamSource)" />
        <small>{{ HINTS[source] }}</small>
      </div>
      <UiSkeleton v-if="!list" :lines="5" label="正在读取版本列表" />
      <UiEmpty v-else-if="!rows.length" :icon="PackageSearch" title="没有可以显示的版本" desc="这个来源还没有已下载的版本。" />
      <template v-else>
        <div v-for="row in rows" :key="row.version.ref" class="cf-row sr" :class="[described ? 'vr' : 'vo', { on: row.job && busy }]">
          <div class="m">
            <b>{{ row.version.label }}</b>
            <span v-for="tag in row.tags" :key="tag.text" class="ui-tag" :class="tag.tone && `ui-tag--${tag.tone}`">{{ tag.text }}</span>
          </div>
          <div v-if="row.job || described" class="d">
            <JobState
              v-if="row.job" :job="row.job" :verb="row.action ?? '切换'"
              :text="row.job.phase === 'downloading' ? '正在下载并校验' : status?.serviceActive ? '正在检查配置并重启 dae' : '正在安装'"
            />
            <template v-else>{{ row.text }}</template>
          </div>
          <div v-if="described || !row.job" class="t">{{ row.version.publishedAt && formatRecentTime(row.version.publishedAt) }}</div>
          <div v-if="row.action" class="a">
            <button v-if="row.deletable" class="ui-icon-btn ui-icon-btn--sm" type="button" :aria-label="`删除已下载的 ${row.version.label}`" title="删除已下载的文件" :disabled="locked" @click="remove(row.version)">
              <Trash2 :size="16" aria-hidden="true" />
            </button>
            <button
              class="ui-btn ui-btn--sm" :class="row.primary ? 'ui-btn--primary' : 'ui-btn--secondary'" type="button"
              :disabled="locked || !(status?.ready || data?.provision?.possible)" @click="install(row)"
            >{{ row.job && busy ? `${row.action}中…` : row.action }}</button>
          </div>
        </div>
        <div v-if="rows.length < list.versions.length" class="sys-more">
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="all = true">显示全部 {{ list.versions.length }} 个版本</button>
        </div>
      </template>
    </UiCard>

    <UninstallSheet :open="uninstalling" @close="uninstalling = false" @confirm="uninstalling = false; start('/api/v1/dae/uninstall', $event)" />
  </div>
</template>
