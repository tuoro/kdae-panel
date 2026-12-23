<script setup lang="ts">
import { Info } from '@lucide/vue'
import type { APINoticeState } from '../composables/useAPINotice'
import PageNotice from './PageNotice.vue'

const props = defineProps<{ api: APINoticeState }>()
const { notice, enableError, actionLabel, enabling, confirmEnable, reload } = props.api
</script>

<template>
  <PageNotice v-if="enableError" :notice="{ tone: 'err', lines: [enableError] }" />
  <div v-if="notice" class="ui-notice ui-notice--off" role="status">
    <Info :size="16" aria-hidden="true" />
    <span>{{ notice.text }}</span>
    <button v-if="notice.action === 'enable'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="enabling" @click="confirmEnable()">{{ enabling ? '处理中…' : actionLabel }}</button>
    <button v-else-if="notice.action === 'retry'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="reload()">重试</button>
  </div>
</template>
