<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Search, ScrollText, TriangleAlert } from '@lucide/vue'
import { useMessage } from 'naive-ui'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { LogEntry } from '../types/api'
import { useConfirm } from '../composables/useConfirm'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiNewItemsBanner from '../components/ui/UiNewItemsBanner.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import { DAE_LOG_LEVEL_OPTIONS, loadDaeLogLevel, updateDaeLogLevel, type DaeLogLevel } from '../utils/loglevel'
import {
  countNewEntries, formatLogTime, LOG_PAGE_SIZE, MAX_LOG_LIMIT, mergeLogEntries, normalizeLogLevel,
  segmentLogMessage, stripLogLevelPrefix, toLogRows, type LogLevelFilter, type LogTone,
} from '../utils/logs'
const message = useMessage()
const confirm = useConfirm()
const entries = ref<LogEntry[]>([])
const pendingEntries = ref<LogEntry[] | null>(null)
const pendingCount = ref(0)
const loading = ref(true)
const loaded = ref(false)
const search = ref('')
const levelStorageKey = 'kdae-panel:log-level-filter'
const levelValues = new Set<LogLevelFilter>(['all', 'error', 'warning', 'info', 'debug'])
const storedLevel = window.sessionStorage.getItem(levelStorageKey)
const initialLevel = storedLevel === 'trace' ? 'debug' : storedLevel && levelValues.has(storedLevel as LogLevelFilter) ? storedLevel as LogLevelFilter : 'all'
const level = ref<LogLevelFilter>(initialLevel)
const limit = ref(LOG_PAGE_SIZE)
const errorMessage = ref('')
const outputLevel = ref<DaeLogLevel | null>(null)
const outputLevelDraft = ref<DaeLogLevel>('info')
const outputLevelLoading = ref(true)
const outputLevelSaving = ref(false)
const stream = ref<HTMLElement | null>(null)
let timer: number | undefined
let loadController: AbortController | undefined
let loadRequest = 0
const levelItems: UiTabItem[] = [
  { value: 'all', label: '全部' }, { value: 'error', label: '错误' }, { value: 'warning', label: '警告' },
  { value: 'info', label: '信息' }, { value: 'debug', label: '调试' },
]
const allRows = computed(() => toLogRows(entries.value))
const filteredRows = computed(() => {
  const query = search.value.trim().toLowerCase()
  return allRows.value.filter(({ entry }) => {
    if (level.value !== 'all' && normalizeLogLevel(entry.level) !== level.value) return false
    if (!query) return true
    return stripLogLevelPrefix(entry.message).toLowerCase().includes(query)
      || entry.unit?.toLowerCase().includes(query) || entry.pid?.toLowerCase().includes(query)
  })
})
const errorCount = computed(() => entries.value.filter((entry) => normalizeLogLevel(entry.level) === 'error').length)
const warningCount = computed(() => entries.value.filter((entry) => normalizeLogLevel(entry.level) === 'warning').length)
const latestTime = computed(() => entries.value[0] ? formatLogTime(entries.value[0].timestamp) : '')
const showPid = computed(() => new Set(entries.value.map((entry) => entry.pid).filter(Boolean)).size > 1)
const hasMoreOlder = computed(() => limit.value < MAX_LOG_LIMIT && entries.value.length >= limit.value)
function setLevel(value: string): void { level.value = value as LogLevelFilter }
watch(level, (value) => sessionStorage.setItem(levelStorageKey, value))
function toneDot(tone: LogTone): string {
  if (tone === 'error') return 'ui-dot--err'
  if (tone === 'warning') return 'ui-dot--warn'
  return 'ui-dot--off'
}
function sourceLabel(entry: LogEntry): string {
  return showPid.value && entry.pid ? `PID ${entry.pid}` : entry.unit || 'dae'
}
function atTop(): boolean {
  return !stream.value || stream.value.scrollTop <= 2
}
function applyPending(): void {
  if (!pendingEntries.value) return
  entries.value = pendingEntries.value
  pendingEntries.value = null
  pendingCount.value = 0
  stream.value?.scrollTo({ top: 0 })
}
function onScroll(): void {
  if (atTop()) applyPending()
}
function showPending(): void {
  applyPending()
  stream.value?.scrollTo({ top: 0 })
}
async function fetchLogs(options: { apply?: boolean; silent?: boolean } = {}): Promise<void> {
  const ticket = ++loadRequest
  loadController?.abort()
  const controller = new AbortController()
  loadController = controller
  loading.value = true
  try {
    const next = await getJSON<LogEntry[]>(`/api/v1/logs?limit=${limit.value}`,
      options.silent ? { signal: controller.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS } : { signal: controller.signal })
    if (ticket !== loadRequest) return
    loaded.value = true
    errorMessage.value = ''
    const merged = mergeLogEntries(entries.value, next)
    if (options.apply || atTop()) {
      if (merged.changed) entries.value = merged.entries
      pendingEntries.value = null
      pendingCount.value = 0
    } else if (merged.changed) {
      pendingEntries.value = merged.entries
      pendingCount.value = countNewEntries(entries.value, merged.entries)
    }
  } catch (error) {
    if (ticket !== loadRequest) return
    errorMessage.value = error instanceof Error ? error.message : '读取日志失败'
    if (!options.silent) message.error(errorMessage.value)
  } finally {
    if (ticket === loadRequest) { loadController = undefined; loading.value = false }
  }
}
async function loadMore(): Promise<void> {
  if (loading.value || limit.value >= MAX_LOG_LIMIT) return
  limit.value = Math.min(MAX_LOG_LIMIT, limit.value + LOG_PAGE_SIZE)
  await fetchLogs({ apply: true })
}
async function loadOutputLevel(): Promise<void> {
  outputLevelLoading.value = true
  try {
    outputLevel.value = await loadDaeLogLevel()
    if (outputLevel.value) outputLevelDraft.value = outputLevel.value
  } catch (error) {
    outputLevel.value = null
    message.error(error instanceof Error ? error.message : '读取 dae 输出级别失败')
  } finally { outputLevelLoading.value = false }
}
async function requestOutputLevel(value: string): Promise<void> {
  const next = value as DaeLogLevel
  if (!outputLevel.value || next === outputLevel.value) { outputLevelDraft.value = outputLevel.value ?? 'info'; return }
  outputLevelDraft.value = next
  const ok = await confirm.ask({
    title: `切换为 ${next}？`, body: '保存前会校验配置，成功后重载 dae。', confirmLabel: '保存并重载',
  })
  if (!ok) { outputLevelDraft.value = outputLevel.value; return }
  outputLevelSaving.value = true
  try {
    const result = await updateDaeLogLevel(next)
    outputLevel.value = next
    outputLevelDraft.value = next
    message.success(result.deferred
      ? '输出级别已保存，dae 下次启动时生效'
      : result.changed ? '输出级别已保存并重载 dae' : '输出级别没有变化')
    await fetchLogs({ silent: true })
  } catch (error) {
    outputLevelDraft.value = outputLevel.value ?? 'info'
    message.error(error instanceof Error ? error.message : '更新 dae 输出级别失败')
    await loadOutputLevel()
  } finally { outputLevelSaving.value = false }
}
function schedule(): void {
  window.clearInterval(timer)
  timer = window.setInterval(() => {
    if (document.visibilityState === 'visible') void fetchLogs({ silent: true })
  }, 5000)
}
function handleVisibilityChange(): void {
  if (document.visibilityState !== 'visible') return
  void fetchLogs({ silent: true })
}
onMounted(() => {
  void fetchLogs()
  void loadOutputLevel()
  schedule()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})
onBeforeUnmount(() => {
  window.clearInterval(timer)
  loadController?.abort()
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>
<template>
  <div class="observe-page logs-page">
    <UiPageHeader title="日志">
      <template #meta>
        <span v-if="loading && !loaded" class="sk ui-ph__sk" role="status" aria-label="读取日志" />
        <template v-else-if="latestTime">
          <span>最近一条 <b>{{ latestTime }}</b></span>
          <span v-if="errorCount"><i class="ui-dot ui-dot--err" aria-hidden="true" />{{ errorCount }} 条错误</span>
          <span v-if="warningCount"><i class="ui-dot ui-dot--warn" aria-hidden="true" />{{ warningCount }} 条警告</span>
        </template>
      </template>
      <template #actions>
        <UiSelect
          :model-value="outputLevelDraft" :options="DAE_LOG_LEVEL_OPTIONS" label="输出级别"
          :disabled="outputLevelLoading || outputLevelSaving || !outputLevel"
          @update:model-value="requestOutputLevel"
        />
      </template>
    </UiPageHeader>
    <UiCard flush class="logs-card">
      <div class="logs-toolbar">
        <label class="ui-input logs-search">
          <Search :size="16" aria-hidden="true" />
          <input v-model="search" type="search" placeholder="搜索消息或来源" aria-label="搜索日志" />
        </label>
        <UiTabs :model-value="level" :items="levelItems" label="日志级别" variant="segment" class="logs-levels" @update:model-value="setLevel" />
      </div>
      <p v-if="errorMessage" class="ui-notice ui-notice--err logs-notice" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>{{ errorMessage }}</span>
      </p>
      <UiSkeleton v-if="loading && !entries.length" :lines="8" label="正在读取日志" />
      <UiEmpty
        v-else-if="!entries.length" :icon="ScrollText" :title="errorMessage ? '暂时读不到日志' : '还没有日志'"
        :desc="errorMessage ? '已有的内容会保留，稍后自动重试。' : '服务产生日志后会显示在这里。'"
      />
      <UiEmpty v-else-if="!filteredRows.length" :icon="ScrollText" title="没有符合条件的日志" desc="试试换个搜索词或级别。" />
      <div v-else ref="stream" class="log-stream" tabindex="0" @scroll.passive="onScroll">
        <UiNewItemsBanner v-if="pendingCount" class="log-new-banner" :label="`${pendingCount} 条新日志`" :loading="loading" @show="showPending" />
        <div class="log-rows" role="list" aria-label="日志列表">
        <div v-for="row in filteredRows" :key="row.key" class="log-row" :class="`log-tone--${normalizeLogLevel(row.entry.level)}`" role="listitem">
          <i class="ui-dot log-row__dot" :class="toneDot(normalizeLogLevel(row.entry.level))" aria-hidden="true" />
          <time class="log-time">{{ formatLogTime(row.entry.timestamp) }}</time>
          <span class="log-source">{{ sourceLabel(row.entry) }}</span>
          <span class="log-message"><template v-for="(seg, index) in segmentLogMessage(stripLogLevelPrefix(row.entry.message))" :key="index"><span v-if="seg.key" class="log-key">{{ seg.text }}</span><template v-else>{{ seg.text }}</template></template></span>
        </div>
        </div>
        <div v-if="hasMoreOlder" class="log-more">
          <button class="ui-btn ui-btn--secondary ui-btn--sm ui-btn--inline" type="button" :disabled="loading" :aria-busy="loading || undefined" @click="loadMore">
            {{ loading ? '加载中' : '再往前看' }}
          </button>
        </div>
      </div>
    </UiCard>
  </div>
</template>
