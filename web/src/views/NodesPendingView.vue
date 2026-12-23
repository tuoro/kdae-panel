<script setup lang="ts">
import { Clock3 } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
</script>

<template>
  <UiCard class="nd-empty-card">
    <UiEmpty :icon="Clock3" title="下一轮接入" desc="订阅和手动节点会在下一轮搬到这里。" />
  </UiCard>
</template>
