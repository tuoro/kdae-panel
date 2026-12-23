<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Info, PackageSearch, RefreshCw, RotateCcw, Trash2, TriangleAlert } from '@lucide/vue'
import { APIError, deleteJSON, getJSON, POLL_TIMEOUT_MS, postJSON } from '../api/client'
import type {
  GitHubCredentialStatus,
  InstallJob,
  InstallProvision,
  InstallStatus,
  UpstreamSource,
  UpstreamVersion,
  VersionListResponse,
} from '../types/api'
import UninstallSheet from '../components/versions/UninstallSheet.vue'
import UiBusy from '../components/ui/UiBusy.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts from '../components/ui/UiFacts.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import { useConfirm } from '../composables/useConfirm'
import { useJobPolling } from '../composables/useJobPolling'
import { useMobileViewport } from '../composables/useMobileViewport'
import { formatBytes } from '../utils/format'
import {
  busyText,
  currentInstall,
  currentVersionLabel,
  defaultVisibleVersions,
  failureLines,
  formatVersionTime,
  headerFacts,
  hiddenVersionCount,
  isUpstreamSource,
  jobBusy,
  jobFailed,
  jobTargets,
  latestInstallable,
  listComplete,
  listWithTask,
  pageNotice,
  updateState,
  versionDescription,
  versionTags,
  type PageNoticeActionKind,
  type VersionListSnapshot,
} from '../utils/systemVersions'

type RowAction = 'update' | 'switch' | 'install'
const ACTION_LABEL: Record<RowAction, string> = { update: '更新', switch: '切换', install: '安装' }

interface SourceState extends VersionListSnapshot {
  loading: boolean
}

const router = useRouter()
const confirm = useConfirm()
const mobile = useMobileViewport(640)

const loading = ref(true)
const refreshing = ref(false)
const disabled = ref(false)
const disabledMessage = ref('')
const status = ref<InstallStatus | null>(null)
const provision = ref<InstallProvision | null>(null)
const job = ref<InstallJob | null>(null)
const source = ref<UpstreamSource>('kdae')
const loadError = ref('')
const githubStatus = ref<GitHubCredentialStatus | null>(null)
const actionError = ref('')
const showAll = ref(false)
const cacheDeleting = ref('')
const uninstallOpen = ref(false)
const uninstallBusy = ref(false)

// 每个来源的列表分开缓存：来回切换不用重新请求，「检查更新」才重读。
const lists = reactive<Record<UpstreamSource, SourceState>>({
  kdae: { versions: [], loaded: false, loading: false },
  official: { versions: [], loaded: false, loading: false },
})
const listTickets: Record<UpstreamSource, number> = { kdae: 0, official: 0 }
let unmounted = false

const sourceTabs: UiTabItem[] = [{ value: 'kdae', label: 'kdae' }, { value: 'official', label: '官方 dae' }]
const sourceHint = computed(() => source.value === 'kdae'
  ? 'kdae 分支的自动构建，GitHub 保留 90 天'
  : '正式发布的版本')
const currentList = computed(() => lists[source.value])
const busy = computed(() => jobBusy(job.value))
const installed = computed(() => (status.value ? currentInstall(status.value, lists) : null))
const latest = computed(() => (listComplete(currentList.value) ? latestInstallable(currentList.value.versions) : null))
const update = computed(() => (status.value ? updateState(status.value, lists) : undefined))
const updateRow = computed(() => (update.value === 'new' && installed.value?.source === source.value ? latest.value : null))
const facts = computed(() => (status.value ? headerFacts(status.value, lists) : []))
const firstInstall = computed(() => !!status.value && (provision.value?.possible === true || !status.value.ready))
const canAct = computed(() => !!status.value && (status.value.ready || provision.value?.possible === true))
const checkingDisabled = computed(() => loading.value || refreshing.value || busy.value || currentList.value.loading)

const notice = computed(() => pageNotice({
  disabledMessage: disabled.value ? disabledMessage.value : undefined,
  loadError: loadError.value,
  status: status.value,
  provision: provision.value,
  job: job.value,
  list: currentList.value,
  githubConfigured: githubStatus.value?.configured === true,
}))

const viewBase = computed(() => defaultVisibleVersions(currentList.value.versions, {
  installed: installed.value,
  task: job.value && (jobBusy(job.value) || jobFailed(job.value)) ? job.value : null,
  showAll: showAll.value,
}))
const viewVersions = computed(() => {
  const current = job.value
  if (current && current.source === source.value && (jobBusy(current) || jobFailed(current))) {
    return listWithTask(viewBase.value, current)
  }
  return viewBase.value
})
const hiddenCount = computed(() => hiddenVersionCount(currentList.value.versions, viewBase.value))
const totalVersions = computed(() => currentList.value.versions.length)
const emptyDescription = computed(() => {
  if (currentList.value.error) return '稍后再试，或点上面的「重试」。'
  if (currentList.value.limited) return '这个来源还没有已下载的版本。'
  return '这个来源还没有可以显示的版本。'
})

const startedAtMs = computed(() => {
  const value = job.value?.startedAt
  if (!value) return undefined
  const at = Date.parse(value)
  return Number.isFinite(at) ? at : undefined
})
const primaryInstallKey = computed(() => {
  if (!firstInstall.value) return ''
  const candidate = viewVersions.value.find((version) => version.installable && !version.prerelease)
    ?? viewVersions.value.find((version) => version.installable)
  return candidate ? versionKey(candidate) : ''
})

const canUninstall = computed(() => status.value?.ready === true && !!status.value.managed && !status.value.drifted)
const uninstallReason = computed(() => {
  const current = status.value
  if (!current) return ''
  if (current.drifted) return 'dae 被面板以外的程序替换过，先在这里重新安装一个版本'
  if (!current.managed) return '不是由面板安装的，不能在这里卸载'
  return ''
})
const menuItems = computed<UiMenuItem[]>(() => {
  const current = status.value
  if (!current) return []
  const items: UiMenuItem[] = []
  if (mobile.value && current.rollbackAvailable) {
    items.push({ value: 'rollback', label: '回退到上一版', disabled: busy.value || refreshing.value })
  }
  if (current.ready) {
    items.push({
      value: 'uninstall',
      label: '卸载 dae',
      danger: true,
      disabled: busy.value || !canUninstall.value,
      ...(uninstallReason.value ? { description: uninstallReason.value } : {}),
    })
  }
  return items
})

function versionKey(version: UpstreamVersion): string {
  return `${version.source}:${version.ref}`
}

function rowBusy(version: UpstreamVersion): boolean {
  return jobBusy(job.value) && jobTargets(job.value, version)
}

function rowFailed(version: UpstreamVersion): boolean {
  return jobFailed(job.value) && jobTargets(job.value, version)
}

function tagsFor(version: UpstreamVersion) {
  return versionTags(version, {
    installed: installed.value,
    latest: latest.value,
    listComplete: listComplete(currentList.value),
    now: Date.now(),
  })
}

function rowHasMiddle(version: UpstreamVersion): boolean {
  return rowBusy(version) || rowFailed(version) || versionDescription(version) !== ''
}

function actionFor(version: UpstreamVersion): RowAction | null {
  if (!status.value) return null
  if (installed.value && installed.value.source === version.source && installed.value.ref === version.ref) return null
  if (!version.installable) return null
  if (firstInstall.value) return 'install'
  if (updateRow.value && updateRow.value.source === version.source && updateRow.value.ref === version.ref) return 'update'
  return 'switch'
}

function rowPrimary(version: UpstreamVersion): boolean {
  const action = actionFor(version)
  if (action === 'update') return true
  if (action === 'install') return primaryInstallKey.value === versionKey(version)
  return false
}

function rowDisabled(): boolean {
  // 任务进行中，所有行的按钮都停用；删除缓存也是任务，不能同时动。
  return busy.value || cacheDeleting.value !== '' || !canAct.value
}

function rowActionLabel(version: UpstreamVersion): string {
  const action = actionFor(version)
  if (!action) return ''
  return rowBusy(version) ? `${ACTION_LABEL[action]}中…` : ACTION_LABEL[action]
}

function rowBusyText(): string {
  return job.value ? busyText(job.value, firstInstall.value) : ''
}

function failureFor() {
  return failureLines(job.value?.error)
}

function isDeletable(version: UpstreamVersion): boolean {
  return version.cached === true && !(installed.value && installed.value.source === version.source && installed.value.ref === version.ref)
}

/* ---- 读状态 ---- */

async function loadStatus(signal?: AbortSignal): Promise<void> {
  try {
    const payload = await getJSON<{ status: InstallStatus; job?: InstallJob; provision?: InstallProvision }>(
      '/api/v1/dae/install',
      signal ? { signal, timeoutMs: POLL_TIMEOUT_MS } : {},
    )
    status.value = payload.status
    job.value = payload.job ?? null
    // 安装进行中后端会略去 provision（探测有副作用，不宜每两秒做一次）。沿用上一次的结果。
    if (payload.provision) provision.value = payload.provision
    else if (payload.status.ready) provision.value = null
    loadError.value = ''
    disabled.value = false
  } catch (error) {
    if (signal?.aborted) return
    if (error instanceof APIError && error.code === 'dae_install_disabled') {
      disabled.value = true
      disabledMessage.value = error.message
    } else {
      loadError.value = error instanceof Error ? error.message : '读取安装状态失败'
    }
  } finally {
    loading.value = false
  }
}

/* ---- 读版本列表：按来源各发各的，只让同来源的最新一次响应落地 ---- */

async function loadVersions(target: UpstreamSource = source.value): Promise<void> {
  const ticket = ++listTickets[target]
  lists[target].loading = true
  try {
    const payload = await getJSON<VersionListResponse>(`/api/v1/dae/versions?source=${target}&limit=30`)
    if (unmounted || ticket !== listTickets[target]) return
    lists[target].versions = payload.versions ?? []
    lists[target].error = payload.error || undefined
    lists[target].limited = payload.limited === true
    lists[target].loaded = true
  } catch (error) {
    if (unmounted || ticket !== listTickets[target]) return
    lists[target].versions = []
    lists[target].error = error instanceof Error ? error.message : '读取版本列表失败'
    lists[target].limited = false
    lists[target].loaded = true
  } finally {
    if (!unmounted && ticket === listTickets[target]) lists[target].loading = false
  }
}

async function loadGitHubStatus(): Promise<void> {
  try {
    const payload = await getJSON<{ status: GitHubCredentialStatus }>('/api/v1/settings/github')
    if (!unmounted) githubStatus.value = payload.status
  } catch {
    // 凭据状态只是「填写 Token」按钮是否出现的辅助信息；列表本身的错误仍由版本列表如实显示。
  }
}

function pickInitialSource(): void {
  const currentJob = job.value
  if (currentJob && (jobBusy(currentJob) || jobFailed(currentJob))
    && isUpstreamSource(currentJob.source) && currentJob.ref) {
    source.value = currentJob.source
    return
  }
  const current = status.value
  if (current && !current.drifted && isUpstreamSource(current.managed?.source)) {
    source.value = current.managed.source
    return
  }
  source.value = 'kdae'
}

function selectSource(next: string): void {
  if (next !== 'kdae' && next !== 'official') return
  if (next === source.value) return
  source.value = next
  showAll.value = false
  // 读过的来源（哪怕读失败过）就留着结果，不自动重读；要新数据按「检查更新」。
  if (!lists[next].loaded && !lists[next].loading) void loadVersions(next)
}

async function noticeAction(kind: PageNoticeActionKind): Promise<void> {
  if (kind === 'github-token') {
    void router.push({ path: '/settings', hash: '#github' })
    return
  }
  if (kind === 'retry-status') {
    await loadStatus()
    if (unmounted || disabled.value || !status.value) return
    pickInitialSource()
    if (!lists[source.value].loaded) await loadVersions(source.value)
    return
  }
  await loadVersions(source.value)
}

async function refreshAll(): Promise<void> {
  if (checkingDisabled.value) return
  refreshing.value = true
  actionError.value = ''
  try {
    await loadStatus()
    if (unmounted || disabled.value) return
    await loadVersions(source.value)
    void loadGitHubStatus()
  } finally {
    refreshing.value = false
  }
}

/* ---- 启动任务 ---- */

const polling = useJobPolling({
  refresh: (signal) => loadStatus(signal),
  phase: () => job.value?.phase,
  onSettled: (phase) => {
    if (unmounted) return
    if (phase === 'done') {
      // 成功不弹提示：列表重读后「使用中」的标签就是结果。
      const installedSource = status.value?.managed?.source
      void loadVersions(source.value)
      if (isUpstreamSource(installedSource) && installedSource !== source.value) void loadVersions(installedSource)
    } else if (phase === 'failed') {
      const target = job.value?.source
      if (isUpstreamSource(target)) void loadVersions(target)
    }
  },
})

async function startJob(path: string, payload?: unknown): Promise<void> {
  actionError.value = ''
  // 上一次失败的红字立刻消失；新任务回来后由轮询接管。
  job.value = null
  try {
    const response = await postJSON<{ job: InstallJob }>(path, payload)
    job.value = response.job
    polling.start()
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : '启动任务失败'
    if (error instanceof APIError && error.status === 409) {
      await loadStatus()
      if (jobBusy(job.value)) polling.start()
    }
  }
}

function installConfirmation(version: UpstreamVersion): { body: string[]; items: string[] } {
  const current = provision.value
  const where: string[] = []
  if (current?.binaryPath) where.push(`可执行文件装到 ${current.binaryPath}`)
  if (current?.configPath) where.push(`配置写到 ${current.configPath}`)
  if (current?.unitPath) where.push(`服务单元写到 ${current.unitPath}`)
  const lead = version.cached
    ? `会用本机已下载的 ${version.label}`
    : `会先下载并校验 ${version.label}`
  return {
    body: [
      `${lead}，${where.length ? where.join('，') : '写入可执行文件、配置与服务单元'}，并写入 geo 数据。`,
      '装完不会自动启动 dae——请先在配置管理页写好规则，再手动启动，否则透明代理可能切断你当前的连接。',
    ],
    items: (current?.notes ?? []).filter((note) => note && !note.includes('不会自动启动')),
  }
}

function updateConfirmation(version: UpstreamVersion): string[] {
  const previous = status.value ? currentVersionLabel(status.value, lists) : ''
  const fallback = previous && previous !== '—' ? previous : '原版本'
  const active = status.value?.serviceActive === true
  if (active) {
    return [
      version.cached
        ? '先用新版本检查现在的配置，通过后重启 dae，连接会断开几秒。'
        : '先下载并校验，再用新版本检查现在的配置，通过后重启 dae，连接会断开几秒。',
      `失败时自动回退到 ${fallback}。`,
    ]
  }
  // dae 没有运行时后端只替换文件、不重启（不主动拉起它）。
  return [
    version.cached
      ? '先用新版本检查现在的配置，通过后替换 dae 的可执行文件。dae 当前没有运行，替换后仍保持没有运行。'
      : '先下载并校验，再用新版本检查现在的配置，通过后替换 dae 的可执行文件。dae 当前没有运行，替换后仍保持没有运行。',
    `失败时不会改动当前版本，仍是 ${fallback}。`,
  ]
}

async function confirmInstall(version: UpstreamVersion): Promise<void> {
  await loadStatus()
  if (unmounted || !status.value || busy.value) return
  const action = actionFor(version)
  if (!action) return
  const first = firstInstall.value
  const content = first ? installConfirmation(version) : { body: updateConfirmation(version), items: [] as string[] }
  const confirmed = await confirm.ask({
    title: first ? `安装 ${version.label}` : `${action === 'update' ? '更新' : '切换'}到 ${version.label}`,
    body: content.body,
    items: content.items.length ? content.items : undefined,
    confirmLabel: first ? (version.cached ? '安装' : '下载并安装') : ACTION_LABEL[action],
    cancelLabel: '取消',
  })
  if (!confirmed) return
  await startJob('/api/v1/dae/install', { source: version.source, ref: version.ref, label: version.label })
}

async function confirmRollback(): Promise<void> {
  await loadStatus()
  if (unmounted || !status.value?.rollbackAvailable || busy.value) return
  const active = status.value.serviceActive
  const confirmed = await confirm.ask({
    title: '回退到上一版本',
    body: [
      '会把安装前备份的 dae 可执行文件换回去，再用它检查现在的配置。',
      active ? 'dae 正在运行，换好后会重启，连接会断开几秒。' : 'dae 当前没有运行，换好后仍保持没有运行。',
    ],
    confirmLabel: '回退',
    cancelLabel: '取消',
  })
  if (!confirmed) return
  await startJob('/api/v1/dae/rollback')
}

async function confirmDeleteCached(version: UpstreamVersion): Promise<void> {
  if (isDeletable(version) === false) return
  const size = formatBytes(version.cachedBytes)
  const confirmed = await confirm.ask({
    title: `删除本地版本 ${version.label}`,
    body: [`将删除这份 ${size} 的本地缓存。`, '当前运行文件和回滚点不受影响。'],
    confirmLabel: '删除缓存',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!confirmed) return
  cacheDeleting.value = versionKey(version)
  actionError.value = ''
  try {
    await deleteJSON<void>('/api/v1/dae/cache', { source: version.source, ref: version.ref })
    await loadVersions(source.value)
  } catch (error) {
    actionError.value = error instanceof Error ? error.message : '删除本地版本失败'
  } finally {
    cacheDeleting.value = ''
  }
}

async function openUninstall(): Promise<void> {
  await loadStatus()
  if (unmounted || !canUninstall.value || busy.value) return
  uninstallOpen.value = true
}

async function submitUninstall(options: { purgeConfig: boolean; purgeGeo: boolean }): Promise<void> {
  uninstallBusy.value = true
  await startJob('/api/v1/dae/uninstall', { purgeConfig: options.purgeConfig, purgeGeo: options.purgeGeo })
  uninstallBusy.value = false
  uninstallOpen.value = false
}

function onMenuSelect(value: string): void {
  if (value === 'rollback') void confirmRollback()
  else if (value === 'uninstall') void openUninstall()
}

onMounted(async () => {
  void loadGitHubStatus()
  await loadStatus()
  if (unmounted) return
  if (!disabled.value) {
    pickInitialSource()
    await loadVersions(source.value)
  }
  if (unmounted) return
  if (jobBusy(job.value)) polling.start()
})

onBeforeUnmount(() => {
  unmounted = true
})
</script>

<template>
  <div class="sys">
    <UiPageHeader title="dae 版本">
      <template v-if="!disabled && status" #meta>
        <UiFacts :facts="facts" />
      </template>
      <template v-if="!disabled" #actions>
        <button
          class="ui-btn ui-btn--secondary" type="button" aria-label="检查更新"
          :disabled="checkingDisabled" :aria-busy="refreshing || undefined" @click="refreshAll"
        >
          <span v-if="refreshing" class="ui-spin" aria-hidden="true"></span>
          <RefreshCw v-else :size="16" aria-hidden="true" />
          <span class="sys-action-label">检查更新</span>
        </button>
        <button
          v-if="!mobile && status?.rollbackAvailable" class="ui-btn ui-btn--secondary" type="button"
          :disabled="busy || refreshing" @click="confirmRollback"
        >
          <RotateCcw :size="16" aria-hidden="true" />回退到上一版
        </button>
        <UiMenu
          v-if="menuItems.length" :items="menuItems" label="dae 版本操作" :disabled="busy"
          @select="onMenuSelect"
        />
      </template>
    </UiPageHeader>

    <template v-if="disabled">
      <p class="ui-notice ui-notice--off" role="status">
        <Info :size="16" aria-hidden="true" /><span>{{ disabledMessage }}</span>
      </p>
    </template>
    <template v-else>
      <p
        v-if="notice" class="ui-notice" :class="{ 'ui-notice--err': notice.tone === 'err', 'ui-notice--off': notice.tone === 'off' }"
        :role="notice.tone === 'err' ? 'alert' : 'status'"
      >
        <Info v-if="notice.tone === 'off'" :size="16" aria-hidden="true" />
        <TriangleAlert v-else :size="16" aria-hidden="true" />
        <span class="sys-notice-text">
          <span v-for="(message, index) in notice.messages" :key="index">{{ message }}</span>
        </span>
        <button
          v-if="notice.action" class="ui-btn ui-btn--secondary ui-btn--sm" type="button"
          @click="noticeAction(notice.action.kind)"
        >{{ notice.action.label }}</button>
      </p>
      <p v-if="actionError" class="ui-notice ui-notice--err" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>{{ actionError }}</span>
      </p>

      <UiCard flush class="cf-card sys-card">
        <div class="sys-bar">
          <UiTabs :model-value="source" :items="sourceTabs" label="版本来源" variant="segment" @update:model-value="selectSource" />
          <small>{{ sourceHint }}</small>
        </div>

        <div v-if="loading || (currentList.loading && !currentList.loaded)">
          <UiSkeleton :lines="5" label="正在读取版本列表" />
        </div>
        <div v-else-if="viewVersions.length">
          <div
            v-for="version in viewVersions" :key="versionKey(version)" class="cf-row sr"
            :class="[rowHasMiddle(version) ? 'vr' : 'vo', { on: rowBusy(version) }]"
          >
            <div class="m">
              <b>{{ version.label }}</b>
              <span
                v-for="tag in tagsFor(version)" :key="tag.label" class="sys-tag"
                :class="tag.tone === 'plain' ? undefined : `sys-tag--${tag.tone}`"
              >{{ tag.label }}</span>
            </div>
            <div v-if="rowHasMiddle(version)" class="d" :class="{ run: rowBusy(version) }">
              <template v-if="rowBusy(version)">
                <UiBusy :text="rowBusyText()" :started-at="startedAtMs" />
              </template>
              <template v-else-if="rowFailed(version)">
                <span class="bad">{{ failureFor().heading }}</span>
                <small v-if="failureFor().detail">{{ failureFor().detail }}</small>
              </template>
              <template v-else>{{ versionDescription(version) }}</template>
            </div>
            <div class="t">{{ formatVersionTime(version.publishedAt) }}</div>
            <div v-if="actionFor(version) || isDeletable(version)" class="a">
              <button
                v-if="isDeletable(version)" class="ui-icon-btn ui-icon-btn--sm" type="button"
                :aria-label="`删除 ${version.label} 的本地缓存`" title="删除本地缓存"
                :disabled="busy || cacheDeleting !== ''" @click="confirmDeleteCached(version)"
              >
                <Trash2 :size="16" aria-hidden="true" />
              </button>
              <button
                v-if="actionFor(version)" class="ui-btn ui-btn--sm"
                :class="rowPrimary(version) ? 'ui-btn--primary' : 'ui-btn--secondary'"
                type="button" :disabled="rowDisabled()" @click="confirmInstall(version)"
              >{{ rowActionLabel(version) }}</button>
            </div>
          </div>
        </div>
        <UiEmpty v-else :icon="PackageSearch" title="没有可用的版本" :desc="emptyDescription" />
        <div v-if="hiddenCount > 0" class="sys-more">
          <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="showAll = true">
            显示全部 {{ totalVersions }} 个版本
          </button>
        </div>
      </UiCard>
    </template>

    <UninstallSheet
      :open="uninstallOpen" :busy="uninstallBusy"
      @close="uninstallOpen = false" @confirm="submitUninstall"
    />
  </div>
</template>
