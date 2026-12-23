<script setup lang="ts">
import UiCard from '../ui/UiCard.vue'
import UiSheet from '../ui/UiSheet.vue'
import { useMobileViewport } from '../../composables/useMobileViewport'

/** 左边列表，右边编辑栏；手机上编辑栏是底部面板。 */
defineProps<{ open: boolean; label: string }>()
const emit = defineEmits<{ close: [] }>()
const phone = useMobileViewport(640)
</script>

<template>
  <div class="cf-split" :class="{ open: open && !phone }">
    <div class="cf-stack"><slot /></div>
    <UiCard v-if="open && !phone" flush class="cf-side"><slot name="editor" /></UiCard>
  </div>
  <UiSheet :open="open && phone" :label="label" @close="emit('close')"><slot name="editor" /></UiSheet>
</template>
