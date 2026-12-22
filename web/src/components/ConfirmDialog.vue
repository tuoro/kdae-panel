<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useConfirm } from '../composables/useConfirm'
const confirm = useConfirm()
const confirmButton = ref<HTMLButtonElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLDialogElement | null>(null)
let returnFocus: HTMLElement | null = null
let justOpened = false
const shown = shallowRef(confirm.pending.value)
watch(() => confirm.pending.value, (request) => { if (request) shown.value = request }, { flush: 'sync' })
watch(() => confirm.pending.value, (request) => {
  const element = dialog.value
  if (!element) return
  if (!request) {
    if (element.open) element.close()
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    returnFocus = null
    return
  }
  returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  if (!element.open) {
    // 触发确认框的按键也可能是 Esc，忽略刚打开这一瞬间的 cancel，避免一闪而过。
    justOpened = true
    element.showModal()
    window.setTimeout(() => { justOpened = false })
  }
  const first = request.destructive ? cancelButton.value : confirmButton.value
  first?.focus()
}, { flush: 'post' })
const bodyText = computed(() => shown.value?.body ?? '')
</script>
<template>
  <dialog
    ref="dialog" class="confirm" role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-body"
    @cancel.prevent="justOpened || confirm.settle(false)" @click.self="confirm.settle(false)"
  >
    <section v-if="shown" class="confirm__dialog">
      <h2 id="confirm-title">{{ shown.title }}</h2>
      <p id="confirm-body">{{ bodyText }}</p>
      <ul v-if="shown.items?.length" class="confirm__items">
        <li v-for="item in shown.items" :key="item">{{ item }}</li>
      </ul>
      <div class="confirm__actions">
        <button ref="cancelButton" class="ui-btn ui-btn--secondary" type="button" @click="confirm.settle(false)">
          {{ shown.cancelLabel ?? '取消' }}
        </button>
        <button
          ref="confirmButton" class="ui-btn" :class="shown.destructive ? 'ui-btn--critical' : 'ui-btn--primary'"
          type="button" @click="confirm.settle(true)"
        >{{ shown.confirmLabel }}</button>
      </div>
    </section>
  </dialog>
</template>
