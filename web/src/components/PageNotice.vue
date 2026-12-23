<script setup lang="ts">
import { Info, TriangleAlert } from '@lucide/vue'
import type { Notice } from '../utils/notice'

// 页头下面的一条提示；同时有几条时由页面挑最要紧的。
defineProps<{ notice: Notice }>()
const emit = defineEmits<{ action: [] }>()
</script>

<template>
  <div class="ui-notice" :class="notice.tone && `ui-notice--${notice.tone}`" :role="notice.tone === 'err' ? 'alert' : 'status'">
    <component :is="notice.tone === 'off' ? Info : TriangleAlert" :size="16" aria-hidden="true" />
    <span class="ui-notice__lines"><span v-for="line in notice.lines" :key="line">{{ line }}</span></span>
    <button v-if="notice.action" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="emit('action')">{{ notice.action }}</button>
  </div>
</template>
