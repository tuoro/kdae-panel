<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'

const route = useRoute()
const router = useRouter()
const isLog = computed(() => route.path === '/dns/log')
const tabs: UiTabItem[] = [
  { value: '/dns', label: '设置' },
  { value: '/dns/log', label: '查询日志' },
]
</script>

<template>
  <div :class="isLog ? 'cn ql' : 'cf-page'">
    <UiPageHeader title="DNS">
      <template #meta><div id="dns-facts" /></template>
      <template #actions><div id="dns-actions" class="cf-actions" /></template>
    </UiPageHeader>
    <UiTabs :model-value="route.path" :items="tabs" label="DNS" @update:model-value="router.push($event)" />
    <RouterView />
  </div>
</template>
