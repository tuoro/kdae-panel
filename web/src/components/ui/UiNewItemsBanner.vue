<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。读者在读别处时新数据先攒着，吸在列表顶端，点了才放进来。
import { ArrowUp, RefreshCw } from '@lucide/vue'
defineProps<{ label: string; loading?: boolean; disabled?: boolean }>()
defineEmits<{ show: [] }>()
</script>
<template>
  <button class="ui-banner" type="button" :disabled="loading || disabled" @click="$emit('show')">
    <RefreshCw v-if="loading" :size="14" class="spin" aria-hidden="true" /><ArrowUp v-else :size="14" aria-hidden="true" />{{ loading ? '正在加载' : label }}
  </button>
</template>
