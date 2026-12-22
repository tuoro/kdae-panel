<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Info, RefreshCw, Search, ScrollText, TriangleAlert } from '@lucide/vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import UiSelect, { type UiSelectOption } from '../components/ui/UiSelect.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiNewItemsBanner from '../components/ui/UiNewItemsBanner.vue'
import UiChip from '../components/ui/UiChip.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import ConnectionDetail from '../components/connections/ConnectionDetail.vue'
import ConnectionTable from '../components/connections/ConnectionTable.vue'
import { useConnections } from '../composables/useConnections'
import { useConfirm } from '../composables/useConfirm'
import { useNativeAPI } from '../composables/useNativeAPI'
import { emptyConnectionNotice } from '../utils/connectionNotice'
import { logLevelBelow } from '../utils/loglevel'
import {
  formatConnectionRate,
  hasConnectionFilters,
  type ConnectionSort,
  type ConnectionState,
} from '../utils/connections'

const connections = useConnections()
const {
  conditions, data, rows, limit, matched, loading, loadError, actionError, detailError, hasNew,
  selectedId, selectedRow, detailOpen, resetTick, disconnecting, detailDisconnecting,
  reload, loadMore, updateScroll, selectRow, closeDetail, filterByClient, filterByTarget,
  clearFilters, disconnectBatch, disconnectOne,
} = connections

const confirm = useConfirm()
const phone = ref(false)
let phoneQuery: MediaQueryList | undefined
function updatePhone(): void { phone.value = phoneQuery?.matches ?? false }
onMounted(() => {
  phoneQuery = window.matchMedia('(max-width: 640px)')
  updatePhone()
  phoneQuery.addEventListener('change', updatePhone)
  window.addEventListener('keydown', onGlobalKeydown)
})
onBeforeUnmount(() => {
  phoneQuery?.removeEventListener('change', updatePhone)
  window.removeEventListener('keydown', onGlobalKeydown)
  if (batchTimer !== undefined) globalThis.clearTimeout(batchTimer)
})

const tableRef = ref<InstanceType<typeof ConnectionTable> | null>(null)
watch(resetTick, () => tableRef.value?.scrollToTop())

const isApi = computed(() => data.value?.source === 'api')
const isClosed = computed(() => conditions.state === 'closed')
const filtersActive = computed(() => hasConnectionFilters(conditions))
const logsReadable = computed(() => {
  const current = data.value
  if (!current || current.source !== 'log') return true
  return current.logsOk && !logLevelBelow(current.logLevel, current.requiredLogLevel)
})

function clearActionError(): void { actionError.value = '' }
const nativeApi = useNativeAPI(data, reload, { onError: (message) => { actionError.value = message } })
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable, enable } = nativeApi
const stateItems: UiTabItem[] = [
  { value: 'active', label: '进行中' },
  { value: 'closed', label: '最近结束' },
]
const sortOptions: UiSelectOption[] = [
  { value: 'recent', label: '最新建立' },
  { value: 'speed', label: '速度最快' },
  { value: 'traffic', label: '流量最多' },
]
const groupOptions = computed<UiSelectOption[]>(() => {
  const groups = data.value?.groups ?? []
  const options: UiSelectOption[] = [{ value: '', label: '全部去向' }]
  for (const group of groups) options.push({ value: group, label: group })
  if (conditions.group && !groups.includes(conditions.group)) options.push({ value: conditions.group, label: conditions.group })
  return options
})
const searchPlaceholder = computed(() => phone.value ? '搜索' : '搜索目标、客户端或节点')

const facts = computed<UiFact[]>(() => {
  const current = data.value
  if (!current) return []
  const summary = current.summary
  if (current.source === 'api') {
    const items: UiFact[] = [{
      label: '进行中', value: `${(summary.activeConnections ?? 0).toLocaleString('en-US')} 条`, lead: '进行中',
    }]
    if (current.rate) {
      items.push({
        label: '现在',
        value: `↓ ${formatConnectionRate(current.rate.download)}　↑ ${formatConnectionRate(current.rate.upload)}`,
      })
    }
    items.push({
      label: '最近 15 分钟', value: `${summary.windowEvents.toLocaleString('en-US')} 条`, lead: '最近 15 分钟', hideMobile: true,
    })
    return items
  }
  return [
    { label: '最近 15 分钟', value: `${summary.windowEvents.toLocaleString('en-US')} 条`, lead: '最近 15 分钟' },
    { label: '客户端', value: `${summary.windowClients.toLocaleString('en-US')} 个`, lead: '客户端' },
  ]
})

const emptyKind = computed<'loading' | 'error' | 'stopped' | 'restart' | 'enable' | 'log-level' | 'log-error' | ''>(() => {
  const current = data.value
  if (!current) return loading.value ? 'loading' : 'error'
  if (!current.serviceRunning) return 'stopped'
  if (apiPrompt.value === 'restart') return 'restart'
  if (current.source === 'api') return ''
  const levelLow = logLevelBelow(current.logLevel, current.requiredLogLevel)
  if (levelLow) {
    if (apiPrompt.value === 'offer' || current.nativeApi.supported) return 'enable'
    return 'log-level'
  }
  if (!current.logsOk) {
    if (apiPrompt.value === 'offer' || current.nativeApi.supported) return 'enable'
    return 'log-error'
  }
  return ''
})
const showTable = computed(() => Boolean(data.value) && emptyKind.value === '')
const emptyView = computed(() => {
  const current = data.value
  switch (emptyKind.value) {
    case 'loading': return { title: '', desc: '', action: '' as const }
    case 'error': return { title: '读取连接失败', desc: loadError.value || '暂时无法读取连接，请稍后重试。', action: 'retry' as const }
    case 'stopped': return { title: 'dae 没有运行', desc: '', action: 'dashboard' as const }
    case 'restart': return { title: '连接还看不到', desc: '配置里已经开启 API，重启 dae 后生效。', action: 'restart' as const }
    case 'enable': return { title: '连接还看不到', desc: '开启 dae 的 API 后就能看到进行中的连接和流量。', action: 'enable' as const }
    case 'log-level': return {
      title: '连接还看不到',
      desc: `dae 的日志级别是 ${current?.logLevel ?? '未知'}，要 ${current?.requiredLogLevel ?? 'debug'} 才会记录连接。`,
      action: 'logs' as const,
    }
    case 'log-error': return { title: '连接还看不到', desc: loadError.value || '暂时读不到 dae 的日志。', action: 'retry' as const }
    default: return { title: '', desc: '', action: '' as const }
  }
})
const headerNotice = computed<{ tone: 'err' | 'off'; text: string; action: string; actionKind: 'native' | 'retry' | '' } | null>(() => {
  if (actionError.value) {
    const canRetryNative = (apiPrompt.value === 'offer' && showTable.value) || apiPrompt.value === 'restart'
    return { tone: 'err', text: actionError.value, action: canRetryNative ? apiActionLabel.value : '', actionKind: canRetryNative ? 'native' : '' }
  }
  if (data.value && loadError.value) {
    return { tone: 'err', text: `读取失败，当前显示上次数据：${loadError.value}`, action: '重试', actionKind: 'retry' }
  }
  if (showTable.value && !isApi.value && apiPrompt.value === 'offer' && logsReadable.value) {
    return { tone: 'off', text: '开启 dae 的 API，就能看到进行中的连接和流量', action: apiActionLabel.value, actionKind: 'native' }
  }
  return null
})

const normalEmptyNotice = computed(() => {
  const current = data.value
  if (!current) return null
  return emptyConnectionNotice(current)
})
const normalEmptyDescription = computed(() => {
  if (normalEmptyNotice.value) return normalEmptyNotice.value.text
  if (data.value?.source === 'log') return '最近 15 分钟没有连接记录。'
  return isClosed.value ? '最近 15 分钟没有结束的连接。' : '现在没有进行中的连接。'
})
const footNotes = computed(() => {
  const current = data.value
  if (!current) return []
  const notes: string[] = []
  if (current.truncated) notes.push('明细超过 2000 条，后面的连接没有显示。')
  if ((current.dropped ?? 0) > 0) notes.push(`有 ${current.dropped} 条连接日志未能解析。`)
  return notes
})

const clientChip = computed(() => conditions.client)
const targetChip = computed(() => conditions.target)
const batchLabel = computed(() => filtersActive.value ? `断开这 ${matched.value.toLocaleString('en-US')} 条` : '全部断开')
const batchDisabled = computed(() => isClosed.value || matched.value === 0 || disconnecting.value || batchDone.value)
const batchDone = ref(false)
let batchTimer: ReturnType<typeof setTimeout> | undefined
watch([() => conditions.state, () => conditions.q, () => conditions.group, () => conditions.client, () => conditions.target], () => {
  batchDone.value = false
  if (batchTimer !== undefined) {
    globalThis.clearTimeout(batchTimer)
    batchTimer = undefined
  }
})

async function retry(): Promise<void> {
  loading.value = true
  loadError.value = ''
  await reload()
}

function startNativeAction(): void {
  clearActionError()
  confirmEnable(() => { clearActionError(); return enable() })
}

async function askBatchDisconnect(): Promise<void> {
  if (batchDisabled.value) return
  clearActionError()
  const count = matched.value.toLocaleString('en-US')
  const confirmed = await confirm.ask({
    title: `断开 ${count} 条连接？`,
    body: '正在下载或通话的会中断，大多数应用会自动重新连接。',
    confirmLabel: '断开',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!confirmed) return
  const ok = await disconnectBatch()
  if (ok) {
    batchDone.value = true
    if (batchTimer !== undefined) globalThis.clearTimeout(batchTimer)
    batchTimer = globalThis.setTimeout(() => { batchDone.value = false; batchTimer = undefined }, 1600)
  }
}

function showLatest(): void {
  tableRef.value?.scrollToTop()
  connections.showLatest()
}

function setState(value: string): void { conditions.state = value as ConnectionState }
function setSort(value: string): void { conditions.sort = value as ConnectionSort }
function onSheetOpen(value: boolean): void { if (!value) closeDetail() }
function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !detailOpen.value) return
  if ((event.target as HTMLElement | null)?.closest('dialog[open]')) return
  closeDetail()
}
function onSelectRow(row: Parameters<typeof selectRow>[0]): void { selectRow(row) }
function onFilterClient(client: string): void { filterByClient(client) }
function onFilterTarget(target: string): void { filterByTarget(target) }
function onDisconnect(id: string): void { void disconnectOne(id) }
</script>

<template>
  <div class="cn" :class="`cn--${isApi ? (isClosed ? 'done' : 'live') : 'log'}`">
    <UiPageHeader title="连接">
      <template #meta>
        <UiFacts v-if="facts.length" :facts="facts" />
      </template>
      <template v-if="isApi" #actions>
        <button class="ui-btn ui-btn--danger" type="button" :disabled="batchDisabled" @click="askBatchDisconnect">
          <Check v-if="batchDone" :size="16" aria-hidden="true" />
          {{ batchDone ? '已断开' : batchLabel }}
        </button>
      </template>
    </UiPageHeader>

    <p v-if="headerNotice" class="ui-notice" :class="headerNotice.tone === 'off' ? 'ui-notice--off' : 'ui-notice--err'" role="alert">
      <Info v-if="headerNotice.tone === 'off'" :size="16" aria-hidden="true" /><TriangleAlert v-else :size="16" aria-hidden="true" />
      <span>{{ headerNotice.text }}</span>
      <button v-if="headerNotice.action" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="apiEnabling" @click="headerNotice.actionKind === 'native' ? startNativeAction() : retry()">{{ headerNotice.action }}</button>
    </p>

    <UiCard v-if="emptyKind" flush class="cn-card cn-card--empty">
      <UiSkeleton v-if="emptyKind === 'loading'" :lines="6" label="正在读取连接" />
      <UiEmpty
        v-else :icon="emptyKind === 'stopped' ? ScrollText : emptyKind === 'error' || emptyKind === 'log-error' ? TriangleAlert : ScrollText"
        :title="emptyView.title" :desc="emptyView.desc"
      >
        <button v-if="emptyView.action === 'retry'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="retry">重试</button>
        <RouterLink v-else-if="emptyView.action === 'dashboard'" class="ui-btn ui-btn--secondary ui-btn--sm" to="/">去概览启动</RouterLink>
        <button v-else-if="emptyView.action === 'restart' || emptyView.action === 'enable'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="apiEnabling" @click="startNativeAction">{{ apiActionLabel }}</button>
        <RouterLink v-else-if="emptyView.action === 'logs'" class="ui-btn ui-btn--secondary ui-btn--sm" to="/logs">去日志页调整</RouterLink>
      </UiEmpty>
    </UiCard>

    <template v-else>
      <UiCard flush class="cn-card">
        <div class="cn-bar">
          <label class="ui-input cn-search">
            <Search :size="16" aria-hidden="true" />
            <input v-model="conditions.q" type="search" :placeholder="searchPlaceholder" aria-label="搜索连接" />
          </label>
          <UiTabs v-if="isApi" :model-value="conditions.state" :items="stateItems" label="连接状态" variant="segment" class="cn-seg" @update:model-value="setState" />
          <UiSelect class="cn-to" :model-value="conditions.group" :options="groupOptions" label="去向" @update:model-value="conditions.group = $event" />
          <UiSelect v-if="isApi && !isClosed" class="cn-sort" :model-value="conditions.sort" :options="sortOptions" label="排序" @update:model-value="setSort" />
        </div>
        <Transition name="cn-chips">
          <div v-if="clientChip || targetChip" class="cn-chips">
            <TransitionGroup name="cn-chip" tag="div" class="cn-chips__list">
              <UiChip v-if="clientChip" :key="`client:${clientChip}`" :label="`客户端 ${clientChip}`" remove-label="去掉客户端筛选" @remove="conditions.client = ''" />
              <UiChip v-if="targetChip" :key="`target:${targetChip}`" :label="`目标 ${targetChip}`" remove-label="去掉目标筛选" @remove="conditions.target = ''" />
            </TransitionGroup>
            <span class="cn-chips__count">{{ matched.toLocaleString('en-US') }} 条</span>
          </div>
        </Transition>
        <UiNewItemsBanner v-if="hasNew" label="列表有更新" @show="showLatest" />
        <ConnectionTable
          v-if="showTable" ref="tableRef" :rows="rows" :source="data?.source ?? 'log'" :state="conditions.state" :selected-id="selectedId"
          :matched="matched" :limit="limit" @select="onSelectRow" @scroll="updateScroll" @load-more="loadMore"
        >
          <template #empty>
            <UiEmpty v-if="rows.length === 0 && filtersActive" :icon="Search" title="没有符合条件的连接">
              <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="clearFilters">清除筛选</button>
            </UiEmpty>
            <UiEmpty v-else-if="rows.length === 0" :icon="ScrollText" title="没有连接" :desc="normalEmptyDescription">
              <RouterLink v-if="normalEmptyNotice?.to" class="ui-btn ui-btn--secondary ui-btn--sm" :to="normalEmptyNotice.to">{{ normalEmptyNotice.action }}</RouterLink>
            </UiEmpty>
          </template>
        </ConnectionTable>
        <ConnectionDetail
          v-if="!phone && detailOpen && selectedRow" class="cn-pane" :entry="selectedRow" :api="isApi" :disconnecting="detailDisconnecting"
          :error="detailError" @close="closeDetail" @filter-client="onFilterClient" @filter-target="onFilterTarget" @disconnect="onDisconnect"
        />
      </UiCard>

      <p v-if="showTable" class="cn-foot">
        <span>直连的流量由 dae 在内核里转发，不会出现在这里。</span>
        <span v-for="note in footNotes" :key="note">{{ note }}</span>
      </p>
    </template>

    <UiSheet v-if="phone" :open="detailOpen" flush @update:open="onSheetOpen">
      <ConnectionDetail
        v-if="selectedRow" :entry="selectedRow" :api="isApi" :disconnecting="detailDisconnecting" :error="detailError"
        @close="closeDetail" @filter-client="onFilterClient" @filter-target="onFilterTarget" @disconnect="onDisconnect"
      />
    </UiSheet>
  </div>
</template>
