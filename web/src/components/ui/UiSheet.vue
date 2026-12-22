<script setup lang="ts">
// 来源：tuoro/kixdns-panel（QueryLogPanel 手机详情使用的 pdrawer 与 UiLeave 进出动画）；GPL-3.0。
// 底部面板用原生 <dialog> 做模态与焦点边界；面板外观与 UiMenu 手机弹层共用 .ui-bottom-panel。
import { nextTick, ref, useId, watch } from 'vue'
import { X } from '@lucide/vue'
import UiLeave from './UiLeave.vue'

const props = withDefaults(defineProps<{
  open: boolean
  title?: string
  /** 内容自己带内边距时用，例如连接详情。 */
  flush?: boolean
}>(), { title: '', flush: false })
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const titleId = useId()
let shown = false

function requestClose(): void {
  emit('update:open', false)
}

watch(() => props.open, async (open) => {
  await nextTick()
  const el = dialog.value
  if (!el) return
  if (open && !shown) {
    shown = true
    if (!el.open) el.showModal()
  }
}, { immediate: true })

function onDialogClose(): void {
  shown = false
}
</script>

<template>
  <UiLeave>
    <dialog
      v-if="open" ref="dialog" class="ui-sheet" :aria-labelledby="title ? titleId : undefined" :aria-label="title ? undefined : '面板'"
      @cancel.prevent="requestClose" @click.self="requestClose" @close="onDialogClose"
    >
      <div class="ui-sheet__panel ui-bottom-panel">
        <header v-if="title || $slots.head" class="ui-sheet__head">
          <h2 v-if="title" :id="titleId" class="ui-sheet__title">{{ title }}</h2>
          <slot name="head" />
          <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="requestClose">
            <X :size="16" aria-hidden="true" />
          </button>
        </header>
        <div class="ui-sheet__body" :class="{ 'ui-sheet__body--flush': flush }"><slot /></div>
        <footer v-if="$slots.foot" class="ui-sheet__foot"><slot name="foot" /></footer>
      </div>
    </dialog>
  </UiLeave>
</template>
