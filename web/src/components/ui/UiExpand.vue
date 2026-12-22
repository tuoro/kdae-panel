<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。原生 details 折叠；高度过渡由 styles/components.css 的 ui-expand 负责。
defineProps<{ summary: string }>()
</script>
<template>
  <details class="ui-expand">
    <summary>{{ summary }}</summary>
    <div class="ui-expand__body"><slot /></div>
  </details>
</template>
