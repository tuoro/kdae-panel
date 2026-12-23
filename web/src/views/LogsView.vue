<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Search, ScrollText, TriangleAlert } from '@lucide/vue'
import { useConfirm } from '../composables/useConfirm'
import { useLogStream } from '../composables/useLogStream'
import type { DaeLogLevel } from '../utils/loglevel'
import { DAE_LOG_LEVEL_OPTIONS, loadDaeLogLevel, updateDaeLogLevel } from '../utils/loglevel'
import type { LogLevelFilter, LogRow, LogTone } from '../utils/logs'
import type { Notice } from '../utils/notice'
import PageNotice from '../components/PageNotice.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiNewItemsBanner from '../components/ui/UiNewItemsBanner.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'

const confirm = useConfirm()
const stream = ref<HTMLElement | null>(null)
const search = ref('')
const levelStorageKey = 'kdae-panel:log-level-filter'
const levelValues = new Set<LogLevelFilter>(['all', 'error', 'warning', 'info', 'debug'])
const storedLevel = window.sessionStorage.getItem(levelStorageKey)
const initialLevel = storedLevel === 'trace' ? 'debug' : storedLevel && levelValues.has(storedLevel as LogLevelFilter) ? storedLevel as LogLevelFilter : 'all'
const level = ref<LogLevelFilter>(initialLevel)
const outputLevel = ref<DaeLogLevel | null>(null)
const outputLevelLoaded = ref(false)
const outputLevelSaving = ref(false)
const outputNotice = ref<Notice>()
const {
  rows, waiting, loaded, error: errorMessage, start, stop, poll, applyWaiting,
} = useLogStream(() => !stream.value || stream.value.scrollTop <= 2)

const levelItems: UiTabItem[] = [
  { value: 'all', label: '全部' }, { value: 'error', label: '错误' }, { value: 'warning', label: '警告' },
  { value: 'info', label: '信息' }, { value: 'debug', label: '调试' },
]
const outputOptions = computed(() => {
  if (!outputLevelLoaded.value) return [{ label: '—', value: '', disabled: true }]
  if (outputLevel.value === null) return [{ label: '无法识别', value: '', disabled: true }, ...DAE_LOG_LEVEL_OPTIONS]
  return DAE_LOG_LEVEL_OPTIONS
})

function matches(row: LogRow): boolean {
  if (level.value !== 'all' && row.tone !== level.value) return false
  const query = search.value.trim().toLowerCase()
  return !query || row.search.includes(query)
}
const filteredRows = computed(() => rows.value.filter(matches))
const filteredWaitingCount = computed(() => waiting.value.filter(matches).length)
const errorCount = computed(() => rows.value.filter((row) => row.tone === 'error').length)
const warningCount = computed(() => rows.value.filter((row) => row.tone === 'warning').length)
const facts = computed<UiFact[]>(() => {
  const counts: string[] = []
  if (errorCount.value) counts.push(`${errorCount.value} 条错误`)
  if (warningCount.value) counts.push(`${warningCount.value} 条警告`)
  return [
    { label: '最近一条', value: rows.value[0]?.time ?? '—', lead: '最近一条' },
    { label: '级别', value: counts.length ? counts.join(' · ') : '无' },
  ]
})
const showPid = computed(() => new Set(rows.value.map((row) => row.pid).filter(Boolean)).size > 1)

function setLevel(value: string): void { level.value = value as LogLevelFilter }
watch(level, (value) => sessionStorage.setItem(levelStorageKey, value))
function dotClass(tone: LogTone): string {
  if (tone === 'error') return 'ui-dot--err'
  if (tone === 'warning') return 'ui-dot--warn'
  return 'ui-dot--off'
}
function sourceLabel(row: LogRow): string {
  if (!row.pid) return row.unit || 'dae'
  return row.pid === '1' ? 'systemd' : `PID ${row.pid}`
}
function onScroll(): void {
  if (!stream.value || stream.value.scrollTop <= 2) applyWaiting()
}
function showWaiting(): void {
  applyWaiting()
  stream.value?.scrollTo({ top: 0 })
}

async function loadOutputLevel(): Promise<void> {
  try {
    outputLevel.value = await loadDaeLogLevel()
    outputLevelLoaded.value = true
  } catch (error) {
    outputLevel.value = null
    outputLevelLoaded.value = false
    outputNotice.value = { tone: 'err', lines: [`读取输出级别失败：${(error as Error).message}`] }
  }
}
async function requestOutputLevel(value: string): Promise<void> {
  if (!outputLevelLoaded.value) return
  const next = value as DaeLogLevel
  if (!next || next === outputLevel.value) return
  const ok = await confirm.ask({
    title: `输出级别改为 ${next}？`, body: '保存前会校验配置，成功后重载 dae。', confirmLabel: '保存并重载',
  })
  if (!ok) return
  outputLevelSaving.value = true
  outputNotice.value = undefined
  try {
    const result = await updateDaeLogLevel(next)
    outputLevel.value = next
    if (result.changed) outputNotice.value = { tone: 'off', lines: [result.deferred ? `输出级别已改为 ${next}，dae 下次启动时生效。` : `输出级别已改为 ${next}，dae 已重载。`] }
    await poll()
  } catch (error) {
    outputNotice.value = { tone: 'err', lines: [`输出级别没有改成：${(error as Error).message}`] }
    await loadOutputLevel()
  } finally {
    outputLevelSaving.value = false
  }
}

onMounted(() => {
  void loadOutputLevel()
  start()
})
</script>

<template>
  <div class="observe-page logs-page">
    <UiPageHeader title="日志">
      <template #meta>
        <span v-if="!loaded" class="sk ui-ph__sk" role="status" aria-label="读取日志" />
        <UiFacts v-else :facts="facts" />
      </template>
      <template #actions>
        <div class="logs-output">
          <span class="logs-output__label">输出级别</span>
          <UiSelect
            :model-value="outputLevel ?? ''" :options="outputOptions" label="输出级别"
            :disabled="!outputLevelLoaded || outputLevelSaving" @update:model-value="requestOutputLevel"
          />
        </div>
      </template>
    </UiPageHeader>

    <PageNotice v-if="outputNotice" :notice="outputNotice" />
    <UiCard flush class="log-console">
      <div class="log-toolbar">
        <label class="ui-input log-search">
          <Search :size="16" aria-hidden="true" />
          <input v-model="search" type="search" placeholder="搜索消息或来源" aria-label="搜索日志" />
        </label>
        <UiTabs :model-value="level" :items="levelItems" label="日志级别" variant="segment" class="log-levels" @update:model-value="setLevel" />
      </div>
      <p v-if="errorMessage" class="ui-notice ui-notice--err log-notice" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>{{ errorMessage }}</span>
      </p>
      <UiSkeleton v-if="!loaded" :lines="8" label="正在读取日志" />
      <UiEmpty
        v-else-if="!rows.length" :icon="ScrollText" :title="errorMessage ? '暂时读不到日志' : '还没有日志'"
        :desc="errorMessage ? '已有的内容会保留，稍后自动重试。' : '服务产生日志后会显示在这里。'"
      />
      <UiEmpty v-else-if="!filteredRows.length" :icon="ScrollText" title="没有符合条件的日志" desc="试试换个搜索词或级别。" />
      <div v-else ref="stream" class="log-stream" tabindex="0" @scroll.passive="onScroll">
        <UiNewItemsBanner v-if="filteredWaitingCount" class="log-banner" :label="`${filteredWaitingCount} 条新日志`" @show="showWaiting" />
        <div class="log-head" :class="{ 'has-source': showPid }">
          <span>时间</span><span v-if="showPid">来源</span><span>消息</span>
        </div>
        <div class="log-rows" role="list" aria-label="日志列表">
          <div
            v-for="row in filteredRows" :key="row.cursor" v-memo="[row, showPid]" class="log-row"
            :class="[`log-tone--${row.tone}`, { 'has-source': showPid }]" role="listitem"
          >
            <i class="ui-dot log-row__dot" :class="dotClass(row.tone)" aria-hidden="true" />
            <time class="log-time">{{ row.time }}</time>
            <span v-if="showPid" class="log-source">{{ sourceLabel(row) }}</span>
            <span class="log-message"><template v-for="(seg, index) in row.segments" :key="index"><span v-if="seg.key" class="log-key">{{ seg.text }}</span><template v-else>{{ seg.text }}</template></template></span>
          </div>
        </div>
      </div>
    </UiCard>
  </div>
</template>
