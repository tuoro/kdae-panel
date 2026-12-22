<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  NAlert,
  NButton,
  NCollapseTransition,
  NDataTable,
  NDrawer,
  NDrawerContent,
  NEmpty,
  NIcon,
  NInput,
  NSelect,
  NSpace,
  NSpin,
  NSwitch,
  NText,
  useDialog,
  useMessage,
  type DataTableColumns,
  type DataTableSortState,
} from 'naive-ui'
import {
  ArrowDownOutline,
  ArrowForwardOutline,
  ArrowUpOutline,
  FunnelOutline,
  RefreshOutline,
  SearchOutline,
} from '@vicons/ionicons5'
import { getJSON, POLL_TIMEOUT_MS, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useNativeAPI } from '../composables/useNativeAPI'
import type { ConnectionEvent, ConnectionFacet, ConnectionFacets, ConnectionSnapshot, ConnectionsResponse } from '../types/api'
import { formatBytes, formatDateTime, formatElapsedSince } from '../utils/format'
import { emptyConnectionNotice } from '../utils/connectionNotice'
import { updateDaeLogLevel, logLevelBelow, type DaeLogLevel } from '../utils/loglevel'

const message = useMessage()
const dialog = useDialog()
const mobile = useMobileViewport()
const data = ref<ConnectionsResponse | null>(null)
const loading = ref(true)
const refreshing = ref(false)
const autoRefresh = ref(true)
const errorMessage = ref('')
const logLevelSaving = ref(false)
const search = ref('')
const outbound = ref<string | null>(null)
const network = ref<string | null>(null)
const connectionState = ref<string | null>(null)
const limit = ref(500)
const windowMinutes = ref(15)
const filtersOpen = ref(false)
const endpointDrawerOpen = ref(false)
const facetDrawerOpen = ref(false)
const facetDimension = ref<keyof ConnectionFacets>('targets')
const selectedFacet = ref<{ dimension: keyof ConnectionFacets, id: string } | null>(null)
const sortOrder = ref<'descend' | 'ascend'>('descend')
const now = ref(Date.now())
let refreshTimer: number | undefined
let snapshotTimer: number | undefined
let clockTimer: number | undefined
let snapshotInFlight = false
let loadRequest = 0
let snapshotRequest = 0
let loadController: AbortController | undefined
let snapshotController: AbortController | undefined

const limitOptions = [100, 200, 500, 1000, 2000].map((value) => ({ label: `${value} 条`, value }))
const windowOptions = [
  { label: '最近 5 分钟', value: 5 },
  { label: '最近 15 分钟', value: 15 },
  { label: '最近 1 小时', value: 60 },
  { label: '最近 6 小时', value: 360 },
  { label: '最近 24 小时', value: 1440 },
]
const networkOptions = [
  { label: '全部协议', value: '' },
  { label: 'TCP', value: 'tcp' },
  { label: 'UDP', value: 'udp' },
]
const stateOptions = [
  { label: '全部状态', value: '' },
  { label: '进行中', value: 'active' },
  { label: '已结束', value: 'closed' },
]
const mobileListCap = 100
const desktopFacetCap = 6
const facetOptions: Array<{ label: string, value: keyof ConnectionFacets }> = [
  { label: '目标', value: 'targets' },
  { label: '客户端', value: 'clients' },
  { label: '节点', value: 'nodes' },
  { label: '出站组', value: 'groups' },
]
const entries = computed(() => data.value?.entries ?? [])
const summary = computed(() => data.value?.summary)
// 从 dae 的 API 读取时才知道连接还在不在、传了多少；日志只在建立时写一行。
const fromAPI = computed(() => data.value?.source === 'api')
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable: confirmEnableAPI } =
  useNativeAPI(data, () => load(true))
const snapshotLabel = computed(() => data.value?.snapshotAt ? formatDateTime(data.value.snapshotAt) : '等待快照')
const socketReadable = computed(() => Boolean(data.value?.serviceRunning && data.value.snapshotOk))
const hasRecentSocketSamples = computed(() => socketReadable.value &&
  ((summary.value?.sampledTcpPeak ?? 0) > 0 || (summary.value?.sampledUdpPeak ?? 0) > 0))
// 头条跟着所选时间窗走，不写死
const windowLabel = computed(() =>
  windowOptions.find((option) => option.value === windowMinutes.value)?.label ?? '所选时段')
// 峰值取的是 30 秒窗口内所有离散采样的最大值。"当前"是单次点采样，在 dae 的
// 架构下几乎总是 0——直连走 eBPF 不产生 userspace socket，代理短连接在两次
// 采样之间生灭。同一份数据，峰值是唯一站得住的说法。
const socketPeakValue = computed(() => {
  if (!socketReadable.value) return visibleSocketCount(undefined)
  const tcp = summary.value?.sampledTcpPeak ?? 0
  const udp = summary.value?.sampledUdpPeak ?? 0
  return tcp > 0 || udp > 0 ? `${tcp} · ${udp}` : '未捕获'
})
const endpointCountValue = computed(() => {
  if (!data.value) return '—'
  if (!data.value.serviceRunning) return '未运行'
  if (!data.value.snapshotOk) return '—'
  return data.value.endpoints.length > 0 ? String(data.value.endpoints.length) : '未捕获'
})
const socketSnapshotNote = computed(() => {
  if (!data.value) return '正在读取 dae socket 快照…'
  if (!data.value.serviceRunning) return 'dae 当前未运行，没有可采集的进程 socket。'
  if (!data.value.snapshotOk) return '暂时无法读取 dae 进程的 socket 快照。'
  const seconds = Math.max(1, data.value.socketWindowSeconds)
  const peak = hasRecentSocketSamples.value
    ? `socket 峰值取自近 ${seconds} 秒内的离散采样。`
    : `近 ${seconds} 秒的离散采样尚未捕获到 dae socket。`
  return `${peak}这里只统计 dae 进程持有的 userspace socket；短连接、直连和 eBPF 数据面连接不会出现，因此“未捕获”不代表没有代理流量——上方的新建连接才是完整的口径。`
})
const activeFilterCount = computed(() => Number(!!outbound.value) + Number(!!network.value) +
  Number(!!stateFilter.value) + Number(!!selectedFacet.value))
// 切回日志来源后没有状态可筛，不能让一个看不见的筛选条件把列表清空。
const stateFilter = computed(() => fromAPI.value ? connectionState.value : null)
const facetItems = computed(() => data.value?.facets[facetDimension.value] ?? [])
const visibleFacets = computed(() => facetItems.value.slice(0, desktopFacetCap))
const facetMaximum = computed(() => facetItems.value[0]?.count ?? 1)
const facetDimensionLabel = computed(() => facetOptions.find((option) => option.value === facetDimension.value)?.label ?? '分布')
const activeFacet = computed(() => {
  const selected = selectedFacet.value
  if (!selected || selected.dimension !== facetDimension.value) return null
  return facetItems.value.find((item) => item.id === selected.id) ?? null
})
const outboundOptions = computed(() => {
  return [
    { label: '全部出站', value: '' },
    ...(data.value?.facets.groups ?? []).map((item) => ({ label: item.label, value: item.id })),
  ]
})

const filteredEntries = computed(() => {
  const query = search.value.trim().toLowerCase()
  const cutoff = now.value - windowMinutes.value * 60_000
  const filtered = entries.value.filter((entry) => {
    // 进行中的连接不论何时建立都列出来：它是此刻的状态。
    if (Date.parse(entry.at) < cutoff && entry.state !== 'active') return false
    if (stateFilter.value && entry.state !== stateFilter.value) return false
    if (network.value && !entry.network.startsWith(network.value)) return false
    if (outbound.value && entry.outbound !== outbound.value) return false
    if (selectedFacet.value && !matchesFacet(entry, selectedFacet.value)) return false
    if (!query) return true
    return [entry.src, entry.dst, entry.dstAddr, entry.sniffed, entry.dialer, entry.outbound, entry.policy, entry.pname, entry.mac]
      .some((value) => value?.toLowerCase().includes(query))
  })
  const direction = sortOrder.value === 'descend' ? -1 : 1
  return filtered.sort((left, right) => {
    const delta = Date.parse(left.at) - Date.parse(right.at)
    return delta === 0 ? left.src.localeCompare(right.src) : delta * direction
  })
})

const mobileEntries = computed(() => filteredEntries.value.slice(0, mobileListCap))
const endpointMaximum = computed(() => data.value?.endpoints[0]?.count ?? 1)
const requiredLogLevel = computed<DaeLogLevel>(() => data.value?.requiredLogLevel ?? 'info')
const debugHistoryRequired = computed(() => requiredLogLevel.value === 'debug')
const connectionNotice = computed(() => emptyConnectionNotice(data.value))
const historySuppressed = computed(() => {
  if (fromAPI.value) return false
  return logLevelBelow(data.value?.logLevel, requiredLogLevel.value)
})

function visibleSocketCount(value?: number): string {
  if (!data.value) return '—'
  if (!data.value.serviceRunning) return '未运行'
  if (!data.value.snapshotOk) return '—'
  return value && value > 0 ? String(value) : '未捕获'
}

const emptyDescription = computed(() => {
  if (historySuppressed.value) return '当前日志级别不记录连接建立流水'
  if (fromAPI.value) return activeFilterCount.value || search.value ? '没有符合条件的连接' : '所选时段没有经过 dae 转发的连接'
  if (data.value?.snapshotOk && ((summary.value?.outboundTcp ?? 0) > 0 || (summary.value?.udpSockets ?? 0) > 0)) {
    return '所选时段没有新建连接；现有连接可能更早建立或正在复用'
  }
  return '所选时段没有新的连接建立日志'
})

function destinationTitle(event: ConnectionEvent): string {
  return event.sniffed || event.dst
}

function sourceDetail(event: ConnectionEvent): string {
  return [event.pname, event.mac].filter(Boolean).join(' · ')
}

function connectionHost(value: string): string {
  const trimmed = value.trim()
  const bracketed = trimmed.match(/^\[([^\]]+)](?::\d+)?$/)
  if (bracketed) return bracketed[1]
  const firstColon = trimmed.indexOf(':')
  const lastColon = trimmed.lastIndexOf(':')
  if (firstColon > 0 && firstColon === lastColon && /^\d+$/.test(trimmed.slice(lastColon + 1))) {
    return trimmed.slice(0, lastColon)
  }
  return trimmed
}

function targetFacetID(event: ConnectionEvent): string {
  return connectionHost(event.sniffed || event.dst).toLowerCase().replace(/\.$/, '')
}

function clientFacetID(event: ConnectionEvent): string {
  const mac = normalizedClientMAC(event.mac)
  if (mac) return `mac:${mac}`
  return `ip:${connectionHost(event.src).toLowerCase()}`
}

function normalizedClientMAC(value?: string): string {
  const normalized = value?.trim().toLowerCase().replaceAll('-', ':') ?? ''
  const octets = normalized.split(':')
  if (![6, 8].includes(octets.length) || octets.some((octet) => !/^[0-9a-f]{2}$/.test(octet))) return ''
  if ((Number.parseInt(octets[0], 16) & 1) !== 0 || octets.every((octet) => octet === '00')) return ''
  return normalized
}

function matchesFacet(event: ConnectionEvent, selected: { dimension: keyof ConnectionFacets, id: string }): boolean {
  switch (selected.dimension) {
  case 'targets': return targetFacetID(event) === selected.id
  case 'clients': return clientFacetID(event) === selected.id
  case 'nodes': return event.dialer === selected.id
  case 'groups': return event.outbound === selected.id
  }
  return false
}

function routeTitle(event: ConnectionEvent): string {
  return [event.outbound || '未知出站', event.dialer].filter(Boolean).join(' / ')
}

function stateLabel(event: ConnectionEvent): string {
  return event.state === 'active' ? '进行中' : '已结束'
}

/** 进行中的显示已传流量，结束的显示持续多久；UDP 等 dae 没有计数的留空。 */
function stateDetail(event: ConnectionEvent): string {
  if (event.state === 'active') {
    return event.downloadBytes === undefined || event.uploadBytes === undefined
      ? ''
      : `↓ ${formatBytes(event.downloadBytes)} · ↑ ${formatBytes(event.uploadBytes)}`
  }
  if (!event.endedAt) return ''
  // dae 的时间精确到秒，同一秒内结束的写成"0 秒"会像是出错。
  return Date.parse(event.endedAt) - Date.parse(event.at) < 1000
    ? '持续不到 1 秒'
    : `持续 ${formatElapsedSince(event.at, Date.parse(event.endedAt))}`
}

function rowKey(event: ConnectionEvent): string {
  return event.id ?? `${event.network}|${event.src}|${event.dst}|${event.at}`
}

function exactTimeLabel(event: ConnectionEvent): string {
  return `${event.approxTime ? '约 ' : ''}${formatDateTime(event.at)}`
}

function agoLabel(event: ConnectionEvent): string {
  return `${formatElapsedSince(event.at, now.value)}前`
}

function clearFilters() {
  outbound.value = null
  network.value = null
  connectionState.value = null
  selectedFacet.value = null
}

function selectFacet(item: ConnectionFacet) {
  const same = selectedFacet.value?.dimension === facetDimension.value && selectedFacet.value.id === item.id
  selectedFacet.value = same ? null : { dimension: facetDimension.value, id: item.id }
  if (mobile.value) facetDrawerOpen.value = false
}

function changeFacetDimension(value: keyof ConnectionFacets) {
  facetDimension.value = value
  selectedFacet.value = null
}

function handleWindowChange(value: number) {
  windowMinutes.value = value
  selectedFacet.value = null
  void load()
}

function handleLimitChange(value: number) {
  limit.value = value
  void load()
}

const columns = computed<DataTableColumns<ConnectionEvent>>(() => [
  {
    title: () => h('div', { class: 'connection-flow-header' }, [
      h('span', '来源'),
      h('span', '目标'),
    ]),
    key: 'flow',
    minWidth: fromAPI.value ? 490 : 520,
    render: (row) => h('div', { class: 'connection-flow-cell' }, [
      h('div', { class: 'connection-primary-cell' }, [
        h('strong', { class: 'mono' }, row.src),
        h('small', [row.network, sourceDetail(row)].filter(Boolean).join(' · ')),
      ]),
      h(NIcon, { class: 'connection-flow-arrow', size: 14, 'aria-hidden': 'true' }, {
        default: () => h(ArrowForwardOutline),
      }),
      h('div', { class: 'connection-primary-cell' }, [
        h('strong', { class: 'mono' }, destinationTitle(row)),
        ...(row.dstAddr && row.dstAddr !== destinationTitle(row)
          ? [h('small', { class: 'mono' }, row.dstAddr)]
          : []),
      ]),
    ]),
  },
  {
    title: '路由', key: 'outbound', minWidth: fromAPI.value ? 190 : 220,
    render: (row) => h('div', { class: ['connection-route', `is-${row.outbound || 'unknown'}`] }, [
      h('strong', routeTitle(row)),
      ...(row.policy ? [h('small', row.policy)] : []),
    ]),
  },
  ...(fromAPI.value ? [{
    title: '状态', key: 'state', width: 180,
    render: (row: ConnectionEvent) => h('div', { class: ['connection-state-cell', `is-${row.state ?? 'closed'}`] }, [
      h('strong', stateLabel(row)),
      ...(stateDetail(row) ? [h('small', stateDetail(row))] : []),
    ]),
  }] : []),
  {
    title: '建立时间', key: 'at', width: 176, sorter: true, sortOrder: sortOrder.value,
    render: (row) => h('div', { class: 'connection-time-cell' }, [
      h('strong', agoLabel(row)),
      h('small', exactTimeLabel(row)),
    ]),
  },
])

function handleSorter(sorter: DataTableSortState | DataTableSortState[] | null) {
  const state = Array.isArray(sorter) ? sorter[0] : sorter
  sortOrder.value = state?.order === 'ascend' ? 'ascend' : 'descend'
}

function toggleSort() {
  sortOrder.value = sortOrder.value === 'descend' ? 'ascend' : 'descend'
}

async function load(silent = false) {
  if (refreshing.value) {
    if (silent) return
    loadRequest++
    loadController?.abort()
    loadController = undefined
  }
  const ticket = ++loadRequest
  const controller = new AbortController()
  loadController = controller
  refreshing.value = true
  if (!silent && !data.value) loading.value = true
  try {
    const next = await getJSON<ConnectionsResponse>(
      `/api/v1/connections?limit=${limit.value}&window=${windowMinutes.value}`,
      silent ? { signal: controller.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS } : { signal: controller.signal },
    )
    if (ticket !== loadRequest) return
    data.value = next
    errorMessage.value = ''
  } catch (error) {
    if (ticket !== loadRequest) return
    errorMessage.value = error instanceof Error ? error.message : '读取连接活动失败'
    if (!silent) message.error(errorMessage.value)
  } finally {
    if (ticket === loadRequest) {
      loadController = undefined
      refreshing.value = false
      loading.value = false
    }
  }
}

// socket 峰值与端点都取自 30 秒窗口内的离散采样。跟着 5 秒的完整轮询走只能
// 凑出六个样本，而 dae 的 socket 本就难在单次采样里抓到——所以单独按秒轮询
// 一个只做快照的轻端点（完整端点每次还要跑 systemctl、拉 journald、解析日志）。
// 只在页面可见时跑：这是真实的 /proc 扫描开销，不该在后台标签页里持续发生。
async function loadSnapshot() {
  if (snapshotInFlight || !data.value) return
  snapshotInFlight = true
  const ticket = ++snapshotRequest
  const controller = new AbortController()
  snapshotController = controller
  try {
    const snapshot = await getJSON<ConnectionSnapshot>('/api/v1/connections/snapshot', {
      signal: controller.signal,
      timeoutMs: POLL_TIMEOUT_MS,
    })
    if (ticket !== snapshotRequest || !data.value) return
    data.value = {
      ...data.value,
      snapshotAt: snapshot.snapshotAt,
      snapshotOk: snapshot.snapshotOk,
      serviceRunning: snapshot.serviceRunning,
      socketWindowSeconds: snapshot.socketWindowSeconds,
      endpoints: snapshot.endpoints,
      summary: { ...data.value.summary, ...snapshot.summary },
    }
  } catch {
    // 快照失败不该打断流水：完整轮询仍会在 5 秒后纠正这里的状态
  } finally {
    if (ticket === snapshotRequest) {
      snapshotInFlight = false
      snapshotController = undefined
    }
  }
}

async function enableConnectionHistory(targetLevel: DaeLogLevel) {
  logLevelSaving.value = true
  try {
    const result = await updateDaeLogLevel(targetLevel)
    if (data.value) data.value.logLevel = targetLevel
    message.success(result.deferred
      ? '日志级别已保存，dae 下次启动后开始记录连接流水'
      : `日志级别已切换为 ${targetLevel}，新的连接会出现在流水中`)
    await load(true)
  } catch (error) {
    message.error(error instanceof Error ? error.message : '更新 dae 日志级别失败')
  } finally {
    logLevelSaving.value = false
  }
}

function confirmConnectionHistory() {
  const targetLevel = requiredLogLevel.value
  dialog.warning({
    title: '启用连接建立流水',
    content: targetLevel === 'debug'
      ? '当前 dae 只在 debug 级别输出连接建立流水。这会增加日志量和运行开销；配置会先校验，并在保存成功后重载 dae。'
      : '这会把 global.log_level 切换为 info，保存前校验配置并在成功后重载 dae。',
    positiveText: `切换为 ${targetLevel}`,
    negativeText: '取消',
    onPositiveClick: () => enableConnectionHistory(targetLevel),
  })
}

// 切回前台时不等卡住的旧请求超时：中止它们并立刻按当前条件重新拉取。
function refreshStuckRequests() {
  loadRequest++
  loadController?.abort()
  loadController = undefined
  snapshotRequest++
  snapshotController?.abort()
  snapshotController = undefined
  snapshotInFlight = false
  refreshing.value = false
  loading.value = false
  void load(data.value !== null)
  void loadSnapshot()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && autoRefresh.value) refreshStuckRequests()
}

onMounted(() => {
  void load()
  refreshTimer = window.setInterval(() => {
    if (autoRefresh.value && document.visibilityState === 'visible') void load(true)
  }, 5000)
  snapshotTimer = window.setInterval(() => {
    if (autoRefresh.value && document.visibilityState === 'visible') void loadSnapshot()
  }, 1000)
  clockTimer = window.setInterval(() => { now.value = Date.now() }, 1000)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})
onBeforeUnmount(() => {
  window.clearInterval(refreshTimer)
  window.clearInterval(snapshotTimer)
  window.clearInterval(clockTimer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  loadRequest++
  snapshotRequest++
  loadController?.abort()
  snapshotController?.abort()
})
</script>

<template>
  <div class="page-stack connections-page">
    <div class="page-toolbar">
      <div>
        <h2>连接活动</h2>
        <NText depth="3">最近快照 {{ snapshotLabel }}</NText>
      </div>
      <NSpace align="center" class="connection-refresh-controls">
        <span class="connection-auto-refresh"><NSwitch v-model:value="autoRefresh" size="small" />自动刷新</span>
        <NButton quaternary circle size="small" :loading="refreshing" title="立即刷新" aria-label="立即刷新" @click="load()">
          <template #icon><NIcon><RefreshOutline /></NIcon></template>
        </NButton>
      </NSpace>
    </div>

    <NAlert v-if="errorMessage" type="error" closable @close="errorMessage = ''">{{ errorMessage }}</NAlert>
    <NAlert v-if="data && !data.logsOk" type="warning">暂时无法读取 dae {{ fromAPI ? '的 API' : '日志' }}，连接流水保留已经收集到的记录。</NAlert>
    <NAlert v-if="data && !data.snapshotOk" type="warning">暂时无法读取 dae 的 socket 快照，实时出站端点不可用。</NAlert>
    <NAlert v-if="data?.truncated" type="info">部分连接明细或端点已截断；页面计数基于面板当前保留或扫描到的数据。</NAlert>
    <NAlert v-if="data?.facetLimited" type="info">分布维度过多，每个维度仅返回连接数最高的 200 项。</NAlert>
    <NAlert v-if="data?.dropped" type="warning">有 {{ data.dropped }} 条疑似连接日志无法解析，dae 的日志格式可能已经变化。</NAlert>
    <NAlert v-if="apiPrompt !== 'none'" :type="apiPrompt === 'restart' || historySuppressed ? 'warning' : 'info'">
      <div class="connection-log-level-alert">
        <span v-if="apiPrompt === 'restart'">配置里已经开启 dae 的 API，重启 dae 后生效。</span>
        <span v-else-if="historySuppressed">
          当前日志级别是 <code>{{ data?.logLevel }}</code>，日志里没有连接记录。这个版本的 dae 可以直接提供连接记录，不需要开 {{ requiredLogLevel }}。
        </span>
        <span v-else>
          这个版本的 dae 可以直接提供连接记录，能看到哪些连接还在进行、传了多少流量<template v-if="debugHistoryRequired">，也不再依赖 debug 日志</template>。
        </span>
        <NButton size="small" secondary :loading="apiEnabling" @click="() => confirmEnableAPI()">{{ apiActionLabel }}</NButton>
      </div>
    </NAlert>
    <NAlert v-else-if="historySuppressed" type="warning">
      <div class="connection-log-level-alert">
        <span v-if="debugHistoryRequired">
          当前 dae 将连接建立流水写入 <code>debug</code>；当前输出级别为 <code>{{ data?.logLevel }}</code>，不会产生可读取的流水。
          启用 debug 会增加日志量和运行开销；实时 socket 统计仍可使用。
        </span>
        <span v-else>当前 dae 输出级别为 <code>{{ data?.logLevel }}</code>，不会产生连接建立流水；实时 socket 统计仍可使用。</span>
        <NButton size="small" secondary :loading="logLevelSaving" @click="confirmConnectionHistory">切换为 {{ requiredLogLevel }}</NButton>
      </div>
    </NAlert>

    <NAlert v-if="connectionNotice" :type="connectionNotice.type">
      <div class="connection-log-level-alert">
        <span>{{ connectionNotice.text }}</span>
        <RouterLink v-if="connectionNotice.to" :to="connectionNotice.to">
          <NButton size="small" secondary type="primary">{{ connectionNotice.action }}</NButton>
        </RouterLink>
      </div>
    </NAlert>

    <section class="connection-snapshot-summary" aria-label="连接摘要">
      <!-- 头条用日志流水而不是 socket 点采样：后者在 dae 的架构下几乎总是 0，
           把它放在第一位等于让整页最显眼的数字常年停在"未捕获"。删掉实时信标
           同理——它的绿/黄/灰三态里有两态几乎不会出现，一个永远停在同一态的
           指示灯不是指示灯。socket 数据降为次要一格，并如实称作采样峰值。 -->
      <div class="connection-pulse">
        <div class="connection-pulse-primary">
          <strong>{{ summary?.windowEvents ?? '—' }}</strong>
          <span class="connection-pulse-primary-label">{{ windowLabel }}新建连接</span>
        </div>
        <dl class="connection-pulse-metrics">
          <div v-if="fromAPI"><dt>进行中</dt><dd>{{ summary?.activeConnections ?? '—' }}</dd></div>
          <div><dt>客户端</dt><dd>{{ summary?.windowClients ?? '—' }}</dd></div>
          <div><dt>目标</dt><dd>{{ summary?.windowTargets ?? '—' }}</dd></div>
          <div>
            <dt>dae socket 峰值 TCP · UDP</dt>
            <dd :class="{ textual: socketPeakValue === '未捕获' || !socketReadable }">{{ socketPeakValue }}</dd>
          </div>
        </dl>
        <NButton
          text
          class="connection-endpoint-trigger"
          :disabled="!socketReadable || !data?.endpoints.length"
          @click="endpointDrawerOpen = true"
        >
          TCP 端点 <strong>{{ endpointCountValue }}</strong>
        </NButton>
      </div>
      <NText depth="3" class="connection-snapshot-note">{{ socketSnapshotNote }}</NText>
    </section>

    <section class="connection-workbench">
      <div class="connection-toolbar">
        <div class="connection-commandbar">
          <NSelect :value="windowMinutes" :options="windowOptions" class="connections-window" @update:value="handleWindowChange" />
          <NInput v-model:value="search" clearable placeholder="搜索地址、域名、节点或进程" class="connections-search">
            <template #prefix><NIcon><SearchOutline /></NIcon></template>
          </NInput>
          <NButton secondary :type="activeFilterCount ? 'primary' : 'default'" @click="filtersOpen = !filtersOpen">
            <template #icon><NIcon><FunnelOutline /></NIcon></template>
            筛选{{ activeFilterCount ? ` ${activeFilterCount}` : '' }}
          </NButton>
          <NButton v-if="mobile" size="small" quaternary class="connections-sort" @click="toggleSort">
            <template #icon>
              <NIcon><ArrowDownOutline v-if="sortOrder === 'descend'" /><ArrowUpOutline v-else /></NIcon>
            </template>
            {{ sortOrder === 'descend' ? '最新在前' : '最早在前' }}
          </NButton>
          <NText depth="3" class="connection-result-count">{{ filteredEntries.length }} / {{ entries.length }}</NText>
        </div>
        <NCollapseTransition :show="filtersOpen">
          <div class="connection-filter-panel">
            <NSelect v-model:value="outbound" clearable :options="outboundOptions" placeholder="全部出站" />
            <NSelect v-model:value="network" clearable :options="networkOptions" placeholder="全部协议" />
            <NSelect v-if="fromAPI" v-model:value="connectionState" clearable :options="stateOptions" placeholder="全部状态" />
            <NSelect :value="limit" :options="limitOptions" @update:value="handleLimitChange" />
            <NButton v-if="activeFilterCount" quaternary @click="clearFilters">清除筛选</NButton>
          </div>
        </NCollapseTransition>
      </div>

      <section class="connection-facets" aria-label="活动分布">
        <header>
          <div>
            <strong>活动分布</strong>
            <small>{{ fromAPI ? '所选时段内新建和仍在进行的连接' : '所选时段内的新建连接' }}</small>
          </div>
          <!-- 维度切换用标签页而不是分段按钮组：它只是切视图，不该长成一组按钮。
               分段器的外框会带出一根分隔线，naive-ui 把它染成 primaryColor，
               在深色底上放大后是一道发光竖条——去掉外框，这个问题就不存在了。
               写法与全站顶部的 section-tab 一致，同一个动作在各处长同一个样。 -->
          <div v-if="!mobile" class="tab-switch connection-facet-modes" role="tablist" aria-label="活动分布维度">
            <button
              v-for="option in facetOptions"
              :key="option.value"
              type="button"
              role="tab"
              class="tab-switch-item"
              :class="{ active: facetDimension === option.value }"
              :aria-selected="facetDimension === option.value"
              @click="changeFacetDimension(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </header>

        <div v-if="!mobile" class="connection-facet-desktop">
          <div v-if="visibleFacets.length" class="connection-facet-grid">
            <button
              v-for="(item, index) in visibleFacets"
              :key="item.id"
              type="button"
              class="connection-facet-row"
              :class="{ active: activeFacet?.id === item.id }"
              :aria-pressed="activeFacet?.id === item.id"
              @click="selectFacet(item)"
            >
              <span class="connection-facet-rank">{{ index + 1 }}</span>
              <span class="connection-facet-copy">
                <strong :class="{ mono: facetDimension === 'clients' }">{{ item.label }}</strong>
                <small v-if="item.note" class="mono">{{ item.note }}</small>
              </span>
              <span class="connection-facet-track" aria-hidden="true">
                <i :style="{ width: `${Math.max(4, item.count / facetMaximum * 100)}%` }"></i>
              </span>
              <strong class="connection-facet-count">{{ item.count }}</strong>
            </button>
          </div>
          <NText v-else depth="3" class="connection-facet-empty">所选时段内没有可统计的{{ facetDimensionLabel }}</NText>
          <NText v-if="facetItems.length > desktopFacetCap" depth="3" class="connection-facet-overflow">
            展示前 {{ desktopFacetCap }} 项，共 {{ facetItems.length }} 项
          </NText>
        </div>

        <button v-else type="button" class="connection-facet-mobile" @click="facetDrawerOpen = true">
          <span>
            <strong>{{ facetDimensionLabel }}分布</strong>
            <small v-if="activeFacet">已筛选 · {{ activeFacet.label }}</small>
            <small v-else-if="facetItems[0]">{{ facetItems[0].label }} · {{ facetItems[0].count }} 次</small>
            <small v-else>暂无数据</small>
          </span>
          <span>查看 {{ facetItems.length }}</span>
        </button>
      </section>

      <div class="connection-workspace">
        <div class="connection-stream">
          <NDataTable
            v-if="!mobile"
            class="connections-table"
            :columns="columns"
            :data="filteredEntries"
            :loading="loading"
            :row-key="rowKey"
            :scroll-x="fromAPI ? 1036 : 916"
            :bordered="false"
            :pagination="{ pageSize: 50 }"
            @update:sorter="handleSorter"
          >
            <template #empty><NEmpty class="empty-state" :description="emptyDescription" /></template>
          </NDataTable>

          <NSpin v-else :show="loading">
            <div v-if="mobileEntries.length" class="connection-mobile-list">
              <article
                v-for="event in mobileEntries"
                :key="rowKey(event)"
                class="connection-mobile-row"
                :class="`is-${event.outbound || 'unknown'}`"
              >
                <header>
                  <div class="connection-mobile-target">
                    <strong class="mono">{{ destinationTitle(event) }}</strong>
                    <small v-if="event.dstAddr && event.dstAddr !== destinationTitle(event)" class="mono">{{ event.dstAddr }}</small>
                  </div>
                  <time>{{ agoLabel(event) }}</time>
                </header>
                <div class="connection-mobile-route">
                  <span class="mono">{{ event.src }}</span>
                  <span aria-hidden="true">→</span>
                  <strong>{{ routeTitle(event) }}</strong>
                </div>
                <footer>
                  <span class="connection-protocol mono">{{ event.network }}</span>
                  <span v-if="event.state" class="connection-mobile-state" :class="`is-${event.state}`">
                    <strong>{{ stateLabel(event) }}</strong>{{ stateDetail(event) ? ` ${stateDetail(event)}` : '' }}
                  </span>
                  <span v-if="event.policy">{{ event.policy }}</span>
                  <span v-if="sourceDetail(event)">{{ sourceDetail(event) }}</span>
                  <time>{{ exactTimeLabel(event) }}</time>
                </footer>
              </article>
              <NText v-if="filteredEntries.length > mobileListCap" depth="3" class="conn-mobile-cap">
                移动端仅显示前 {{ mobileListCap }} 条，可用筛选缩小范围
              </NText>
            </div>
            <NEmpty v-else class="mobile-empty" :description="emptyDescription" />
          </NSpin>
        </div>
      </div>
    </section>

    <NDrawer
      v-model:show="facetDrawerOpen"
      placement="bottom"
      height="78vh"
    >
      <NDrawerContent title="活动分布" closable :native-scrollbar="false">
        <div class="connection-facet-drawer-modes" role="group" aria-label="活动分布维度">
          <button
            v-for="option in facetOptions"
            :key="option.value"
            type="button"
            :class="{ active: facetDimension === option.value }"
            :aria-pressed="facetDimension === option.value"
            @click="changeFacetDimension(option.value)"
          >
            <span>{{ option.label }}</span>
            <strong>{{ data?.facets[option.value].length ?? 0 }}</strong>
          </button>
        </div>
        <NText depth="3" class="connection-drawer-description">选择一项后会筛选下方连接流水</NText>
        <div v-if="facetItems.length" class="connection-facet-drawer-list">
          <button
            v-for="(item, index) in facetItems"
            :key="item.id"
            type="button"
            class="connection-facet-row"
            :class="{ active: activeFacet?.id === item.id }"
            :aria-pressed="activeFacet?.id === item.id"
            @click="selectFacet(item)"
          >
            <span class="connection-facet-rank">{{ index + 1 }}</span>
            <span class="connection-facet-copy">
              <strong :class="{ mono: facetDimension === 'clients' }">{{ item.label }}</strong>
              <small v-if="item.note" class="mono">{{ item.note }}</small>
            </span>
            <span class="connection-facet-track" aria-hidden="true">
              <i :style="{ width: `${Math.max(3, item.count / facetMaximum * 100)}%` }"></i>
            </span>
            <strong class="connection-facet-count">{{ item.count }}</strong>
          </button>
        </div>
        <NEmpty v-else description="所选时段内没有可统计的连接" />
      </NDrawerContent>
    </NDrawer>

    <NDrawer
      v-model:show="endpointDrawerOpen"
      :placement="mobile ? 'bottom' : 'right'"
      :width="mobile ? undefined : 420"
      :height="mobile ? '72vh' : undefined"
    >
      <NDrawerContent title="近 30 秒采样到的远端端点" closable :native-scrollbar="false">
        <NText depth="3" class="connection-drawer-description">
          dae 持有的 TCP socket，按远端 IP:端口聚合，取采样窗口内每个端点的峰值。
          单次点采样几乎抓不到——直连不产生 userspace socket，代理短连接在两次采样之间生灭。
        </NText>
        <div v-if="data?.endpoints.length" class="connection-endpoint-drawer-list">
          <div v-for="endpoint in data?.endpoints ?? []" :key="endpoint.address" class="connection-endpoint-row">
            <div><span class="mono">{{ endpoint.address }}</span><strong>{{ endpoint.count }}</strong></div>
            <span class="connection-endpoint-track"><i :style="{ width: `${Math.max(2, endpoint.count / endpointMaximum * 100)}%` }"></i></span>
          </div>
        </div>
        <NEmpty v-else description="近 30 秒的离散采样未捕获到 dae 的 TCP 出站" />
      </NDrawerContent>
    </NDrawer>
  </div>
</template>
