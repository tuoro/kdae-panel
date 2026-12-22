<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。原生 details 折叠；高度过渡由 styles/components.css 的 ui-expand 负责，箭头用 Lucide。
import { ChevronRight } from '@lucide/vue'
defineProps<{ summary: string }>()
</script>

<template>
  <details class="ui-expand">
    <summary><span class="ui-expand__label">{{ summary }}</span><ChevronRight class="ui-expand__chevron" :size="14" aria-hidden="true" /></summary>
    <div class="ui-expand__body"><slot /></div>
  </details>
</template>
