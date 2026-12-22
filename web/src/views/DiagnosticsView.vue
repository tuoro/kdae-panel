<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Download, RefreshCw, ShieldCheck, TriangleAlert } from '@lucide/vue'
import { useMessage } from 'naive-ui'
import { getDownload, getJSON } from '../api/client'
import type { DiagnosticItem, DiagnosticLevel, DiagnosticReport } from '../types/api'
import { formatDateTime } from '../utils/format'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiExpand from '../components/ui/UiExpand.vue'
const DETAIL_PREVIEW = 6
const message = useMessage()
const loading = ref(true)
const exporting = ref(false)
const errorText = ref('')
const report = ref<DiagnosticReport | null>(null)
const expandedDetails = ref(new Set<string>())
const levelMeta: Record<DiagnosticLevel, { label: string; dot: string }> = {
  ok: { label: '正常', dot: '' },
  warning: { label: '注意', dot: 'ui-dot--warn' },
  error: { label: '故障', dot: 'ui-dot--err' },
  unknown: { label: '未知', dot: 'ui-dot--off' },
}
const LEVEL_ORDER: DiagnosticLevel[] = ['error', 'warning', 'unknown', 'ok']
const overallCopy = computed(() => {
  if (!report.value) return ''
  switch (report.value.overall) {
    case 'error': return '发现需要先处理的故障'
    case 'warning': return '基础检查通过，但有需要确认的项目'
    case 'unknown': return '部分信息无法读取，结果不完整'
    default: return '公开接口基础检查全部通过'
  }
})
const sorted = computed(() => [...(report.value?.items ?? [])].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level)))
const attention = computed(() => sorted.value.filter((item) => item.level !== 'ok'))
const healthy = computed(() => sorted.value.filter((item) => item.level === 'ok'))
const checkedAt = computed(() => {
  if (!report.value) return ''
  const text = formatDateTime(report.value.generatedAt)
  return (text.split(' ').pop() ?? text).slice(0, 5)
})
function visibleDetails(item: DiagnosticItem): string[] {
  const details = item.details ?? []
  return details.length <= DETAIL_PREVIEW || expandedDetails.value.has(item.id) ? details : details.slice(0, DETAIL_PREVIEW)
}
function hiddenCount(item: DiagnosticItem): number {
  const total = item.details?.length ?? 0
  return expandedDetails.value.has(item.id) ? 0 : Math.max(0, total - DETAIL_PREVIEW)
}
function toggleDetails(id: string): void {
  const next = new Set(expandedDetails.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  expandedDetails.value = next
}
async function load(): Promise<void> {
  loading.value = true
  try {
    report.value = await getJSON<DiagnosticReport>('/api/v1/diagnostics/report')
    errorText.value = ''
  } catch (error) {
    errorText.value = error instanceof Error ? error.message : '生成故障诊断报告失败'
  } finally { loading.value = false }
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
  } finally { exporting.value = false }
}
onMounted(() => { void load() })
</script>
<template>
  <div class="observe-page diagnostics-page">
    <UiPageHeader title="诊断" stack>
      <template #meta>
        <span v-if="loading && !report" class="sk ui-ph__sk" role="status" aria-label="读取诊断" />
        <span v-else-if="report" class="diag-meta">
          <i class="ui-dot" :class="levelMeta[report.overall].dot" aria-hidden="true" />
          <span>{{ overallCopy }}</span><span class="diag-sep" aria-hidden="true">·</span>
          <span>检查于 {{ checkedAt }}</span>
        </span>
      </template>
      <template #actions>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" :aria-busy="loading || undefined" @click="load">
          {{ loading ? '检查中' : '重新检查' }}
        </button>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="exporting" :aria-busy="exporting || undefined" @click="exportSysdump">
          {{ exporting ? '导出中' : '导出诊断包' }}
        </button>
      </template>
    </UiPageHeader>
    <p v-if="errorText" class="ui-notice ui-notice--err logs-notice" role="alert">
      <TriangleAlert :size="16" aria-hidden="true" /><span>{{ errorText }}</span>
    </p>
    <UiSkeleton v-if="loading && !report" :lines="6" label="正在读取诊断" />
    <UiEmpty v-else-if="!report" :icon="ShieldCheck" title="还没有诊断结果" desc="点击重新检查生成报告。" />
    <UiCard v-else flush class="diag-card">
      <UiEmpty v-if="!attention.length && !healthy.length" :icon="ShieldCheck" title="没有诊断项" class="diag-empty" />
      <div class="diag-attention" role="list" aria-label="需要处理">
      <article v-for="item in attention" :key="item.id" class="diag-row" :class="`diag-row--${item.level}`" role="listitem">
        <div class="diag-row__head">
          <i class="ui-dot" :class="levelMeta[item.level].dot" aria-hidden="true" />
          <span class="diag-level">{{ levelMeta[item.level].label }}</span>
          <strong>{{ item.title }}</strong>
          <span class="diag-category">{{ item.category }}</span>
        </div>
        <p class="diag-summary">{{ item.summary }}</p>
        <ul v-if="item.details?.length" class="diag-details">
          <li v-for="(detail, index) in visibleDetails(item)" :key="index">{{ detail }}</li>
        </ul>
        <button v-if="hiddenCount(item)" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="toggleDetails(item.id)">展开全部 {{ item.details?.length }} 条</button>
        <button v-else-if="(item.details?.length ?? 0) > DETAIL_PREVIEW" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="toggleDetails(item.id)">收起</button>
        <p v-if="item.suggestion" class="diag-suggestion"><span>建议</span>{{ item.suggestion }}</p>
      </article>
      </div>
      <UiExpand v-if="healthy.length" class="diag-healthy" :summary="`${healthy.length} 项正常`">
        <div role="list" aria-label="正常项">
        <article v-for="item in healthy" :key="item.id" class="diag-row diag-row--ok" role="listitem">
          <div class="diag-row__head">
            <i class="ui-dot" aria-hidden="true" /><span class="diag-level">{{ levelMeta[item.level].label }}</span>
            <strong>{{ item.title }}</strong><span class="diag-category">{{ item.category }}</span>
          </div>
          <p class="diag-summary">{{ item.summary }}</p>
          <ul v-if="item.details?.length" class="diag-details">
            <li v-for="(detail, index) in visibleDetails(item)" :key="index">{{ detail }}</li>
          </ul>
          <button v-if="hiddenCount(item)" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="toggleDetails(item.id)">展开全部 {{ item.details?.length }} 条</button>
          <button v-else-if="(item.details?.length ?? 0) > DETAIL_PREVIEW" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="toggleDetails(item.id)">收起</button>
          <p v-if="item.suggestion" class="diag-suggestion"><span>建议</span>{{ item.suggestion }}</p>
        </article>
        </div>
      </UiExpand>
    </UiCard>
  </div>
</template>
