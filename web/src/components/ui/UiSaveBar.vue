<script setup lang="ts">
// 保存栏只负责外形、状态区和操作区；显示/隐藏和具体动作由调用方决定。
withDefaults(defineProps<{ open: boolean; label?: string; stacked?: boolean }>(), { label: '配置保存操作', stacked: false })
</script>

<template>
  <Transition name="ui-savebar" appear>
    <div v-if="open" class="ui-savebar" :class="{ 'ui-savebar--stacked': stacked }" role="region" :aria-label="label">
      <div class="ui-savebar__status"><slot name="status" /></div>
      <div v-if="$slots.actions" class="ui-savebar__actions"><slot name="actions" /></div>
    </div>
  </Transition>
</template>
