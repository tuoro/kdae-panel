<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, toRef } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  Check,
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
import { formatElapsedSince, formatMetric } from '../utils/format'
import { logLevelBelow, updateDaeLogLevel, type DaeLogLevel } from '../utils/loglevel'
import { groupKindLabel, isRandomGroup, latencyText, nodeCountText } from '../utils/nodeGroups'
import {
  connectionCurve,
  kernelVersion,
  settledForAction,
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

type ServiceAction = 'start' | 'restart' | 'suspend' | 'stop' | 'reload'
type SourceKey = 'service' | 'connections' | 'traffic' | 'groups'
interface Sources {
  service: ServiceStatus
  connections: ConnectionsResponse
  traffic: TrafficResponse
  groups: DaeGroupsResponse
}
interface ReadResult {
  data: Partial<Sources>
  errors: Partial<Record<SourceKey, string>>
}

const confirm = useConfirm()
const data = reactive<Partial<Sources>>({})
const errors = ref<Partial<Record<SourceKey, string>>>({})
const now = ref(Date.now())
const busy = ref('')
const actionError = ref('')
const reloaded = ref(false)
const daeReport = ref<DaeReport | null>(null)
const configContent = ref<string | null>(null)
const geo = ref<GeoStatus | null>(null)
const diagnostics = ref<DiagnosticReport | null>(null)
const panelUpdate = ref<PanelUpdatePayload | null>(null)
let reloadedTimer: number | undefined
let firstRead = true

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : '请求失败，请稍后重试'
}

function clearReloaded(): void {
  if (reloadedTimer !== undefined) window.clearTimeout(reloadedTimer)
  reloadedTimer = undefined
  reloaded.value = false
}

async function readAll(signal?: AbortSignal): Promise<ReadResult> {
  const request = <T,>(path: string, timeoutMs: number) =>
    getJSON<T>(path, signal ? { signal, timeoutMs } : { timeoutMs })
  const [service, connections, traffic, groups] = await Promise.allSettled([
    request<ServiceStatus>('/api/v1/service', POLL_TIMEOUT_MS),
    request<ConnectionsResponse>('/api/v1/connections?window=15&buckets=24&limit=1', SLOW_POLL_TIMEOUT_MS),
    request<TrafficResponse>('/api/v1/dae/traffic', POLL_TIMEOUT_MS),
    request<DaeGroupsResponse>('/api/v1/dae/groups', SLOW_POLL_TIMEOUT_MS),
  ] as const)
  const result: ReadResult = { data: {}, errors: {} }
  if (service.status === 'fulfilled') result.data.service = service.value
  else result.errors.service = messageOf(service.reason)
  if (connections.status === 'fulfilled') result.data.connections = connections.value
  else result.errors.connections = messageOf(connections.reason)
  if (traffic.status === 'fulfilled') result.data.traffic = traffic.value
  else result.errors.traffic = messageOf(traffic.reason)
  if (groups.status === 'fulfilled') result.data.groups = groups.value
  else result.errors.groups = messageOf(groups.reason)
  return result
}

function apply(result: ReadResult): void {
  Object.assign(data, result.data)
  errors.value = result.errors
  now.value = Date.now()
}

async function refreshMeta(): Promise<void> {
  // /config 只用来判断有没有节点；/dae/groups 可用时不再读它。
  const config = data.groups === undefined
    ? getJSON<ConfigDocument>('/api/v1/config', { timeoutMs: POLL_TIMEOUT_MS })
    : Promise.resolve(null)
  const [cap, geoResult, diag, update, configResult] = await Promise.allSettled([
    getJSON<DaeReport>('/api/v1/dae/capabilities', { timeoutMs: SLOW_POLL_TIMEOUT_MS }),
    getJSON<GeoStatus>('/api/v1/dae/geo'),
    getJSON<DiagnosticReport>('/api/v1/diagnostics/report'),
    getJSON<PanelUpdatePayload>('/api/v1/panel/update'),
    config,
  ] as const)
  if (cap.status === 'fulfilled') daeReport.value = cap.value
  if (geoResult.status === 'fulfilled') geo.value = geoResult.value
  if (diag.status === 'fulfilled') diagnostics.value = diag.value
  if (update.status === 'fulfilled') panelUpdate.value = update.value
  if (configResult.status === 'fulfilled' && configResult.value) {
    configContent.value = configResult.value.content
  } else if (configResult.status === 'rejected' && configResult.reason instanceof APIError && configResult.reason.status === 404) {
    configContent.value = null
  }
}

const polling = useVisiblePolling({
  refresh: async (signal) => {
    if (busy.value) return
    const result = await readAll(signal)
    if (signal.aborted) return
    apply(result)
    if (firstRead) {
      firstRead = false
      void refreshMeta()
    }
  },
  intervalMs: POLL_INTERVAL_MS,
})

function retry(): void {
  errors.value = {}
  polling.cancel()
  void polling.poll()
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await new Promise((resolve) => window.setTimeout(resolve, 1000))
    const result = await readAll()
    if (settledForAction(result.data.service, result.data.connections) || attempt === 4) {
      apply(result)
      break
    }
  }
  await refreshMeta()
}

async function act(name: string, run: () => Promise<void>): Promise<void> {
  if (busy.value) return
  clearReloaded()
  busy.value = name
  actionError.value = ''
  polling.cancel()
  try {
    await run()
  } catch (error) {
    actionError.value = messageOf(error)
  }
  await settle()
  busy.value = ''
  polling.cancel()
  await polling.poll()
}

const loaded = computed(() => Boolean(data.service && data.connections))
const pageError = computed(() => loaded.value ? '' : errors.value.service || errors.value.connections || '')
const loading = computed(() => !loaded.value && !pageError.value)
const staleNotice = computed(() => {
  const keys: SourceKey[] = ['service', 'connections', 'traffic', 'groups']
  const reasons = keys
    .filter((key) => data[key] !== undefined && errors.value[key])
    .map((key) => errors.value[key])
  return reasons.length ? `读取失败，当前显示上次数据：${reasons.join('；')}` : ''
})

const running = computed(() => data.service?.activeState === 'active' || data.service?.activeState === 'reloading')
const suspended = computed(() => data.service?.suspended === true)
const facts = computed<UiFact[]>(() => {
  if (!data.service) return []
  const active = running.value
  const status = suspended.value ? '已暂停' : active ? '运行中' : data.service.activeState === 'failed' ? '运行失败' : '未运行'
  const dot: UiFact['dot'] = suspended.value ? 'warn' : active ? 'ok' : data.service.activeState === 'failed' ? 'err' : 'off'
  const list: UiFact[] = [{ label: '状态', value: status, dot }]
  if (active) {
    list.push({ label: '已运行', value: formatElapsedSince(data.service.startedAt || data.service.activeSince, now.value) })
  }
  list.push({ label: '内核', value: kernelVersion(daeReport.value?.version) || '—' })
  if (active) {
    list.push({ label: '内存', value: formatMetric(data.service.memoryBytes) })
    if (data.groups) list.push({ label: '节点', value: nodeCountText(data.groups.nodes) })
  }
  return list
})

const logLevelInsufficient = computed(() => {
  const connections = data.connections
  return Boolean(connections && connections.source === 'log' && logLevelBelow(connections.logLevel, connections.requiredLogLevel))
})
const logsEnough = computed(() => {
  const connections = data.connections
  if (!connections) return false
  if (connections.source === 'api') return true
  return connections.logsOk && !logLevelBelow(connections.logLevel, connections.requiredLogLevel)
})
const apiUnavailable = computed(() => Boolean(data.connections && data.connections.source !== 'api'))
const offDescription = computed(() => {
  const native = data.connections?.nativeApi
  if (native?.enabled && !native.reachable) return '配置里已经开启 API，重启 dae 后生效。'
  if (native && !native.enabled && !native.supported) return '这个版本的 dae 没有 API。'
  if (native?.enabled && native.reachable) return '正在读取 dae 的 API。'
  return logsEnough.value ? '这两样由 dae 的 API 提供，现在没有开启。' : '这些由 dae 的 API 提供，现在没有开启。'
})
const requiredLevel = computed(() => data.connections?.requiredLogLevel ?? 'info')
const offKind = computed<'native' | 'debug' | ''>(() => {
  if (apiPrompt.value === 'offer' || apiPrompt.value === 'restart') return 'native'
  const native = data.connections?.nativeApi
  if (native && !native.enabled && !native.supported && logLevelInsufficient.value) return 'debug'
  return ''
})
const offButtonLabel = computed(() => {
  if (offKind.value === 'native') return apiActionLabel.value
  if (offKind.value === 'debug') return `切换为 ${requiredLevel.value}`
  return ''
})
const offButtonBusy = computed(() => busy.value !== '' || apiEnabling.value)

const {
  prompt: apiPrompt,
  actionLabel: apiActionLabel,
  enabling: apiEnabling,
  confirmEnable,
  enable: enableNativeAPI,
} = useNativeAPI(toRef(data, 'connections'), async () => {}, {
  onError: (message) => { actionError.value = message },
})

function offAction(): void {
  if (offKind.value === 'native') {
    actionError.value = ''
    confirmEnable(() => act('native-api', enableNativeAPI))
  } else if (offKind.value === 'debug') {
    void switchLogLevel()
  }
}

async function switchLogLevel(): Promise<void> {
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
  await act('log-level', async () => {
    await updateDaeLogLevel(level as DaeLogLevel)
  })
}

/* ---------- 连接 ---------- */

const connectionNotice = computed(() => emptyConnectionNotice(data.connections ?? null))
const curve = computed(() => connectionCurve(data.connections?.series ?? [], data.connections?.seriesSince))
const connectionTotal = computed(() => (data.connections?.summary.windowEvents ?? 0).toLocaleString('en-US'))
const volumeSubs = computed(() => {
  const connections = data.connections
  const summary = connections?.summary
  const items: Array<{ label: string; value: string }> = []
  if (connections?.source === 'api') {
    items.push({ label: '进行中', value: (summary?.activeConnections ?? 0).toLocaleString('en-US') })
  }
  items.push({ label: '客户端', value: (summary?.windowClients ?? 0).toLocaleString('en-US') })
  items.push({ label: '目标', value: (summary?.windowTargets ?? 0).toLocaleString('en-US') })
  return items
})
const clientRows = computed(() => data.connections?.facets.clients.slice(0, 5) ?? [])
const targetRows = computed(() => data.connections?.facets.targets.slice(0, 5) ?? [])

/* ---------- 流量 ---------- */

const chart = computed(() => trafficChart(data.traffic?.buckets ?? []))
const timeLabels = computed(() => trafficTimeLabels(data.traffic?.buckets ?? []))
const share = computed(() => trafficShare(data.traffic?.outbounds ?? []))
const trafficAria = computed(() => {
  const result = chart.value
  if (!result.hasKnown) return '最近一小时流量，刚开始统计，稍后这里会有曲线。'
  const rate = data.traffic?.rate
  const nowText = rate
    ? `现在下行 ${formatMetric(rate.download, '/s')}、上行 ${formatMetric(rate.upload, '/s')}`
    : '现在速度未知'
  return `最近一小时流量，最高 ${formatMetric(result.maxRate ?? 0, '/s')}，${nowText}。`
})

/* ---------- 出站分组 ---------- */

const allGroups = computed(() => data.groups?.groups ?? [])
const groupRows = computed(() => {
  if (!data.groups) return []
  const nodesById = new Map(data.groups.nodes.map((node) => [node.id, node]))
  const activeByOutbound = new Map((data.traffic?.outbounds ?? []).map((outbound) => [outbound.name, outbound.active]))
  return data.groups.groups.slice(0, 6).map((group) => {
    const tcpNode = group.tcp ? nodesById.get(group.tcp) : undefined
    const udpNode = group.udp ? nodesById.get(group.udp) : undefined
    const current = tcpNode ?? udpNode
    const random = isRandomGroup(group)
    const active = activeByOutbound.get(group.name) ?? 0
    const memberNodes = group.members
      .map((id) => nodesById.get(id))
      .filter((node): node is DaeNode => node !== undefined)
    return {
      id: group.id,
      name: group.name,
      node: random ? '随机' : current?.name ?? '还没有选中节点',
      latency: random || !current ? '' : latencyText(current.tcp),
      sub: random
        ? `${nodeCountText(memberNodes)} · 进行中 ${active} 条`
        : `${group.pinned ? '已固定' : groupKindLabel(group)} · 进行中 ${active} 条`,
    }
  })
})

/* ---------- 需要注意 ---------- */

interface AttentionItem {
  id: string
  dot: 'warn' | 'err' | 'off'
  title: string
  detail: string
  to?: string
  action?: string
}

const attention = computed<AttentionItem[]>(() => {
  const items: AttentionItem[] = []
  let nodeCount: number | null = null
  if (data.groups !== undefined) nodeCount = data.groups.nodes.length
  else if (configContent.value !== null) nodeCount = readSection(configContent.value, 'node').entries.length
  if (nodeCount === 0) {
    items.push({
      id: 'no-nodes', dot: 'warn', title: '还没有任何节点',
      detail: '粘贴分享链接导入，或添加订阅', to: '/proxy', action: '代理配置',
    })
  }
  for (const file of geo.value?.files ?? []) {
    if (!file.present) {
      items.push({
        id: `geo-${file.name}`, dot: 'warn', title: `${file.name} 尚未安装`,
        detail: '路由规则用到 geosite 时需要先下载', to: '/geo', action: 'Geo 数据',
      })
    }
  }
  const report = diagnostics.value
  if (report && report.counts.error > 0) {
    items.push({
      id: 'diag-error', dot: 'err', title: `诊断发现 ${report.counts.error} 项故障`,
      detail: report.items.find((item) => item.level === 'error')?.summary ?? '',
      to: '/diagnostics', action: '故障诊断',
    })
  } else if (report && report.counts.warning > 0) {
    items.push({
      id: 'diag-warn', dot: 'warn', title: `诊断有 ${report.counts.warning} 项需要确认`,
      detail: report.items.find((item) => item.level === 'warning')?.summary ?? '',
      to: '/diagnostics', action: '故障诊断',
    })
  }
  if (panelUpdate.value?.check.updateAvailable) {
    items.push({
      id: 'panel-update', dot: 'off', title: `面板有新版本 ${panelUpdate.value.check.latest}`,
      detail: `当前 ${panelUpdate.value.check.current}`, to: '/settings', action: '面板设置',
    })
  }
  if (data.service && data.service.unitFileState !== 'enabled' && running.value) {
    items.push({
      id: 'not-enabled', dot: 'off', title: 'dae 未设为开机自启',
      detail: '系统重启后不会自动恢复代理', to: '/diagnostics', action: '故障诊断',
    })
  }
  return items
})

/* ---------- 服务操作 ---------- */

const menuItems = computed<UiMenuItem[]>(() => {
  const disabled = busy.value !== ''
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

function runMainAction(): void {
  if (!data.service || busy.value) return
  void runServiceAction(running.value ? 'reload' : 'start')
}

async function runServiceAction(action: ServiceAction): Promise<void> {
  let ok = false
  await act(action, async () => {
    await postJSON<{ message?: string }>(`/api/v1/service/actions/${action}`)
    ok = true
  })
  if (ok && action === 'reload') {
    reloaded.value = true
    reloadedTimer = window.setTimeout(() => { reloaded.value = false; reloadedTimer = undefined }, 1600)
  }
}

async function askAction(action: 'restart' | 'suspend' | 'stop'): Promise<void> {
  if (busy.value) return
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
  void runServiceAction(action)
}

function onMenuSelect(value: string): void {
  if (value === 'restart' || value === 'suspend' || value === 'stop') void askAction(value)
}

onMounted(() => {
  polling.start()
})

onBeforeUnmount(() => {
  polling.stop()
  clearReloaded()
})
</script>

<template>
  <div class="page-stack ov-page">
    <UiPageHeader title="概览">
      <template #meta>
        <UiFacts v-if="data.service" class="ov-facts" :facts="facts" />
      </template>
      <template v-if="data.service" #actions>
        <button
          class="ui-btn" :class="[running && !suspended ? 'ui-btn--secondary' : 'ui-btn--primary']"
          type="button" :disabled="busy !== ''" :aria-busy="busy === 'start' || busy === 'restart' || busy === 'reload' || undefined" @click="runMainAction"
        >
          <span v-if="busy === 'start' || busy === 'restart' || busy === 'reload'" class="ui-spin" aria-hidden="true" />
          <Check v-else-if="reloaded" :size="16" aria-hidden="true" />
          <RefreshCw v-else-if="running" :size="16" aria-hidden="true" />
          <Play v-else :size="16" aria-hidden="true" />
          {{ reloaded ? '已重载' : suspended ? '恢复运行' : running ? '无损重载' : '启动 dae' }}
        </button>
        <UiMenu
          v-if="running" :items="menuItems" label="更多操作" size="md" @select="onMenuSelect"
        />
      </template>
    </UiPageHeader>

    <p v-if="suspended" class="ui-notice">
      <TriangleAlert :size="16" aria-hidden="true" />
      <span>代理流量已停止处理，dae 进程还在运行。</span>
    </p>
    <p v-if="actionError || staleNotice" class="ui-notice" :class="{ 'ui-notice--err': Boolean(actionError) }" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" />
      <span>{{ actionError || staleNotice }}</span>
    </p>

    <div v-if="loading" class="ov">
      <section class="ui-card ov-card ov-off ov-off--wide">
        <UiSkeleton :lines="4" label="正在读取概览" />
      </section>
    </div>

    <div v-else-if="pageError" class="ov">
      <section class="ui-card ov-card ov-off ov-off--wide">
        <UiEmpty :icon="TriangleAlert" title="读取概览失败" :desc="pageError">
          <button class="ui-btn ui-btn--secondary" type="button" @click="retry">重试</button>
        </UiEmpty>
      </section>
    </div>

    <div v-else class="ov">
      <template v-if="running">
        <div class="ov-grid" :class="{ 'ov-grid--single': apiUnavailable && !logsEnough }">
          <div v-if="!apiUnavailable || logsEnough" class="ov-col" :class="{ 'ov-col--solo': apiUnavailable }">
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
              <p v-if="connectionNotice" class="ov-text">
                {{ connectionNotice.text }}
                <RouterLink v-if="connectionNotice.to" :to="connectionNotice.to">{{ connectionNotice.action }} ↗</RouterLink>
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
                <span v-if="data.traffic?.rate" class="ov-note">
                  现在 <b>↓ {{ formatMetric(data.traffic.rate.download, '/s') }}</b>　<b>↑ {{ formatMetric(data.traffic.rate.upload, '/s') }}</b>
                </span>
              </div>
              <p v-if="!data.traffic" class="ov-text">{{ errors.traffic || '还没有流量数据。' }}</p>
              <p v-else-if="!chart.hasKnown" class="ov-text">刚开始统计，稍后这里会有曲线。</p>
              <div v-else class="ov-bars" role="img" :aria-label="trafficAria">
                <div class="ov-plot">
                  <div class="ov-cols">
                    <span v-for="bar in chart.bars" :key="bar.at" class="ov-slot">
                      <i
                        v-if="bar.height !== null" :class="{ live: bar.live }"
                        :style="{ height: `${bar.height}%` }"
                      />
                    </span>
                  </div>
                  <span v-for="tick in chart.ticks" :key="tick.label" class="ov-line" :style="{ bottom: `${tick.bottom}%` }">
                    <i>{{ tick.label }}</i>
                  </span>
                </div>
                <div class="ov-axis">
                  <span
                    v-for="label in timeLabels" :key="label.index" :class="{ 'ov-wide': label.wide }"
                    :style="{ left: `${label.left}%` }"
                  >{{ label.text }}</span>
                </div>
              </div>
            </section>
          </div>

          <div v-if="!apiUnavailable" class="ov-col ov-col--side">
            <section class="ui-card ov-card">
              <div class="ov-head">
                <h2>出站分组</h2>
                <RouterLink v-if="allGroups.length" class="ov-note" to="/nodes">
                  {{ allGroups.length > 6 ? `全部 ${allGroups.length} 个分组` : '切换节点' }}
                </RouterLink>
              </div>
              <div v-if="!data.groups" class="ov-text">{{ errors.groups || '还没有分组数据。' }}</div>
              <div v-else-if="allGroups.length" class="ov-rows">
                <div v-for="group in groupRows" :key="group.id" class="ov-row">
                  <span class="ov-name ov-group-name">
                    <span class="ov-group-label">{{ group.name }}</span>
                    <ArrowRight class="ov-arrow" :size="14" aria-hidden="true" />
                    <span class="ov-group-node">{{ group.node }}</span>
                  </span>
                  <span v-if="group.latency" class="ov-val">{{ group.latency }}</span>
                  <p class="ov-sub">{{ group.sub }}</p>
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
              <p v-if="!data.traffic" class="ov-text">{{ errors.traffic || '还没有流量数据。' }}</p>
              <div v-else-if="share.length" class="ov-rows">
                <div v-for="row in share" :key="row.name" class="ov-row">
                  <span class="ov-name">{{ row.name }}</span>
                  <span class="ov-val">{{ formatMetric(row.bytes) }} · {{ Math.round(row.percent) }}%</span>
                  <span class="ov-bar"><i :style="{ width: `${row.percent}%` }" /></span>
                </div>
              </div>
              <p v-else class="ov-text">还没有经过代理的流量。</p>
              <p class="ov-text">不含内核直接转发的直连流量。</p>
            </section>
          </div>

          <section v-if="apiUnavailable" class="ui-card ov-card ov-off" :class="{ 'ov-off--wide': !logsEnough }">
            <UiEmpty :icon="WifiOff" :title="logsEnough ? '流量和节点还看不到' : '连接、流量和节点还看不到'" :desc="offDescription">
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
      </template>

      <section v-else class="ui-card ov-card ov-off ov-off--wide">
        <UiEmpty :icon="Power" title="dae 没有运行" desc="启动后这里会显示连接、流量和节点。" />
      </section>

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
          <p v-else class="ov-text">最近 15 分钟没有新建连接。</p>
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
          <p v-else class="ov-text">最近 15 分钟没有新建连接。</p>
        </section>

        <section class="ui-card ov-card ov-attn" :class="{ 'ov-attn--active': attention.length > 0 }">
          <div class="ov-head">
            <h2>需要注意</h2>
            <span v-if="attention.length" class="ui-tag ui-tag--warn">{{ attention.length }} 项</span>
          </div>
          <div v-if="attention.length" class="ov-rows">
            <div v-for="item in attention" :key="item.id" class="ov-row">
              <span class="ov-name">
                <i class="ui-dot" :class="`ui-dot--${item.dot}`" aria-hidden="true" />
                <span>{{ item.title }}</span>
              </span>
              <RouterLink v-if="item.to" class="ov-note" :to="item.to">{{ item.action }}</RouterLink>
              <p v-if="item.detail" class="ov-sub">{{ item.detail }}</p>
            </div>
          </div>
          <p v-else class="ov-text">没有需要处理的事项。</p>
        </section>
      </div>
    </div>
  </div>
</template>
