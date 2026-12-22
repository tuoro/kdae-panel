<script setup lang="ts">
// 来源：tuoro/kixdns-panel（QueryLogPanel 手机详情使用的 pdrawer 与 UiLeave 进出动画）；GPL-3.0。
// 只在手机上使用；原生 <dialog> 负责模态和焦点边界。
import { ref, watch } from 'vue'
import UiLeave from './UiLeave.vue'

defineProps<{ open: boolean; label: string }>()
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const dialog = ref<HTMLDialogElement | null>(null)
watch(dialog, (el) => { if (el && !el.open) el.showModal() }, { flush: 'post' })
</script>

<template>
  <UiLeave>
    <dialog
      v-if="open" ref="dialog" class="ui-sheet" :aria-label="label" @cancel.prevent="emit('update:open', false)"
      @click.self="emit('update:open', false)"
    >
      <div class="ui-sheet__panel"><slot /></div>
    </dialog>
  </UiLeave>
</template>
