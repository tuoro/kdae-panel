<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { getJSON, putJSON } from '../api/client'
import type { ScheduleStatus } from '../types/api'
import { formatInterval, formatRecentTime } from '../utils/format'
import UiCard from './ui/UiCard.vue'
import UiSelect from './ui/UiSelect.vue'

// 订阅和 Geo 数据共用；intervals 是可选的分钟数。
const props = defineProps<{ endpoint: string; intervals: number[]; hint: string; disabled?: boolean }>()
const status = defineModel<ScheduleStatus>('status')

const busy = ref(false)
const error = ref('')

const value = computed(() => status.value?.enabled ? String(status.value.intervalMinutes) : '')
const options = computed(() => {
  const current = Number(value.value)
  const minutes = !current || props.intervals.includes(current) ? props.intervals : [current, ...props.intervals]
  return [{ value: '', label: '不自动更新' }, ...minutes.map((each) => ({ value: String(each), label: formatInterval(each) }))]
})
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
const load = () => run('读取失败', () => getJSON(props.endpoint))
/** 停用时间隔留着不变。 */
const save = (next: string) => run('保存失败', () => putJSON(props.endpoint, { enabled: next !== '', intervalMinutes: Number(next) || status.value!.intervalMinutes }))
const locked = computed(() => !status.value || busy.value || Boolean(props.disabled))
onMounted(load)
</script>

<template>
  <UiCard flush class="cf-card">
    <div class="ui-setrows cf-settings">
      <div class="ui-setrow">
        <div class="ui-setrow__label">
          <span>自动更新</span>
          <small>{{ hint }}</small>
          <small v-if="times">{{ times }}</small>
          <small v-if="status?.lastError" class="ui-field-error">上次更新失败：{{ status.lastError }}</small>
        </div>
        <div class="ui-setrow__control">
          <UiSelect class="ui-setrow__short" :model-value="value" :options="options" label="自动更新" :disabled="locked" @update:model-value="save" />
          <p v-if="error" class="ui-field-error" role="alert">{{ error }}<button v-if="!status" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="load">重试</button></p>
        </div>
      </div>
    </div>
  </UiCard>
</template>
