<script setup lang="ts">
import type { Component } from 'vue'
import { RouterLink } from 'vue-router'
import { Info } from '@lucide/vue'
import type { APINoticeState } from '../composables/useAPINotice'
import PageNotice from './PageNotice.vue'
import UiEmpty from './ui/UiEmpty.vue'

const props = defineProps<{
  api: APINoticeState
  empty?: { icon: Component; title: string; desc?: string; action?: 'overview' }
}>()
const { notice, enableError, actionLabel, enabling, confirmEnable, reload } = props.api
</script>

<template>
  <PageNotice v-if="enableError" :notice="{ tone: 'err', lines: [enableError] }" />
  <UiEmpty v-if="empty && notice" :icon="empty.icon" :title="empty.title" :desc="empty.desc">
    <RouterLink v-if="empty.action === 'overview'" class="ui-btn ui-btn--secondary ui-btn--sm" to="/">去概览启动</RouterLink>
    <button v-else-if="notice.action === 'enable'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="enabling" @click="confirmEnable()">{{ enabling ? '处理中…' : actionLabel }}</button>
    <button v-else-if="notice.action === 'retry'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="reload()">重试</button>
  </UiEmpty>
  <div v-else-if="notice" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>{{ notice.text }}</span>
    <button v-if="notice.action === 'enable'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="enabling" @click="confirmEnable()">{{ enabling ? '处理中…' : actionLabel }}</button>
    <button v-else-if="notice.action === 'retry'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="reload()">重试</button>
  </div>
</template>
