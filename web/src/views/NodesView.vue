<script setup lang="ts">
import { computed } from 'vue'
import { TriangleAlert } from '@lucide/vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useAPINotice } from '../composables/useAPINotice'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { provideNodePage } from '../composables/useNodePage'
import { parseGroups } from '../utils/daeconf'
import { nodesNoticeOptions, unavailableCount } from '../utils/nodeGroups'
import APINotice from '../components/APINotice.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'

const route = useRoute()
const router = useRouter()
const { loading, content } = injectConfigDraft()
const { live, nodes } = provideNodePage()

const tabs: UiTabItem[] = [
  { value: '/nodes', label: '分组' },
  { value: '/nodes/subscriptions', label: '订阅' },
  { value: '/nodes/manual', label: '手动节点' },
]
const facts = computed<UiFact[]>(() => [
  { label: '分组', value: `${parseGroups(content.value).length} 个`, tail: '分组' },
  ...(live.loaded.value ? [
    { label: '节点', value: `${live.nodes.value.length} 个`, tail: '节点' },
    { label: '不可用', value: `${unavailableCount(live.nodes.value)} 个`, tail: '不可用' },
  ] : [{ label: '节点', value: `${nodes.value.length} 个`, tail: '节点' }]),
])

const api = useAPINotice(live.failure, live.reload, nodesNoticeOptions)
const { notice } = api
</script>

<template>
  <div class="nodes-page">
    <UiPageHeader title="节点">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template #actions><div id="nodes-actions" class="cf-actions" /></template>
    </UiPageHeader>
    <UiTabs :model-value="route.path" :items="tabs" label="节点" @update:model-value="router.push($event)" />
    <APINotice :api="api" />
    <p v-if="!notice && live.notice.value" class="ui-notice ui-notice--off" role="status">
      <TriangleAlert :size="16" aria-hidden="true" />
      <span>本次刷新失败：{{ live.notice.value }}。页面保留上一次的数据。</span>
    </p>
    <RouterView />
  </div>
</template>
