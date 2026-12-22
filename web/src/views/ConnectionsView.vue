<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Info, Search, ScrollText, TriangleAlert } from '@lucide/vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import UiSelect, { type UiSelectOption } from '../components/ui/UiSelect.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiChip from '../components/ui/UiChip.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import ConnectionDetail from '../components/connections/ConnectionDetail.vue'
import ConnectionTable from '../components/connections/ConnectionTable.vue'
import { useConnections } from '../composables/useConnections'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useNativeAPI } from '../composables/useNativeAPI'
import { emptyConnectionNotice } from '../utils/connectionNotice'
import { logLevelBelow } from '../utils/loglevel'
import { connectionRate, hasConnectionFilters, type ConnectionSort, type ConnectionState } from '../utils/connections'

const connections = useConnections()
const { conditions, data, rows, selected, error, atTop, now, hasNew, load, loadMore, disconnect, select, closeDetail, showLatest } = connections
const phone = useMobileViewport(640)
const confirm = useConfirm()
const actionError = ref('')
const batchBusy = ref(false)
const batchDone = ref(false)
const batchDoneLabel = ref('')
let batchTimer: ReturnType<typeof setTimeout> | undefined

function clearActionError(): void { actionError.value = '' }
const nativeApi = useNativeAPI(data, () => load(true), { onError: (message) => { actionError.value = message } })
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable, enable } = nativeApi

const stateItems: UiTabItem[] = [
  { value: 'active', label: '进行中' },
  { value: 'closed', label: '最近结束' },
]
const sortOptions: UiSelectOption[] = [
  { value: '', label: '最新建立' },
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
const isApi = computed(() => data.value?.source === 'api')
const isClosed = computed(() => conditions.state === 'closed')
const filtersActive = computed(() => hasConnectionFilters(conditions))
const logLevelLow = computed(() => Boolean(data.value && logLevelBelow(data.value.logLevel, data.value.requiredLogLevel)))
const logsReadable = computed(() => {
  const current = data.value
  return Boolean(current && current.source === 'log' && current.logsOk && !logLevelLow.value)
})
const recordsVisible = computed(() => {
  const current = data.value
  if (!current || !current.serviceRunning) return false
  return current.source === 'api' || logsReadable.value
})
const initialLoading = computed(() => !data.value && !error.value)
const matched = computed(() => data.value?.matched ?? 0)
const emptyIcon = computed(() => data.value ? ScrollText : TriangleAlert)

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
        value: `↓ ${connectionRate(current.rate.download)}　↑ ${connectionRate(current.rate.upload)}`,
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

interface EmptyView {
  title: string
  desc?: string
  label?: string
  to?: string
  run?: () => unknown
  loading?: boolean
}

function startNativeAction(): void {
  clearActionError()
  confirmEnable(() => { clearActionError(); return enable() })
}

async function retry(): Promise<void> {
  error.value = ''
  await load()
}

function clearFilters(): void {
  conditions.q = ''
  conditions.group = ''
  conditions.client = ''
  conditions.target = ''
}

const emptyView = computed<EmptyView | null>(() => {
  const current = data.value
  if (!current) {
    if (!error.value) return null
    return { title: '读取连接失败', desc: error.value || '暂时无法读取连接，请稍后重试。', label: '重试', run: retry }
  }
  if (!current.serviceRunning) return { title: 'dae 没有运行', label: '去概览启动', to: '/' }
  if (!recordsVisible.value) {
    if (apiPrompt.value === 'restart') {
      return { title: '连接还看不到', desc: '配置里已经开启 API，重启 dae 后生效。', label: apiActionLabel.value, run: startNativeAction, loading: apiEnabling.value }
    }
    if (apiPrompt.value === 'offer') {
      return { title: '连接还看不到', desc: '开启 dae 的 API 后就能看到进行中的连接和流量。', label: apiActionLabel.value, run: startNativeAction, loading: apiEnabling.value }
    }
    if (logLevelLow.value) {
      return {
        title: '连接还看不到',
        desc: `dae 的日志级别是 ${current.logLevel ?? '未知'}，要 ${current.requiredLogLevel ?? 'debug'} 才会记录连接。`,
        label: '去日志页调整', to: '/logs',
      }
    }
    return { title: '连接还看不到', desc: error.value || '暂时读不到 dae 的日志。', label: '重试', run: retry }
  }
  if (rows.value.length) return null
  if (filtersActive.value) return { title: '没有符合条件的连接', label: '清除筛选', run: clearFilters }
  const notice = emptyConnectionNotice(current)
  return {
    title: '没有连接',
    desc: notice?.text ?? (current.source === 'log' ? '最近 15 分钟没有连接记录。' : isClosed.value ? '最近 15 分钟没有结束的连接。' : '现在没有进行中的连接。'),
    label: notice?.action,
    to: notice?.to,
  }
})

interface NoticeView {
  tone: 'err' | 'off'
  text: string
  label?: string
  to?: string
  run?: () => unknown
  loading?: boolean
}

const headerNotice = computed<NoticeView | null>(() => {
  if (actionError.value) {
    const canRetryNative = recordsVisible.value && (apiPrompt.value === 'offer' || apiPrompt.value === 'restart')
    return {
      tone: 'err', text: actionError.value,
      ...(canRetryNative ? { label: apiActionLabel.value, run: startNativeAction, loading: apiEnabling.value } : {}),
    }
  }
  if (recordsVisible.value && error.value) {
    return { tone: 'err', text: `读取失败，当前显示上次数据：${error.value}`, label: '重试', run: retry }
  }
  const current = data.value
  if (current?.source === 'api' && !current.logsOk) {
    return { tone: 'off', text: '暂时连不上 dae 的 API，显示的是之前的记录。' }
  }
  if (recordsVisible.value) {
    if (apiPrompt.value === 'restart') {
      return { tone: 'off', text: '配置里已经开启 API，重启 dae 后生效。', label: apiActionLabel.value, run: startNativeAction, loading: apiEnabling.value }
    }
    if (apiPrompt.value === 'offer' && !isApi.value) {
      return { tone: 'off', text: '开启 dae 的 API，就能看到进行中的连接和流量', label: apiActionLabel.value, run: startNativeAction, loading: apiEnabling.value }
    }
  }
  return null
})

const footNotes = computed(() => {
  const current = data.value
  if (!current) return []
  const notes: string[] = []
  if (current.truncated) notes.push('连接太多，只列出一部分。')
  if ((current.dropped ?? 0) > 0) notes.push(`有 ${current.dropped} 条连接日志未能解析。`)
  return notes
})

const batchLabel = computed(() => filtersActive.value ? `断开这 ${matched.value.toLocaleString('en-US')} 条` : '全部断开')
const batchDisabled = computed(() => isClosed.value || matched.value === 0 || batchBusy.value || batchDone.value)

watch([() => conditions.state, () => conditions.q, () => conditions.group, () => conditions.client, () => conditions.target], () => {
  batchDone.value = false
  if (batchTimer !== undefined) {
    globalThis.clearTimeout(batchTimer)
    batchTimer = undefined
  }
})

async function askBatchDisconnect(): Promise<void> {
  if (batchDisabled.value) return
  clearActionError()
  const confirmed = await confirm.ask({
    title: `断开 ${matched.value.toLocaleString('en-US')} 条连接？`,
    body: '正在下载或通话的会中断，大多数应用会自动重新连接。',
    confirmLabel: '断开',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!confirmed) return
  batchDoneLabel.value = batchLabel.value
  batchBusy.value = true
  try {
    await disconnect()
    batchDone.value = true
    if (batchTimer !== undefined) globalThis.clearTimeout(batchTimer)
    batchTimer = globalThis.setTimeout(() => { batchDone.value = false; batchTimer = undefined }, 1600)
  } catch (reason) {
    actionError.value = reason instanceof Error ? reason.message : '断开连接失败'
  } finally {
    batchBusy.value = false
  }
}

function filterByClient(client: string): void {
  conditions.client = client
  if (phone.value) closeDetail()
}

function filterByTarget(target: string): void {
  conditions.target = target
  if (phone.value) closeDetail()
}

const sheetOpen = computed({
  get: () => phone.value && Boolean(selected.value),
  set: (open: boolean) => { if (!open) closeDetail() },
})
const detailProps = computed(() => {
  const entry = selected.value
  if (!entry) return null
  return { entry, api: isApi.value, now: now.value, disconnect }
})

function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !selected.value) return
  if ((event.target as HTMLElement | null)?.closest('dialog[open]')) return
  closeDetail()
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
  if (batchTimer !== undefined) globalThis.clearTimeout(batchTimer)
})
</script>

<template>
  <div class="cn" :class="`cn--${isApi ? (isClosed ? 'done' : 'live') : 'log'}`">
    <UiPageHeader title="连接">
      <template #meta>
        <UiFacts v-if="facts.length" :facts="facts" />
      </template>
      <template v-if="isApi" #actions>
        <button
          class="ui-btn ui-btn--danger" type="button" :disabled="batchDisabled" :aria-label="batchDone ? '已断开' : batchLabel"
          @click="askBatchDisconnect"
        >
          <span class="cn-batch__swap">
            <span :class="{ 'cn-batch__hidden': batchDone }" :aria-hidden="batchDone || undefined">{{ batchDone ? batchDoneLabel : batchLabel }}</span>
            <span :class="{ 'cn-batch__hidden': !batchDone }" :aria-hidden="!batchDone || undefined">
              <Check :size="16" aria-hidden="true" />已断开
            </span>
          </span>
        </button>
      </template>
    </UiPageHeader>

    <p v-if="headerNotice" class="ui-notice" :class="headerNotice.tone === 'off' ? 'ui-notice--off' : 'ui-notice--err'" role="alert">
      <Info v-if="headerNotice.tone === 'off'" :size="16" aria-hidden="true" /><TriangleAlert v-else :size="16" aria-hidden="true" />
      <span>{{ headerNotice.text }}</span>
      <RouterLink v-if="headerNotice.to" class="ui-btn ui-btn--secondary ui-btn--sm" :to="headerNotice.to">{{ headerNotice.label }}</RouterLink>
      <button
        v-else-if="headerNotice.label" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="headerNotice.loading"
        @click="headerNotice.run?.()"
      >{{ headerNotice.label }}</button>
    </p>

    <UiCard v-if="initialLoading" flush class="cn-card cn-card--empty">
      <UiSkeleton :lines="6" label="正在读取连接" />
    </UiCard>
    <UiCard v-else flush class="cn-card" :class="{ 'cn-card--empty': !recordsVisible }">
      <template v-if="recordsVisible">
        <div class="cn-bar">
          <label class="ui-input cn-search">
            <Search :size="16" aria-hidden="true" />
            <input v-model="conditions.q" type="search" :placeholder="searchPlaceholder" aria-label="搜索连接" />
          </label>
          <UiTabs
            v-if="isApi" :model-value="conditions.state" :items="stateItems" label="连接状态" variant="segment" class="cn-seg"
            @update:model-value="conditions.state = $event as ConnectionState"
          />
          <UiSelect class="cn-to" :model-value="conditions.group" :options="groupOptions" label="去向" @update:model-value="conditions.group = $event" />
          <UiSelect
            v-if="isApi && !isClosed" class="cn-sort" :model-value="conditions.sort" :options="sortOptions" label="排序"
            @update:model-value="conditions.sort = $event as ConnectionSort"
          />
        </div>
        <Transition name="cn-chips">
          <div v-if="conditions.client || conditions.target" class="cn-chips">
            <TransitionGroup name="cn-chip" tag="div" class="cn-chips__list">
              <UiChip v-if="conditions.client" :key="`client:${conditions.client}`" :label="`客户端 ${conditions.client}`" remove-label="去掉客户端筛选" @remove="conditions.client = ''" />
              <UiChip v-if="conditions.target" :key="`target:${conditions.target}`" :label="`目标 ${conditions.target}`" remove-label="去掉目标筛选" @remove="conditions.target = ''" />
            </TransitionGroup>
            <span class="cn-chips__count">{{ matched.toLocaleString('en-US') }} 条</span>
          </div>
        </Transition>
      </template>

      <ConnectionTable
        v-if="recordsVisible && rows.length" v-model:at-top="atTop" :rows="rows" :source="data?.source ?? 'log'"
        :state="conditions.state" :selected-id="selected?.id" :now="now" :has-new="hasNew"
        @select="select" @load-more="loadMore" @show-latest="showLatest"
      />
      <UiEmpty v-else-if="emptyView" :icon="emptyIcon" :title="emptyView.title" :desc="emptyView.desc">
        <RouterLink v-if="emptyView.to" class="ui-btn ui-btn--secondary ui-btn--sm" :to="emptyView.to">{{ emptyView.label }}</RouterLink>
        <button
          v-else-if="emptyView.label" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="emptyView.loading"
          @click="emptyView.run?.()"
        >{{ emptyView.label }}</button>
      </UiEmpty>
    </UiCard>

    <p v-if="recordsVisible" class="cn-foot">
      <span>直连的流量由 dae 在内核里转发，不会出现在这里。</span>
      <span v-for="note in footNotes" :key="note">{{ note }}</span>
    </p>

    <ConnectionDetail
      v-if="!phone && detailProps" :key="detailProps.entry.id" class="cn-pane" v-bind="detailProps"
      @close="closeDetail" @filter-client="filterByClient" @filter-target="filterByTarget"
    />
    <UiSheet v-if="phone" v-model:open="sheetOpen" label="连接详情">
      <ConnectionDetail
        v-if="detailProps" :key="detailProps.entry.id" v-bind="detailProps"
        @close="closeDetail" @filter-client="filterByClient" @filter-target="filterByTarget"
      />
    </UiSheet>
  </div>
</template>
