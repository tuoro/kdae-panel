<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。空状态：标题说现状，说明说下一步，最多一个次要按钮。
import type { Component } from 'vue'
defineProps<{ icon: Component; title: string; desc?: string }>()
</script>
<template>
  <div class="ui-empty">
    <span class="ui-empty__icon" aria-hidden="true"><component :is="icon" :size="22" /></span>
    <p class="ui-empty__title">{{ title }}</p>
    <p v-if="desc" class="ui-empty__desc">{{ desc }}</p>
    <slot />
  </div>
</template>
