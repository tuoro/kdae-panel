<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { Info, Search, ScrollText, TriangleAlert } from '@lucide/vue'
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
import { connectionRate, hasConnectionFilters, type ConnectionConditions, type ConnectionSort, type ConnectionState } from '../utils/connections'

const { conditions, data, rows, selected, error, atTop, now, hasNew, load, loadMore, disconnect, select, closeDetail, showLatest } = useConnections()
const phone = useMobileViewport(640)
const confirm = useConfirm()
const actionError = ref('')
const { prompt: apiPrompt, actionLabel: apiActionLabel, enabling: apiEnabling, confirmEnable, enable } = useNativeAPI(
  data, () => load(true), { onError: (message) => { actionError.value = message } },
)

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
  // 选中的去向最近没有连接了也留着，不能变成空白。
  const groups = new Set([...(data.value?.groups ?? []), conditions.group].filter(Boolean))
  return [{ value: '', label: '全部去向' }, ...[...groups].map((group) => ({ value: group, label: group }))]
})
const mode = computed(() => data.value?.source === 'log' ? 'log' : conditions.state === 'active' ? 'live' : 'done')
const isApi = computed(() => data.value?.source === 'api')
const filtersActive = computed(() => hasConnectionFilters(conditions))
const logLevelLow = computed(() => logLevelBelow(data.value?.logLevel, data.value?.requiredLogLevel))
/** 看得到连接记录：不论现在有没有，工具栏和表格都有意义。 */
const recordsVisible = computed(() => {
  const current = data.value
  return Boolean(current?.serviceRunning && (current.source === 'api' || (current.logsOk && !logLevelLow.value)))
})
const matched = computed(() => data.value?.matched ?? 0)
const count = (value: number, unit = '条') => `${value.toLocaleString('en-US')} ${unit}`

const facts = computed<UiFact[]>(() => {
  const current = data.value
  if (!current) return []
  const { summary, rate } = current
  const recent: UiFact = { label: '最近 15 分钟', value: count(summary.windowEvents), lead: '最近 15 分钟', hideMobile: isApi.value }
  if (!isApi.value) return [recent, { label: '客户端', value: count(summary.windowClients, '个'), lead: '客户端' }]
  return [
    { label: '进行中', value: count(summary.activeConnections ?? 0), lead: '进行中' },
    ...(rate ? [{ label: '现在', value: `↓ ${connectionRate(rate.download)}　↑ ${connectionRate(rate.upload)}` }] : []),
    recent,
  ]
})

/** 提示和空状态共用的一个动作：去别的页面，或就地执行。 */
interface Action { label?: string; to?: string; run?: () => unknown; busy?: boolean }

const retry: Action = { label: '重试', run: () => { error.value = ''; return load() } }
const apiAction = computed<Action>(() => ({
  label: apiActionLabel.value,
  busy: apiEnabling.value,
  run: () => confirmEnable(() => { actionError.value = ''; return enable() }),
}))
const apiRestartText = '配置里已经开启 API，重启 dae 后生效。'

const empty = computed<{ title: string; desc?: string } & Action | null>(() => {
  const current = data.value
  if (!current) return error.value ? { title: '读取连接失败', desc: error.value, ...retry } : null
  if (!current.serviceRunning) return { title: 'dae 没有运行', label: '去概览启动', to: '/' }
  if (!recordsVisible.value) {
    const title = '连接还看不到'
    if (apiPrompt.value === 'restart') return { title, desc: apiRestartText, ...apiAction.value }
    if (apiPrompt.value === 'offer') return { title, desc: '开启 dae 的 API 后就能看到进行中的连接和流量。', ...apiAction.value }
    if (!logLevelLow.value) return { title, desc: '暂时读不到 dae 的日志。', ...retry }
    return { title, desc: `dae 的日志级别是 ${current.logLevel ?? '未知'}，要 ${current.requiredLogLevel} 才会记录连接。`, label: '去日志页调整', to: '/logs' }
  }
  if (rows.value.length) return null
  if (filtersActive.value) return { title: '没有符合条件的连接', label: '清除筛选', run: () => filterBy({ q: '', group: '', client: '', target: '' }) }
  const notice = emptyConnectionNotice(current)
  const plain = { live: '现在没有进行中的连接。', done: '最近 15 分钟没有结束的连接。', log: '最近 15 分钟没有连接记录。' }[mode.value]
  return { title: '没有连接', desc: notice?.text ?? plain, label: notice?.action, to: notice?.to }
})

const notice = computed<{ text: string; failed?: boolean } & Action | null>(() => {
  const current = data.value
  if (actionError.value) return { text: actionError.value, failed: true }
  if (!current) return null
  if (error.value) return { text: `读取失败，当前显示上次数据：${error.value}`, failed: true, ...retry }
  if (!recordsVisible.value) return null
  if (!current.logsOk) return { text: '暂时连不上 dae 的 API，显示的是之前的记录。' }
  if (apiPrompt.value === 'restart') return { text: apiRestartText, ...apiAction.value }
  if (apiPrompt.value === 'offer') return { text: '开启 dae 的 API，就能看到进行中的连接和流量', ...apiAction.value }
  return null
})

const batchLabel = computed(() => filtersActive.value ? `断开这 ${count(matched.value)}` : '全部断开')
const batchBusy = ref(false)
/** 刚断开时按钮短暂显示「已断开」；存着原来的文字，用它撑住宽度。 */
const batchDone = ref('')
let batchTimer: ReturnType<typeof setTimeout> | undefined
watch(conditions, () => { batchDone.value = '' })

async function disconnectAll(): Promise<void> {
  const confirmed = await confirm.ask({
    title: `断开 ${count(matched.value)}连接？`,
    body: '正在下载或通话的会中断，大多数应用会自动重新连接。',
    confirmLabel: '断开',
    destructive: true,
  })
  if (!confirmed) return
  const label = batchLabel.value
  actionError.value = ''
  batchBusy.value = true
  try {
    await disconnect()
    batchDone.value = label
    globalThis.clearTimeout(batchTimer)
    batchTimer = globalThis.setTimeout(() => { batchDone.value = '' }, 1600)
  } catch (reason) {
    actionError.value = reason instanceof Error ? reason.message : '断开连接失败'
  } finally {
    batchBusy.value = false
  }
}

/** 手机上详情盖住了列表，筛选后要收起来；电脑上留着，可以接着点另一个。 */
function filterBy(patch: Partial<ConnectionConditions>): void {
  Object.assign(conditions, patch)
  if (phone.value) closeDetail()
}

const detail = computed(() => selected.value && {
  key: selected.value.id, entry: selected.value, api: isApi.value, now: now.value, disconnect, onClose: closeDetail, onFilter: filterBy,
})

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]')) closeDetail()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  globalThis.clearTimeout(batchTimer)
})
</script>

<template>
  <div class="cn" :class="`cn--${mode}`">
    <UiPageHeader title="连接">
      <template #meta>
        <UiFacts v-if="facts.length" :facts="facts" />
      </template>
      <template v-if="isApi" #actions>
        <button
          class="ui-btn ui-btn--danger" type="button" :disabled="mode === 'done' || !matched || batchBusy || Boolean(batchDone)"
          @click="disconnectAll"
        >
          <span class="cn-swap" :class="{ 'is-done': batchDone }">
            <span>{{ batchDone || batchLabel }}</span>
            <span>已断开</span>
          </span>
        </button>
      </template>
    </UiPageHeader>

    <p v-if="notice" class="ui-notice" :class="notice.failed ? 'ui-notice--err' : 'ui-notice--off'" :role="notice.failed ? 'alert' : 'status'">
      <component :is="notice.failed ? TriangleAlert : Info" :size="16" aria-hidden="true" />
      <span>{{ notice.text }}</span>
      <button v-if="notice.label" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="notice.busy" @click="notice.run?.()">{{ notice.label }}</button>
    </p>

    <UiCard flush class="cn-card" :class="{ 'cn-card--empty': !recordsVisible }">
      <template v-if="recordsVisible">
        <div class="cn-bar">
          <label class="ui-input cn-search">
            <Search :size="16" aria-hidden="true" />
            <input v-model="conditions.q" type="search" :placeholder="phone ? '搜索' : '搜索目标、客户端或节点'" aria-label="搜索连接" />
          </label>
          <UiTabs
            v-if="isApi" :model-value="conditions.state" :items="stateItems" label="连接状态" variant="segment" class="cn-seg"
            @update:model-value="conditions.state = $event as ConnectionState"
          />
          <UiSelect v-model="conditions.group" class="cn-to" :options="groupOptions" label="去向" />
          <UiSelect
            v-if="mode === 'live'" class="cn-sort" :model-value="conditions.sort" :options="sortOptions" label="排序"
            @update:model-value="conditions.sort = $event as ConnectionSort"
          />
        </div>
        <Transition name="cn-chip">
          <div v-if="conditions.client || conditions.target" class="cn-chips">
            <TransitionGroup name="cn-chip" tag="div" class="cn-chips__list">
              <UiChip v-if="conditions.client" key="client" :label="`客户端 ${conditions.client}`" remove-label="去掉客户端筛选" @remove="conditions.client = ''" />
              <UiChip v-if="conditions.target" key="target" :label="`目标 ${conditions.target}`" remove-label="去掉目标筛选" @remove="conditions.target = ''" />
            </TransitionGroup>
            <span class="cn-chips__count">{{ count(matched) }}</span>
          </div>
        </Transition>
      </template>

      <UiSkeleton v-if="!data && !error" :lines="6" label="正在读取连接" />
      <UiEmpty v-else-if="empty" :icon="data ? ScrollText : TriangleAlert" :title="empty.title" :desc="empty.desc">
        <RouterLink v-if="empty.to" class="ui-btn ui-btn--secondary ui-btn--sm" :to="empty.to">{{ empty.label }}</RouterLink>
        <button v-else-if="empty.label" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="empty.busy" @click="empty.run?.()">{{ empty.label }}</button>
      </UiEmpty>
      <ConnectionTable
        v-else v-model:at-top="atTop" :rows="rows" :mode="mode" :selected-id="selected?.id" :now="now" :has-new="hasNew"
        @select="select" @load-more="loadMore" @show-latest="showLatest"
      />
      <ConnectionDetail v-if="detail && !phone" v-bind="detail" class="cn-pane" />
    </UiCard>

    <p v-if="recordsVisible" class="cn-foot">
      直连的流量由 dae 在内核里转发，不会出现在这里。
      <template v-if="data?.truncated">连接太多，只列出一部分。</template>
      <template v-if="data?.dropped">有 {{ data.dropped }} 条连接日志未能解析。</template>
    </p>

    <UiSheet :open="phone && Boolean(detail)" label="连接详情" @close="closeDetail">
      <ConnectionDetail v-if="detail" v-bind="detail" />
    </UiSheet>
  </div>
</template>
