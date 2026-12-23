<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getJSON, putJSON } from '../../api/client'
import type { ScheduleStatus } from '../../types/api'
import { formatDateTime } from '../../utils/format'
import UiCard from '../ui/UiCard.vue'
import UiSelect, { type UiSelectOption } from '../ui/UiSelect.vue'

const BASE = [
  { label: '每 30 分钟', value: 30 },
  { label: '每小时', value: 60 },
  { label: '每 6 小时', value: 360 },
  { label: '每 12 小时', value: 720 },
  { label: '每天', value: 1440 },
  { label: '每周', value: 10080 },
]
const status = ref<ScheduleStatus | null>(null)
const loaded = ref(false)
const saving = ref(false)
const error = ref('')
const loadError = ref('')

const options = computed<UiSelectOption[]>(() => {
  const list: UiSelectOption[] = [{ value: 'off', label: '不自动更新' }, ...BASE.map(({ label, value }) => ({ value: String(value), label }))]
  const interval = status.value?.intervalMinutes
  if (interval && !BASE.some((item) => item.value === interval)) {
    list.splice(1, 0, { value: String(interval), label: `每 ${interval} 分钟` })
  }
  return list
})
const value = computed(() => status.value?.enabled ? String(status.value.intervalMinutes) : 'off')
const hint = computed(() => {
  const last = status.value?.lastRunAt ? `上次是 ${formatDateTime(status.value.lastRunAt)}` : ''
  const next = status.value?.nextRunAt ? `下次是 ${formatDateTime(status.value.nextRunAt)}` : ''
  const when = [last, next].filter(Boolean).join('，')
  return `更新时会重载 dae，已有连接不会断开。${when ? `${when}。` : ''}`
})

async function load(): Promise<void> {
  loaded.value = false
  loadError.value = ''
  error.value = ''
  try {
    status.value = await getJSON<ScheduleStatus>('/api/v1/schedule/reload')
    loaded.value = true
  } catch (caught) {
    status.value = null
    loadError.value = caught instanceof Error ? caught.message : '读取自动更新设置失败'
  }
}

async function change(next: string): Promise<void> {
  if (!status.value || saving.value) return
  if (next === 'off' && !status.value.enabled) return
  if (next === String(status.value.intervalMinutes) && status.value.enabled) return
  const before = { ...status.value }
  const enabled = next !== 'off'
  const intervalMinutes = enabled ? Number(next) : before.intervalMinutes
  saving.value = true
  error.value = ''
  // 先按新选择显示；存不成再退回原来的选项。
  status.value = { ...before, enabled, intervalMinutes }
  try {
    const saved = await putJSON<ScheduleStatus>('/api/v1/schedule/reload', { enabled, intervalMinutes })
    status.value = saved
  } catch (caught) {
    status.value = before
    error.value = caught instanceof Error ? caught.message : '保存自动更新设置失败'
  } finally {
    saving.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <UiCard flush class="au">
    <div class="ui-setrows">
      <div class="ui-setrow">
        <div class="ui-setrow__label">
          <span>自动更新</span>
          <small>{{ hint }}</small>
          <small v-if="loadError" class="ui-field-error" role="alert">读不到自动更新设置：{{ loadError }} <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="load">重试</button></small>
          <small v-else-if="status?.lastError" class="ui-field-error" role="alert">上次没有更新成功：{{ status.lastError }}</small>
          <small v-if="error" class="ui-field-error" role="alert">{{ error }}</small>
        </div>
        <div class="ui-setrow__control">
          <UiSelect class="ui-setrow__short" :model-value="value" :options="options" label="自动更新" :disabled="!loaded || saving" @update:model-value="(next) => void change(next)" />
        </div>
      </div>
    </div>
  </UiCard>
</template>
