<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, RefreshCw, ShieldCheck, TriangleAlert } from '@lucide/vue'
import { useMessage } from 'naive-ui'
import { getDownload, getJSON } from '../api/client'
import type { DiagnosticLevel, DiagnosticReport } from '../types/api'
import { formatDateTime } from '../utils/format'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import DiagnosticRow from '../components/DiagnosticRow.vue'

const message = useMessage()
const loading = ref(true)
const exporting = ref(false)
const errorText = ref('')
const report = ref<DiagnosticReport | null>(null)
const overallCopy: Record<DiagnosticLevel, string> = {
  error: '有故障要先处理', warning: '有几项要留意', unknown: '有些信息读不到', ok: '全部正常',
}
const LEVEL_ORDER: DiagnosticLevel[] = ['error', 'warning', 'unknown', 'ok']
const sorted = computed(() => [...(report.value?.items ?? [])].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)))
const checkedAt = computed(() => {
  if (!report.value) return ''
  const text = formatDateTime(report.value.generatedAt)
  return (text.split(' ').pop() ?? text).slice(0, 5)
})
const facts = computed<UiFact[]>(() => report.value ? [
  {
    label: '状态', value: overallCopy[report.value.overall],
    dot: report.value.overall === 'error' ? 'err' : report.value.overall === 'warning' ? 'warn' : report.value.overall === 'unknown' ? 'off' : 'ok',
  },
  { label: '检查时间', value: checkedAt.value, lead: '检查于' },
] : [])

async function load(): Promise<void> {
  loading.value = true
  try {
    report.value = await getJSON<DiagnosticReport>('/api/v1/diagnostics/report')
    errorText.value = ''
  } catch (error) {
    errorText.value = error instanceof Error ? error.message : '生成故障诊断报告失败'
  } finally {
    loading.value = false
  }
}
async function exportSysdump(): Promise<void> {
  exporting.value = true
  try {
    const response = await getDownload('/api/v1/diagnostics/sysdump')
    const url = URL.createObjectURL(response.blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = response.filename
    anchor.click()
    URL.revokeObjectURL(url)
    message.success('诊断归档已生成')
  } catch (error) {
    message.error(error instanceof Error ? error.message : '生成诊断归档失败')
  } finally {
    exporting.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <div class="observe-page diagnostics-page">
    <UiPageHeader title="诊断" stack>
      <template #meta>
        <span v-if="loading && !report" class="sk ui-ph__sk" role="status" aria-label="读取诊断" />
        <UiFacts v-else-if="report" :facts="facts" />
      </template>
      <template #actions>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" :aria-busy="loading || undefined" @click="load">
          <RefreshCw :size="16" aria-hidden="true" />{{ loading ? '检查中' : '重新检查' }}
        </button>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="exporting" :aria-busy="exporting || undefined" @click="exportSysdump">
          <Download :size="16" aria-hidden="true" />{{ exporting ? '导出中' : '导出诊断包' }}
        </button>
      </template>
    </UiPageHeader>

    <p v-if="errorText" class="ui-notice ui-notice--err log-notice" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" /><span>{{ errorText }}</span>
    </p>
    <UiSkeleton v-if="loading && !report" :lines="6" label="正在读取诊断" />
    <UiEmpty v-else-if="!report" :icon="ShieldCheck" title="还没有诊断结果" desc="点击重新检查生成报告。" />
    <UiCard v-else flush class="diag-card">
      <UiEmpty v-if="!sorted.length" :icon="ShieldCheck" title="没有诊断项" class="diag-empty" />
      <div v-else class="diag-list" role="list" aria-label="诊断项">
        <div v-for="item in sorted" :key="item.id" class="diag-list__item" role="listitem">
          <DiagnosticRow :item="item" />
        </div>
      </div>
    </UiCard>
  </div>
</template>
