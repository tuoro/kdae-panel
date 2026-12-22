<script setup lang="ts">
// 来源：tuoro/kixdns-panel 的筛选标签样式；去掉按钮用 X，点击区域在手机上扩到 44。
import { X } from '@lucide/vue'
withDefaults(defineProps<{ label: string; removeLabel?: string }>(), { removeLabel: '去掉筛选' })
defineEmits<{ remove: [] }>()
</script>

<template>
  <span class="ui-chip">
    <span class="ui-chip__label">{{ label }}</span><slot />
    <button class="ui-chip__remove" type="button" :aria-label="`${removeLabel}：${label}`" :title="removeLabel" @click="$emit('remove')">
      <X :size="14" aria-hidden="true" />
    </button>
  </span>
</template>
