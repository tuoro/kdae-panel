<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  NAlert,
  NButton,
  NCard,
  NCheckbox,
  NEmpty,
  NIcon,
  NInput,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  NText,
  useDialog,
  useMessage,
} from 'naive-ui'
import { RefreshOutline, SearchOutline } from '@vicons/ionicons5'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { LogEntry } from '../types/api'
import { formatDateTime } from '../utils/format'
import {
  DAE_LOG_LEVEL_OPTIONS,
  loadDaeLogLevel,
  updateDaeLogLevel,
  type DaeLogLevel,
} from '../utils/loglevel'

const message = useMessage()
const dialog = useDialog()
const entries = ref<LogEntry[]>([])
const loading = ref(true)
const autoRefresh = ref(true)
const search = ref('')
const levelStorageKey = 'kdae-panel:log-level-filter'
const levelValues = new Set(['error', 'warning', 'info', 'debug', 'trace'])
const storedLevel = window.sessionStorage.getItem(levelStorageKey)
const level = ref<string | null>(storedLevel && levelValues.has(storedLevel) ? storedLevel : null)
const limit = ref(200)
const errorMessage = ref('')
const outputLevel = ref<DaeLogLevel | null>(null)
const outputLevelDraft = ref<DaeLogLevel>('info')
const outputLevelLoading = ref(true)
const outputLevelSaving = ref(false)
let timer: number | undefined
let loadController: AbortController | undefined
let loadRequest = 0

const levelOptions = [
  { label: '显示全部记录', value: '' },
  { label: '仅错误 · error', value: 'error' },
  { label: '仅警告 · warning', value: 'warning' },
  { label: '仅信息 · info', value: 'info' },
  { label: '仅调试 · debug', value: 'debug' },
  { label: '仅跟踪 · trace', value: 'trace' },
]

const limitOptions = [100, 200, 300, 500].map((value) => ({ label: `${value} 条`, value }))
const filteredEntries = computed(() => {
  const query = search.value.trim().toLowerCase()
  return entries.value
    .filter((entry) => {
      const levelMatches = !level.value || entry.level === level.value
      const searchMatches = !query || entry.message.toLowerCase().includes(query) || entry.unit?.toLowerCase().includes(query)
      return levelMatches && searchMatches
    })
    .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))
})

watch(level, (value) => {
  if (value) window.sessionStorage.setItem(levelStorageKey, value)
  else window.sessionStorage.removeItem(levelStorageKey)
})

function levelType(entry: LogEntry): 'error' | 'warning' | 'info' | 'default' {
  if (entry.priority >= 0 && entry.priority <= 3) return 'error'
  if (entry.priority === 4) return 'warning'
  if (entry.priority >= 5 && entry.priority <= 6) return 'info'
  return 'default'
}

async function load(silent = false) {
  if (silent && loadController) return
  if (loadController) {
    loadRequest++
    loadController.abort()
    loadController = undefined
  }
  const ticket = ++loadRequest
  const controller = new AbortController()
  loadController = controller
  if (!silent) loading.value = true
  try {
    const next = await getJSON<LogEntry[]>(
      `/api/v1/logs?limit=${limit.value}`,
      silent ? { signal: controller.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS } : { signal: controller.signal },
    )
    if (ticket !== loadRequest) return
    entries.value = next
    errorMessage.value = ''
  } catch (error) {
    if (ticket !== loadRequest) return
    errorMessage.value = error instanceof Error ? error.message : '读取日志失败'
    if (!silent) message.error(errorMessage.value)
  } finally {
    if (ticket === loadRequest) {
      loadController = undefined
      loading.value = false
    }
  }
}

async function loadOutputLevel() {
  outputLevelLoading.value = true
  try {
    outputLevel.value = await loadDaeLogLevel()
    if (outputLevel.value) outputLevelDraft.value = outputLevel.value
  } catch (error) {
    outputLevel.value = null
    message.error(error instanceof Error ? error.message : '读取 dae 输出级别失败')
  } finally {
    outputLevelLoading.value = false
  }
}

async function applyOutputLevel() {
  outputLevelSaving.value = true
  try {
    const result = await updateDaeLogLevel(outputLevelDraft.value)
    outputLevel.value = outputLevelDraft.value
    message.success(result.deferred
      ? '输出级别已保存，dae 下次启动时生效'
      : result.changed ? '输出级别已保存并重载 dae' : '输出级别没有变化')
    await load(true)
  } catch (error) {
    message.error(error instanceof Error ? error.message : '更新 dae 输出级别失败')
    await loadOutputLevel()
  } finally {
    outputLevelSaving.value = false
  }
}

function confirmOutputLevel() {
  if (outputLevelDraft.value === outputLevel.value) return
  dialog.warning({
    title: '修改 dae 输出级别',
    content: `将输出级别切换为 ${outputLevelDraft.value}，保存前会校验配置，成功后重载 dae。`,
    positiveText: '保存并重载',
    negativeText: '取消',
    onPositiveClick: applyOutputLevel,
  })
}

function schedule() {
  window.clearInterval(timer)
  timer = window.setInterval(() => {
    if (autoRefresh.value && document.visibilityState === 'visible') void load(true)
  }, 5000)
}

function handleVisibilityChange() {
  if (document.visibilityState !== 'visible' || !autoRefresh.value) return
  loadRequest++
  loadController?.abort()
  loadController = undefined
  void load(true)
}

onMounted(() => {
  void load()
  void loadOutputLevel()
  schedule()
  document.addEventListener('visibilitychange', handleVisibilityChange)
})
onBeforeUnmount(() => {
  window.clearInterval(timer)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  loadRequest++
  loadController?.abort()
})
</script>

<template>
  <div class="page-stack logs-page">
    <div class="page-toolbar">
      <div>
        <h2>journald 日志</h2>
        <NText depth="3">读取 dae systemd 单元的近期结构化日志</NText>
      </div>
      <NSpace align="center">
        <NCheckbox v-model:checked="autoRefresh">每 5 秒刷新</NCheckbox>
        <NButton secondary :loading="loading" @click="load()">
          <template #icon><NIcon><RefreshOutline /></NIcon></template>刷新
        </NButton>
      </NSpace>
    </div>

    <NAlert v-if="errorMessage" type="error" closable @close="errorMessage = ''">{{ errorMessage }}</NAlert>

    <section class="log-level-control" aria-label="dae 输出级别">
      <div class="log-level-status">
        <NText strong>dae 输出级别</NText>
        <NTag size="small" :type="outputLevel ? 'info' : 'warning'" :bordered="false">
          {{ outputLevelLoading ? '读取中' : outputLevel || '无法识别' }}
        </NTag>
      </div>
      <div class="log-level-actions">
        <NSelect
          v-model:value="outputLevelDraft"
          :options="DAE_LOG_LEVEL_OPTIONS"
          :disabled="outputLevelLoading || outputLevelSaving"
          aria-label="选择 dae 输出级别"
          class="log-output-select"
        />
        <NButton
          secondary
          :loading="outputLevelSaving"
          :disabled="outputLevelLoading || outputLevelDraft === outputLevel"
          @click="confirmOutputLevel"
        >应用并重载</NButton>
      </div>
    </section>

    <NCard class="logs-card" content-style="padding: 0;">
      <div class="filter-bar">
        <NInput v-model:value="search" clearable placeholder="搜索日志内容" class="log-search">
          <template #prefix><NIcon><SearchOutline /></NIcon></template>
        </NInput>
        <NSelect v-model:value="level" clearable :options="levelOptions" placeholder="显示全部记录" aria-label="日志显示级别" class="log-select" />
        <NSelect v-model:value="limit" :options="limitOptions" class="log-limit" @update:value="load()" />
        <NText depth="3">最新在前 · 显示 {{ filteredEntries.length }} / {{ entries.length }}</NText>
      </div>
      <NSpin :show="loading">
        <div v-if="filteredEntries.length" class="log-stream">
          <div v-for="(entry, index) in filteredEntries" :key="`${entry.timestamp}-${index}`" class="log-row">
            <time>{{ formatDateTime(entry.timestamp) }}</time>
            <NTag size="tiny" :type="levelType(entry)" :bordered="false">{{ entry.level }}</NTag>
            <span class="log-source">{{ entry.pid ? `PID ${entry.pid}` : entry.unit || 'dae' }}</span>
            <pre>{{ entry.message }}</pre>
          </div>
        </div>
        <NEmpty v-else description="没有符合条件的日志" class="empty-state" />
      </NSpin>
    </NCard>
  </div>
</template>
