<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { formatBytes, formatRecentTime } from '../utils/format'

const route = useRoute()
const router = useRouter()
const { loading, document } = injectConfigDraft()
const tabs: UiTabItem[] = [
  { value: '/config', label: '原文' },
  { value: '/config/backups', label: '备份' },
  { value: '/config/fields', label: '字段说明' },
]
const active = computed(() => ({
  config: '/config',
  'config-backups': '/config/backups',
  'config-fields': '/config/fields',
} as Record<string, string>)[String(route.name)] ?? '/config')
const facts = computed<UiFact[]>(() => {
  const doc = document.value
  if (!doc) return [{ label: '位置', value: '/etc/dae/config.dae', hideMobile: true }]
  return [
    { label: '位置', value: doc.path, hideMobile: true },
    { label: '大小', value: formatBytes(doc.size), lead: '大小' },
    { label: '上次保存', value: formatRecentTime(doc.modifiedAt), lead: '上次保存' },
  ]
})
</script>

<template>
  <div class="page-stack cf-page">
    <UiPageHeader title="配置文件">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template #actions><div id="config-file-actions" class="cf-actions" /></template>
    </UiPageHeader>
    <UiTabs :model-value="active" :items="tabs" label="配置文件" @update:model-value="router.push($event)" />
    <RouterView />
  </div>
</template>
