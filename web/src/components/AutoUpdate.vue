<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { getJSON, putJSON } from '../api/client'
import type { ScheduleStatus } from '../types/api'
import { autoUpdateOptions, autoUpdatePayload, type AutoUpdateOption } from '../utils/autoUpdate'
import { formatRecentTime } from '../utils/format'
import UiCard from './ui/UiCard.vue'
import UiSelect from './ui/UiSelect.vue'

// 订阅自动刷新与 Geo 自动更新共用：读 GET 出来的 ScheduleStatus，PUT 回 {enabled, intervalMinutes}。
// options 只写间隔；「不自动更新」由本组件自己加。保存成功的状态用 v-model:status 和 saved 一起给出去。
const props = withDefaults(defineProps<{
  endpoint: string
  options: readonly AutoUpdateOption[]
  hint?: string
  label?: string
}>(), { hint: '', label: '自动更新' })

const status = defineModel<ScheduleStatus | null>('status', { default: null })
const emit = defineEmits<{ saved: [status: ScheduleStatus] }>()

const busy = ref(false)
const error = ref('')

const value = computed(() => status.value?.enabled ? String(status.value.intervalMinutes) : '')
const options = computed(() => autoUpdateOptions(status.value, props.options))
const times = computed(() => {
  const { lastRunAt, nextRunAt } = status.value ?? {}
  return [lastRunAt && `上次更新：${formatRecentTime(lastRunAt)}`, nextRunAt && `下次更新：${formatRecentTime(nextRunAt)}`].filter(Boolean).join('，')
})

async function run(failed: string, request: () => Promise<ScheduleStatus>): Promise<boolean> {
  busy.value = true
  error.value = ''
  try {
    status.value = await request()
    return true
  } catch (caught) {
    error.value = `${failed}：${caught instanceof Error ? caught.message : '请稍后再试'}`
    return false
  } finally {
    busy.value = false
  }
}
const load = () => run('读取失败', () => getJSON<ScheduleStatus>(props.endpoint))
/** 停用时间隔留着不变；保存失败时 status 没变，受控的下拉自然回到原选项。 */
const save = async (next: string) => {
  if (!status.value) return
  if (await run('保存失败', () => putJSON<ScheduleStatus>(props.endpoint, autoUpdatePayload(next, status.value!))) && status.value) {
    emit('saved', status.value)
  }
}
onMounted(load)
watch(() => props.endpoint, load)
</script>

<template>
  <UiCard flush class="cf-card">
    <div class="ui-setrows cf-settings">
      <div class="ui-setrow">
        <div class="ui-setrow__label">
          <span>{{ label }}</span>
          <small v-if="hint">{{ hint }}</small>
          <small v-if="times">{{ times }}</small>
          <small v-if="status?.lastError" class="ui-field-error">上次更新失败：{{ status.lastError }}</small>
        </div>
        <div class="ui-setrow__control">
          <UiSelect class="ui-setrow__short" :model-value="value" :options="options" :label="label" :disabled="!status || busy" @update:model-value="save" />
          <p v-if="error" class="ui-field-error" role="alert">{{ error }}<button v-if="!status" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="load">重试</button></p>
        </div>
      </div>
    </div>
  </UiCard>
</template>
