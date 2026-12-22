<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  Check,
  MoreHorizontal,
  Play,
  Power,
  RefreshCw,
  TriangleAlert,
  Waypoints,
  WifiOff,
} from '@lucide/vue'
import { APIError, getJSON, POLL_TIMEOUT_MS, postJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type {
  ConfigDocument,
  ConnectionsResponse,
  DaeGroupsResponse,
  DaeNode,
  DaeReport,
  DiagnosticReport,
  GeoStatus,
  PanelUpdatePayload,
  ServiceStatus,
  TrafficResponse,
} from '../types/api'
import { useConfirm } from '../composables/useConfirm'
import { useNativeAPI } from '../composables/useNativeAPI'
import { useVisiblePolling } from '../composables/useVisiblePolling'
import { emptyConnectionNotice } from '../utils/connectionNotice'
import { readSection } from '../utils/daeconf'
import { formatBytes, formatElapsedSince } from '../utils/format'
import { logLevelBelow, updateDaeLogLevel, type DaeLogLevel } from '../utils/loglevel'
import { groupKindLabel, isRandomGroup, latencyText, nodeCountText } from '../utils/nodeGroups'
import {
  connectionCurve,
  formatRate,
  formatTrafficBytes,
  trafficChart,
  trafficShare,
  trafficTimeLabels,
} from '../utils/overview'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import UiNumber from '../components/ui/UiNumber.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'

const POLL_INTERVAL_MS = 10_000
const CONNECTIONS_URL = '/api/v1/connections?window=15&buckets=24&limit=1'

type ServiceAction = 'start' | 'restart' | 'suspend' | 'stop' | 'reload'
type CoreResult = {
  service: PromiseSettledResult<ServiceStatus>
  connections: PromiseSettledResult<ConnectionsResponse>
  traffic: PromiseSettledResult<TrafficResponse>
  groups: PromiseSettledResult<DaeGroupsResponse>
}

const confirm = useConfirm()

const service = ref<ServiceStatus | null>(null)
const connections = ref<ConnectionsResponse | null>(null)
const traffic = ref<TrafficResponse | null>(null)
const groups = ref<DaeGroupsResponse | null>(null)
const daeReport = ref<DaeReport | null>(null)
const configContent = ref<string | null>(null)
const geo = ref<GeoStatus | null>(null)
const diagnostics = ref<DiagnosticReport | null>(null)
const panelUpdate = ref<PanelUpdatePayload | null>(null)

const now = ref(Date.now())
const coreLoading = ref(true)
const fatalError = ref('')
const pollNotice = ref('')
const actionError = ref('')
const actionBusy = ref<ServiceAction | null>(null)
const pendingButtonLabel = ref('')
const waitingReady = ref(false)
const reloaded = ref(false)
const levelSwitching = ref(false)
const barsReady = ref(false)

let initialDone = false
let cancelled = false
let clockTimer: number | undefined
let reloadedTimer: number | undefined
let barsFrame: number | undefined

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '请求失败，请稍后重试'
}

function requestOptions(timeoutMs: number, signal?: AbortSignal) {
  return signal ? { signal, timeoutMs } : { timeoutMs }
}

async function fetchCore(signal?: AbortSignal): Promise<CoreResult> {
  const [serviceResult, connectionsResult, trafficResult, groupsResult] = await Promise.allSettled([
    getJSON<ServiceStatus>('/api/v1/service', requestOptions(POLL_TIMEOUT_MS, signal)),
    getJSON<ConnectionsResponse>(CONNECTIONS_URL, requestOptions(SLOW_POLL_TIMEOUT_MS, signal)),
    getJSON<TrafficResponse>('/api/v1/dae/traffic', requestOptions(POLL_TIMEOUT_MS, signal)),
    getJSON<DaeGroupsResponse>('/api/v1/dae/groups', requestOptions(SLOW_POLL_TIMEOUT_MS, signal)),
  ] as const)
  return { service: serviceResult, connections: connectionsResult, traffic: trafficResult, groups: groupsResult }
}

function applyCore(results: CoreResult): void {
  if (results.service.status === 'fulfilled') service.value = results.service.value
  if (results.connections.status === 'fulfilled') connections.value = results.connections.value
  if (results.traffic.status === 'fulfilled') traffic.value = results.traffic.value
  if (results.groups.status === 'fulfilled') groups.value = results.groups.value
}

function coreFailures(results: CoreResult): string[] {
  const messages: string[] = []
  const currentService = results.service.status === 'fulfilled' ? results.service.value : service.value
  const currentConnections = results.connections.status === 'fulfilled' ? results.connections.value : connections.value
  const running = currentService?.activeState === 'active'
  if (results.service.status === 'rejected') messages.push(errorMessage(results.service.reason))
  if (results.connections.status === 'rejected' && running !== false) {
    messages.push(errorMessage(results.connections.reason))
  }
  const apiExpected = Boolean(currentConnections?.serviceRunning && currentConnections.source === 'api')
  if (apiExpected && results.traffic.status === 'rejected') messages.push(errorMessage(results.traffic.reason))
  if (apiExpected && results.groups.status === 'rejected') messages.push(errorMessage(results.groups.reason))
  return [...new Set(messages)]
}

function handleCoreResults(results: CoreResult): void {
  const failures = coreFailures(results)
  applyCore(results)
  if (!initialDone) {
    if (failures.length > 0) {
      fatalError.value = failures.join('；')
      coreLoading.value = false
      return
    }
    initialDone = true
    fatalError.value = ''
    coreLoading.value = false
    pollNotice.value = ''
    void refreshMeta()
    return
  }
  if (failures.length > 0) {
    // 等待启动/重启就绪时的临时读取不落页面，也不把短暂不通当成故障。
    if (waitingReady.value || actionBusy.value === 'start' || actionBusy.value === 'restart') return
    pollNotice.value = `读取失败，当前显示上次数据：${failures.join('；')}`
  } else {
    pollNotice.value = ''
  }
}

async function refreshCore(signal?: AbortSignal): Promise<void> {
  try {
    const results = await fetchCore(signal)
    if (signal?.aborted || cancelled) return
    handleCoreResults(results)
  } catch (error) {
    if (signal?.aborted || cancelled) return
    const message = errorMessage(error)
    if (!initialDone) {
      fatalError.value = message
      coreLoading.value = false
    } else if (!waitingReady.value && actionBusy.value !== 'start' && actionBusy.value !== 'restart') {
      pollNotice.value = `读取失败，当前显示上次数据：${message}`
    }
  }
}

async function refreshMeta(): Promise<void> {
  if (cancelled) return
  const [capResult, geoResult, diagResult, updateResult, configResult] = await Promise.allSettled([
    getJSON<DaeReport>('/api/v1/dae/capabilities', { timeoutMs: SLOW_POLL_TIMEOUT_MS }),
    getJSON<GeoStatus>('/api/v1/dae/geo'),
    getJSON<DiagnosticReport>('/api/v1/diagnostics/report'),
    getJSON<PanelUpdatePayload>('/api/v1/panel/update'),
    // /config 只用来判断有没有节点；/dae/groups 可用时不再读它。
    groups.value === null
      ? getJSON<ConfigDocument>('/api/v1/config', { timeoutMs: POLL_TIMEOUT_MS })
      : Promise.resolve(null),
  ] as const)
  if (capResult.status === 'fulfilled') daeReport.value = capResult.value
  if (geoResult.status === 'fulfilled') geo.value = geoResult.value
  if (diagResult.status === 'fulfilled') diagnostics.value = diagResult.value
  if (updateResult.status === 'fulfilled') panelUpdate.value = updateResult.value
  if (configResult.status === 'fulfilled' && configResult.value) {
    configContent.value = configResult.value.content
  } else if (configResult.status === 'rejected' && configResult.reason instanceof APIError && configResult.reason.status === 404) {
    configContent.value = null
  }
}

async function refreshAfterAction(): Promise<void> {
  await refreshCore()
  await refreshMeta()
}

async function reloadAfterNativeAPI(): Promise<void> {
  // 开启 API 时 dae 已停着，后端会延迟到下次启动；失败时也不要再等 5 秒盖掉原因。
  if (actionError.value || (service.value && service.value.activeState !== 'active')) {
    await refreshAfterAction()
    return
  }
  await waitForReady()
}

const {
  prompt: apiPrompt,
  actionLabel: apiActionLabel,
  enabling: apiEnabling,
  confirmEnable: confirmEnableAPI,
} = useNativeAPI(connections, reloadAfterNativeAPI, {
  quiet: true,
  onError: (message) => { actionError.value = message },
})

async function refreshPoll(signal: AbortSignal): Promise<void> {
  if (actionBusy.value !== null || waitingReady.value || apiEnabling.value || levelSwitching.value) return
  await refreshCore(signal)
}

const polling = useVisiblePolling({ refresh: refreshPoll, intervalMs: POLL_INTERVAL_MS })

function retry(): void {
  fatalError.value = ''
  actionError.value = ''
  coreLoading.value = true
  void refreshCore()
}

const running = computed(() => service.value?.activeState === 'active')
const suspended = computed(() => service.value?.suspended === true)
const stopped = computed(() => service.value !== null && !running.value)
const statusLabel = computed(() =>
  suspended.value ? '已暂停' : running.value ? '运行中' : service.value?.activeState === 'failed' ? '运行失败' : '未运行')
const statusDot = computed<UiFact['dot']>(() =>
  suspended.value ? 'warn' : running.value ? 'ok' : service.value?.activeState === 'failed' ? 'err' : 'off')
const uptime = computed(() => running.value
  ? formatElapsedSince(service.value?.startedAt || service.value?.activeSince, now.value)
  : '—')
const daeVersion = computed(() => (daeReport.value?.version ?? '').replace(/^dae\s+version\s+/i, '').trim())
const facts = computed<UiFact[]>(() => {
  const list: UiFact[] = [
    { label: '状态', value: statusLabel.value, dot: statusDot.value },
    { label: '已运行', value: uptime.value },
    { label: '内核', value: daeVersion.value || '—' },
    { label: '内存', value: formatBytes(service.value?.memoryBytes, 1) },
  ]
  if (groups.value) list.push({ label: '节点', value: nodeCountText(groups.value.nodes) })
  return list
})

const logLevelInsufficient = computed(() => {
  const data = connections.value
  return Boolean(data && data.source === 'log' && logLevelBelow(data.logLevel, data.requiredLogLevel))
})
const logsEnough = computed(() => {
  const data = connections.value
  if (!data) return false
  if (data.source === 'api') return true
  return data.logsOk && !logLevelBelow(data.logLevel, data.requiredLogLevel)
})
const apiUnavailable = computed(() => Boolean(connections.value && connections.value.source !== 'api'))
const offTitle = computed(() => logsEnough.value ? '流量和节点还看不到' : '连接、流量和节点还看不到')
const offDescription = computed(() => {
  const native = connections.value?.nativeApi
  if (native?.enabled && !native.reachable) return '配置里已经开启 API，重启 dae 后生效。'
  if (native && !native.enabled && !native.supported) return '这个版本的 dae 没有 API。'
  if (native?.enabled && native.reachable) return '正在读取 dae 的 API。'
  return logsEnough.value ? '这两样由 dae 的 API 提供，现在没有开启。' : '这些由 dae 的 API 提供，现在没有开启。'
})
const requiredLevel = computed(() => connections.value?.requiredLogLevel ?? 'info')
const nativeOffAction = computed(() => apiPrompt.value === 'offer' || apiPrompt.value === 'restart')
const debugOffAction = computed(() => {
  const native = connections.value?.nativeApi
  return !nativeOffAction.value && Boolean(native && !native.enabled && !native.supported && logLevelInsufficient.value)
})
const offButtonKind = computed<'native' | 'debug' | ''>(() => {
  if (nativeOffAction.value) return 'native'
  if (debugOffAction.value) return 'debug'
  return ''
})
const offButtonLabel = computed(() => {
  if (offButtonKind.value === 'native') return apiActionLabel.value
  if (offButtonKind.value === 'debug') return `切换为 ${requiredLevel.value}`
  return ''
})
const offButtonBusy = computed(() => apiEnabling.value || levelSwitching.value || actionBusy.value !== null)

function offAction(): void {
  if (offButtonKind.value === 'native') {
    actionError.value = ''
    confirmEnableAPI()
  } else if (offButtonKind.value === 'debug') {
    void switchLogLevel()
  }
}

async function switchLogLevel(): Promise<void> {
  if (levelSwitching.value) return
  const level = requiredLevel.value
  const confirmed = await confirm.ask({
    title: '启用连接建立流水',
    body: level === 'debug'
      ? '当前 dae 只在 debug 级别输出连接建立流水。这会增加日志量和运行开销；配置会先校验，并在保存成功后重载 dae。'
      : '这会把 global.log_level 切换为 info，保存前校验配置并在成功后重载 dae。',
    confirmLabel: `切换为 ${level}`,
    cancelLabel: '取消',
  })
  if (!confirmed) return
  levelSwitching.value = true
  actionError.value = ''
  try {
    await updateDaeLogLevel(level as DaeLogLevel)
    await refreshAfterAction()
  } catch (error) {
    actionError.value = errorMessage(error)
  } finally {
    levelSwitching.value = false
  }
}

/* ---------- 连接 ---------- */

const connectionNotice = computed(() => emptyConnectionNotice(connections.value))
const curve = computed(() => connectionCurve(connections.value?.series ?? [], connections.value?.seriesSince))
const connectionTotal = computed(() => (connections.value?.summary.windowEvents ?? 0).toLocaleString('en-US'))
const volumeSubs = computed(() => {
  const data = connections.value
  const summary = data?.summary
  const items: Array<{ label: string; value: string }> = []
  if (data?.source === 'api') {
    items.push({ label: '进行中', value: (summary?.activeConnections ?? 0).toLocaleString('en-US') })
  }
  items.push({ label: '客户端', value: (summary?.windowClients ?? 0).toLocaleString('en-US') })
  items.push({ label: '目标', value: (summary?.windowTargets ?? 0).toLocaleString('en-US') })
  return items
})
const clientRows = computed(() =>
  [...(connections.value?.facets.clients ?? [])].sort((a, b) => b.count - a.count).slice(0, 5))
const targetRows = computed(() =>
  [...(connections.value?.facets.targets ?? [])].sort((a, b) => b.count - a.count).slice(0, 5))

/* ---------- 流量 ---------- */

const chart = computed(() => trafficChart(traffic.value?.buckets ?? []))
const timeLabels = computed(() => trafficTimeLabels(traffic.value?.buckets ?? []))
const share = computed(() => trafficShare(traffic.value?.outbounds ?? []))
const trafficAria = computed(() => {
  const result = chart.value
  const rate = traffic.value?.rate
  if (!result.hasKnown) return '最近一小时流量，刚开始统计，稍后这里会有曲线。'
  const nowText = rate
    ? `现在下行 ${formatRate(rate.download)}、上行 ${formatRate(rate.upload)}`
    : '现在速度未知'
  return `最近一小时流量，最高 ${formatRate(result.maxRate ?? 0)}，${nowText}。`
})

watch(
  () => chart.value.hasKnown,
  async (hasKnown) => {
    if (barsFrame !== undefined) cancelAnimationFrame(barsFrame)
    barsFrame = undefined
    if (!hasKnown) {
      barsReady.value = false
      return
    }
    await nextTick()
    if (cancelled) return
    barsFrame = requestAnimationFrame(() => { barsReady.value = true })
  },
  { immediate: true },
)

function timeLabelPosition(index: number): string {
  const count = traffic.value?.buckets.length ?? 0
  return count > 1 ? `${(index / (count - 1)) * 100}%` : '0%'
}

/* ---------- 出站分组 ---------- */

interface OverviewGroupRow {
  id: string
  name: string
  node: string
  latency: string
  parts: string[]
}

const nodesById = computed(() => new Map((groups.value?.nodes ?? []).map((node) => [node.id, node])))
const activeByOutbound = computed(() => new Map((traffic.value?.outbounds ?? []).map((outbound) => [outbound.name, outbound.active])))
const allGroups = computed(() => groups.value?.groups ?? [])
const groupRows = computed<OverviewGroupRow[]>(() => {
  const data = groups.value
  if (!data) return []
  return data.groups.slice(0, 6).map((group) => {
    const tcpNode = group.tcp ? nodesById.value.get(group.tcp) : undefined
    const udpNode = group.udp ? nodesById.value.get(group.udp) : undefined
    const current = tcpNode ?? udpNode
    const random = isRandomGroup(group)
    const active = activeByOutbound.value.get(group.name) ?? 0
    const memberNodes = group.members
      .map((id) => nodesById.value.get(id))
      .filter((node): node is DaeNode => node !== undefined)
    const parts = random
      ? ['每条连接随机用一个节点', nodeCountText(memberNodes), `进行中 ${active} 条`]
      : [group.pinned ? '已固定' : groupKindLabel(group), `进行中 ${active} 条`]
    const nodeText = random
      ? '随机'
      : group.kind === 'none'
        ? '固定节点'
        : current?.name ?? '还没有选中节点'
    return {
      id: group.id,
      name: group.name,
      node: nodeText,
      latency: random || !current ? '' : latencyText(current.tcp),
      parts,
    }
  })
})
const groupsLinkLabel = computed(() => allGroups.value.length > 6 ? `全部 ${allGroups.value.length} 个分组` : '切换节点')

/* ---------- 需要注意 ---------- */

interface AttentionItem {
  id: string
  tone: 'warn' | 'err' | 'info'
  title: string
  detail: string
  to?: string
  action?: string
}

const attention = computed<AttentionItem[]>(() => {
  const items: AttentionItem[] = []
  let nodeCount: number | null = null
  if (groups.value !== null) nodeCount = groups.value.nodes.length
  else if (configContent.value !== null) nodeCount = readSection(configContent.value, 'node').entries.length
  if (nodeCount === 0) {
    items.push({
      id: 'no-nodes', tone: 'warn', title: '还没有任何节点',
      detail: '粘贴分享链接导入，或添加订阅', to: '/proxy', action: '代理配置',
    })
  }
  for (const file of geo.value?.files ?? []) {
    if (!file.present) {
      items.push({
        id: `geo-${file.name}`, tone: 'warn', title: `${file.name} 尚未安装`,
        detail: '路由规则用到 geosite 时需要先下载', to: '/geo', action: 'Geo 数据',
      })
    }
  }
  const report = diagnostics.value
  if (report && report.counts.error > 0) {
    items.push({
      id: 'diag-error', tone: 'err', title: `诊断发现 ${report.counts.error} 项故障`,
      detail: report.items.find((item) => item.level === 'error')?.summary ?? '',
      to: '/diagnostics', action: '故障诊断',
    })
  } else if (report && report.counts.warning > 0) {
    items.push({
      id: 'diag-warn', tone: 'warn', title: `诊断有 ${report.counts.warning} 项需要确认`,
      detail: report.items.find((item) => item.level === 'warning')?.summary ?? '',
      to: '/diagnostics', action: '故障诊断',
    })
  }
  if (panelUpdate.value?.check.updateAvailable) {
    items.push({
      id: 'panel-update', tone: 'info', title: `面板有新版本 ${panelUpdate.value.check.latest}`,
      detail: `当前 ${panelUpdate.value.check.current}`, to: '/settings', action: '面板设置',
    })
  }
  if (service.value && service.value.unitFileState !== 'enabled' && running.value) {
    items.push({
      id: 'not-enabled', tone: 'info', title: 'dae 未设为开机自启',
      detail: '系统重启后不会自动恢复代理', to: '/diagnostics', action: '故障诊断',
    })
  }
  return items
})
function attentionDot(tone: AttentionItem['tone']): string {
  return tone === 'err' ? 'err' : tone === 'warn' ? 'warn' : 'off'
}

/* ---------- 服务操作 ---------- */

const mainActionLabel = computed(() => {
  if (!service.value) return ''
  if (suspended.value) return '恢复运行'
  return running.value ? '无损重载' : '启动 dae'
})
const mainButtonBusy = computed(() =>
  waitingReady.value || actionBusy.value === 'start' || actionBusy.value === 'restart' || actionBusy.value === 'reload')
const mainButtonLabel = computed(() => {
  if (reloaded.value) return '已重载'
  if (mainButtonBusy.value) return pendingButtonLabel.value || mainActionLabel.value
  return mainActionLabel.value
})
const menuItems = computed<UiMenuItem[]>(() => {
  const disabled = actionBusy.value !== null
  if (suspended.value) {
    return [
      { value: 'restart', label: '重启', disabled },
      { value: 'stop', label: '停止', danger: true, disabled },
    ]
  }
  return [
    { value: 'restart', label: '重启', disabled },
    { value: 'suspend', label: '暂停', disabled },
    { value: 'stop', label: '停止', danger: true, disabled },
  ]
})

function clearReloaded(): void {
  if (reloadedTimer !== undefined) window.clearTimeout(reloadedTimer)
  reloadedTimer = undefined
  reloaded.value = false
}

function runMainAction(): void {
  if (!service.value || actionBusy.value !== null) return
  void runAction(running.value ? 'reload' : 'start')
}

function coreIsReady(results: CoreResult): boolean {
  const nextService = results.service.status === 'fulfilled' ? results.service.value : null
  const nextConnections = results.connections.status === 'fulfilled' ? results.connections.value : null
  if (nextService?.activeState !== 'active' || !nextConnections?.serviceRunning) return false
  if (nextConnections.source === 'api') return true
  if (nextConnections.nativeApi?.enabled && nextConnections.nativeApi.supported) {
    return nextConnections.nativeApi.reachable
  }
  return true
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

async function waitForReady(): Promise<void> {
  waitingReady.value = true
  let latest: CoreResult | null = null
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await sleep(1000)
      if (cancelled) return
      latest = await fetchCore()
      if (coreIsReady(latest)) {
        applyCore(latest)
        initialDone = true
        coreLoading.value = false
        fatalError.value = ''
        pollNotice.value = ''
        return
      }
    }
    if (latest) applyCore(latest)
    actionError.value = '等待 dae 就绪超时，请稍后重试'
  } finally {
    waitingReady.value = false
    void refreshMeta()
  }
}

async function runAction(action: ServiceAction): Promise<void> {
  if (actionBusy.value !== null || !service.value) return
  clearReloaded()
  actionError.value = ''
  pollNotice.value = ''
  actionBusy.value = action
  pendingButtonLabel.value = mainActionLabel.value
  try {
    await postJSON<{ message?: string }>(`/api/v1/service/actions/${action}`)
    if (action === 'start' || action === 'restart') {
      await waitForReady()
    } else {
      await refreshCore()
      await refreshMeta()
      actionBusy.value = null
      if (action === 'reload') {
        reloaded.value = true
        reloadedTimer = window.setTimeout(() => { reloaded.value = false; reloadedTimer = undefined }, 1600)
      }
    }
  } catch (error) {
    actionBusy.value = null
    actionError.value = errorMessage(error)
  } finally {
    if (!waitingReady.value) actionBusy.value = null
  }
}

async function askAction(action: 'restart' | 'suspend' | 'stop'): Promise<void> {
  if (actionBusy.value !== null) return
  const title = ({ restart: '重启 dae', suspend: '暂停 dae', stop: '停止 dae' } as const)[action]
  const body = ({
    restart: '重启会中断现有连接，确认继续？',
    suspend: '暂停后可通过无损重载恢复。',
    stop: '停止 dae 后代理流量将不可用。',
  } as const)[action]
  const confirmed = await confirm.ask({
    title,
    body,
    confirmLabel: `确认${{ restart: '重启', suspend: '暂停', stop: '停止' }[action]}`,
    cancelLabel: '取消',
    destructive: action === 'stop',
  })
  if (!confirmed) return
  void runAction(action)
}

function onMenuSelect(value: string): void {
  if (value === 'restart' || value === 'suspend' || value === 'stop') void askAction(value)
}

onMounted(() => {
  polling.start()
  clockTimer = window.setInterval(() => { now.value = Date.now() }, 30_000)
})

onBeforeUnmount(() => {
  cancelled = true
  polling.stop()
  if (clockTimer !== undefined) window.clearInterval(clockTimer)
  clearReloaded()
  if (barsFrame !== undefined) cancelAnimationFrame(barsFrame)
})
</script>

<template>
  <div class="page-stack ov-page">
    <UiPageHeader title="概览">
      <template #meta>
        <UiFacts v-if="service" class="ov-facts" :facts="facts" />
      </template>
      <template v-if="service" #actions>
        <button
          class="ui-btn" :class="[running && !suspended ? 'ui-btn--secondary' : 'ui-btn--primary']"
          type="button" :disabled="actionBusy !== null || apiEnabling" :aria-busy="mainButtonBusy || undefined" @click="runMainAction"
        >
          <span v-if="mainButtonBusy" class="ui-spin" aria-hidden="true" />
          <Check v-else-if="reloaded" :size="16" aria-hidden="true" />
          <RefreshCw v-else-if="running" :size="16" aria-hidden="true" />
          <Play v-else :size="16" aria-hidden="true" />
          {{ mainButtonLabel }}
        </button>
        <UiMenu
          v-if="running && actionBusy === null && !apiEnabling"
          :items="menuItems" label="更多操作" size="md" @select="onMenuSelect"
        />
        <button
          v-else-if="running" class="ui-btn ui-btn--secondary ov-more" type="button" disabled aria-label="更多操作"
        >
          <MoreHorizontal :size="16" aria-hidden="true" />
        </button>
      </template>
    </UiPageHeader>

    <p v-if="suspended" class="ov-suspended">代理流量已停止处理，dae 进程还在运行。</p>
    <p v-if="actionError || pollNotice" class="ov-alert" role="alert">{{ actionError || pollNotice }}</p>

    <div v-if="coreLoading" class="ov">
      <section class="ui-card ov-card ov-off ov-off--wide">
        <UiSkeleton :lines="4" label="正在读取概览" />
      </section>
    </div>

    <div v-else-if="fatalError" class="ov">
      <section class="ui-card ov-card ov-off ov-off--wide">
        <UiEmpty :icon="TriangleAlert" title="读取概览失败" :desc="fatalError">
          <button class="ui-btn ui-btn--secondary" type="button" @click="retry">重试</button>
        </UiEmpty>
      </section>
    </div>

    <div v-else class="ov">
      <section v-if="stopped" class="ui-card ov-card ov-off ov-off--wide">
        <UiEmpty :icon="Power" title="dae 没有运行" />
      </section>

      <section v-else-if="apiUnavailable && !logsEnough" class="ui-card ov-card ov-off ov-off--wide">
        <UiEmpty :icon="WifiOff" :title="offTitle" :desc="offDescription">
          <button
            v-if="offButtonLabel" class="ui-btn ui-btn--secondary" type="button"
            :disabled="offButtonBusy" :aria-busy="offButtonBusy || undefined" @click="offAction"
          >
            <span v-if="offButtonBusy" class="ui-spin" aria-hidden="true" />
            {{ offButtonLabel }}
          </button>
        </UiEmpty>
      </section>

      <div v-else class="ov-grid">
        <div class="ov-col" :class="{ 'ov-col--solo': apiUnavailable }">
          <section class="ui-card ov-card ov-card--vol">
            <div class="ov-head">
              <h2>新建连接</h2>
              <span class="ov-note">最近 15 分钟</span>
            </div>
            <p class="ov-total">
              <b><UiNumber :value="connectionTotal" /></b><small>条</small>
            </p>
            <dl class="ov-subs">
              <div v-for="item in volumeSubs" :key="item.label">
                <dt class="ui-lbl">{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
              </div>
            </dl>
            <p v-if="connectionNotice" class="ov-calm">
              {{ connectionNotice.text }}
              <RouterLink v-if="connectionNotice.to" to="/proxy">{{ connectionNotice.action }} ↗</RouterLink>
            </p>
            <svg
              v-if="curve.line" class="ov-spark" :viewBox="`0 0 ${curve.width} ${curve.height}`"
              preserveAspectRatio="none" aria-hidden="true"
            >
              <defs>
                <linearGradient id="ov-spark-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="currentColor" stop-opacity=".22" />
                  <stop offset="1" stop-color="currentColor" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path v-if="curve.area" :d="curve.area" fill="url(#ov-spark-fill)" />
              <path :d="curve.line" />
            </svg>
          </section>

          <section v-if="!apiUnavailable" class="ui-card ov-card">
            <div class="ov-head">
              <h2>流量</h2>
              <span v-if="traffic?.rate" class="ov-note">
                现在 <b>↓ {{ formatRate(traffic.rate.download) }}</b>　<b>↑ {{ formatRate(traffic.rate.upload) }}</b>
              </span>
            </div>
            <p v-if="!chart.hasKnown" class="ov-empty-line">刚开始统计，稍后这里会有曲线。</p>
            <div v-else class="ov-bars" role="img" :aria-label="trafficAria">
              <div class="ov-plot">
                <div class="ov-cols" :class="{ 'ov-cols--ready': barsReady }">
                  <span v-for="(bar, index) in chart.bars" :key="index" class="ov-slot">
                    <i
                      v-if="bar.height !== null" :class="{ live: bar.live }"
                      :style="{ height: `${bar.height}%` }"
                    />
                  </span>
                </div>
                <span v-for="tick in chart.ticks" :key="tick.value" class="ov-line" :style="{ bottom: `${tick.bottom}%` }">
                  <i>{{ tick.label }}</i>
                </span>
              </div>
              <div class="ov-axis">
                <span
                  v-for="label in timeLabels" :key="label.index" :class="{ 'ov-wide': label.wide }"
                  :style="{ left: timeLabelPosition(label.index) }"
                >{{ label.text }}</span>
              </div>
            </div>
          </section>
        </div>

        <div v-if="!apiUnavailable" class="ov-col ov-col--side">
          <section class="ui-card ov-card">
            <div class="ov-head">
              <h2>出站分组</h2>
              <RouterLink v-if="allGroups.length" class="ov-note" to="/nodes">{{ groupsLinkLabel }}</RouterLink>
            </div>
            <div v-if="allGroups.length" class="ov-rows">
              <div v-for="group in groupRows" :key="group.id" class="ov-row">
                <span class="ov-name">
                  <span>{{ group.name }}</span>
                  <ArrowRight class="ov-arrow" :size="14" aria-hidden="true" />
                  <span>{{ group.node }}</span>
                </span>
                <span v-if="group.latency" class="ov-val">{{ group.latency }}</span>
                <p class="ov-sub ui-dots">
                  <span v-for="part in group.parts" :key="part">{{ part }}</span>
                </p>
              </div>
            </div>
            <UiEmpty
              v-else :icon="Waypoints" title="还没有分组"
              desc="在代理配置里添加出站分组；保存后这里会自动更新。"
            >
              <RouterLink class="ui-btn ui-btn--secondary" to="/proxy">代理配置</RouterLink>
            </UiEmpty>
          </section>

          <section class="ui-card ov-card">
            <div class="ov-head">
              <h2>流量分布</h2>
              <span class="ov-note">启动以来</span>
            </div>
            <div v-if="share.rows.length" class="ov-rows">
              <div v-for="row in share.rows" :key="row.name" class="ov-row">
                <span class="ov-name">{{ row.name }}</span>
                <span class="ov-val">{{ formatTrafficBytes(row.bytes) }} · {{ Math.round(row.percent) }}%</span>
                <span class="ov-bar"><i :style="{ width: `${row.percent}%` }" /></span>
              </div>
            </div>
            <p v-else class="ov-empty-line">还没有经过代理的流量。</p>
            <p class="ov-foot">不含内核直接转发的直连流量。</p>
          </section>
        </div>

        <section v-else class="ui-card ov-card ov-off">
          <UiEmpty :icon="WifiOff" :title="offTitle" :desc="offDescription">
            <button
              v-if="offButtonLabel" class="ui-btn ui-btn--secondary" type="button"
              :disabled="offButtonBusy" :aria-busy="offButtonBusy || undefined" @click="offAction"
            >
              <span v-if="offButtonBusy" class="ui-spin" aria-hidden="true" />
              {{ offButtonLabel }}
            </button>
          </UiEmpty>
        </section>
      </div>

      <div class="ov-trio">
        <section class="ui-card ov-card">
          <div class="ov-head">
            <h2>客户端</h2>
            <span class="ov-note">最近 15 分钟</span>
          </div>
          <div v-if="clientRows.length" class="ov-rows">
            <div v-for="row in clientRows" :key="row.id" class="ov-row">
              <span class="ov-name">{{ row.label }}</span>
              <span class="ov-val">{{ row.count.toLocaleString('en-US') }} 条</span>
            </div>
          </div>
          <p v-else class="ov-empty-line">最近 15 分钟没有新建连接。</p>
        </section>

        <section class="ui-card ov-card">
          <div class="ov-head">
            <h2>目标</h2>
            <span class="ov-note">最近 15 分钟</span>
          </div>
          <div v-if="targetRows.length" class="ov-rows">
            <div v-for="row in targetRows" :key="row.id" class="ov-row">
              <span class="ov-name">{{ row.label }}</span>
              <span class="ov-val">{{ row.count.toLocaleString('en-US') }} 条</span>
            </div>
          </div>
          <p v-else class="ov-empty-line">最近 15 分钟没有新建连接。</p>
        </section>

        <section class="ui-card ov-card ov-attn" :class="{ 'ov-attn--active': attention.length > 0 }">
          <div class="ov-head">
            <h2>需要注意</h2>
            <span v-if="attention.length" class="ui-tag ui-tag--warn">{{ attention.length }} 项</span>
          </div>
          <div v-if="attention.length" class="ov-rows">
            <div v-for="item in attention" :key="item.id" class="ov-row">
              <span class="ov-name">
                <i class="ui-dot" :class="`ui-dot--${attentionDot(item.tone)}`" aria-hidden="true" />
                <span>{{ item.title }}</span>
              </span>
              <RouterLink v-if="item.to" class="ov-note" :to="item.to">{{ item.action }} ↗</RouterLink>
              <p v-if="item.detail" class="ov-sub">{{ item.detail }}</p>
            </div>
          </div>
          <p v-else class="ov-empty-line">没有需要处理的事项。</p>
        </section>
      </div>
    </div>
  </div>
</template>
