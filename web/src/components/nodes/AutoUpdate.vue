<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getJSON, putJSON } from '../../api/client'
import type { ScheduleStatus } from '../../types/api'
import { formatRecentTime } from '../../utils/format'
import UiCard from '../ui/UiCard.vue'
import UiSelect from '../ui/UiSelect.vue'

const API = '/api/v1/schedule/reload'
const INTERVALS = new Map([[30, '每 30 分钟'], [60, '每小时'], [360, '每 6 小时'], [720, '每 12 小时'], [1440, '每天'], [10080, '每周']])

const status = ref<ScheduleStatus>()
const busy = ref(false)
const error = ref('')

const value = computed(() => status.value?.enabled ? String(status.value.intervalMinutes) : '')
const options = computed(() => [
  { value: '', label: '不自动更新' },
  ...(value.value && !INTERVALS.has(Number(value.value)) ? [{ value: value.value, label: `每 ${value.value} 分钟` }] : []),
  ...[...INTERVALS].map(([minutes, label]) => ({ value: String(minutes), label })),
])
const times = computed(() => {
  const { lastRunAt, nextRunAt } = status.value ?? {}
  return [lastRunAt && `上次更新：${formatRecentTime(lastRunAt)}`, nextRunAt && `下次更新：${formatRecentTime(nextRunAt)}`].filter(Boolean).join('，')
})

async function run(failed: string, request: () => Promise<ScheduleStatus>): Promise<void> {
  busy.value = true
  error.value = ''
  try {
    status.value = await request()
  } catch (caught) {
    error.value = `${failed}：${caught instanceof Error ? caught.message : '请稍后再试'}`
  } finally {
    busy.value = false
  }
}
const load = () => run('读取失败', () => getJSON(API))
/** 停用时间隔留着不变。 */
const save = (next: string) => run('保存失败', () => putJSON(API, { enabled: next !== '', intervalMinutes: Number(next) || status.value!.intervalMinutes }))
onMounted(load)
</script>

<template>
  <UiCard flush class="cf-card">
    <div class="ui-setrows cf-settings">
      <div class="ui-setrow">
        <div class="ui-setrow__label">
          <span>自动更新</span>
          <small>更新时会重载 dae，已有连接不会断开。</small>
          <small v-if="times">{{ times }}</small>
          <small v-if="status?.lastError" class="ui-field-error">上次更新失败：{{ status.lastError }}</small>
        </div>
        <div class="ui-setrow__control">
          <UiSelect class="ui-setrow__short" :model-value="value" :options="options" label="自动更新" :disabled="!status || busy" @update:model-value="save" />
          <p v-if="error" class="ui-field-error" role="alert">{{ error }}<button v-if="!status" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="load">重试</button></p>
        </div>
      </div>
    </div>
  </UiCard>
</template>
