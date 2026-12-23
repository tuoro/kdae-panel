<script setup lang="ts">
import { computed } from 'vue'
import { FlaskConical } from '@lucide/vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import UiFacts from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import PageAction from '../components/config/PageAction.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { provideDNSHeader } from '../composables/useDNSHeader'
import { useMobileViewport } from '../composables/useMobileViewport'

const route = useRoute()
const router = useRouter()
const phone = useMobileViewport(640)
const { loading } = injectConfigDraft()
const header = provideDNSHeader()
const { facts } = header
const tabs: UiTabItem[] = [
  { value: '/dns', label: '设置' },
  { value: '/dns/log', label: '查询日志' },
]
const active = computed(() => route.path)
const isLog = computed(() => route.path === '/dns/log')
</script>

<template>
  <div class="cf-page">
    <UiPageHeader title="DNS">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template v-if="!loading" #actions>
        <template v-if="isLog">
          <button class="ui-btn ui-btn--secondary ql-cache-btn" type="button" :disabled="header.cacheBusy.value" @click="header.flushCache?.()">
            <span class="cn-swap" :class="{ 'is-done': Boolean(header.cacheDone.value) }">
              <span>{{ header.cacheBusy.value ? '清空中…' : '清空缓存' }}</span>
              <span>{{ header.cacheDone.value || '已清空 0 条' }}</span>
            </span>
          </button>
          <PageAction :icon="FlaskConical" label="解析测试" @click="header.openResolve?.()" />
        </template>
        <SectionPlans v-else kind="dns" replaces="DNS 设置" :phone="phone" @applied="header.resetEditing?.()" />
      </template>
    </UiPageHeader>
    <UiTabs :model-value="active" :items="tabs" label="DNS" @update:model-value="router.push($event)" />
    <RouterView />
  </div>
</template>
