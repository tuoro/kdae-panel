<script setup lang="ts">
// 骨架占位：只表示内容还在路上，不冒充真实数据。
withDefaults(defineProps<{ lines?: number; label?: string }>(), { lines: 3, label: '正在加载' })
</script>
<template>
  <div class="ui-skeleton" role="status" :aria-label="label">
    <i v-for="n in lines" :key="n" class="sk ui-skeleton__line" />
  </div>
</template>
