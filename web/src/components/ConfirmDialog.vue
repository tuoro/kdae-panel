<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useConfirm } from '../composables/useConfirm'

const confirm = useConfirm()
const route = useRoute()
const confirmButton = ref<HTMLButtonElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLDialogElement | null>(null)
const shown = shallowRef(confirm.pending.value)

watch(() => confirm.pending.value, (request) => { if (request) shown.value = request }, { flush: 'sync' })
watch(() => confirm.pending.value, (request) => {
  const element = dialog.value
  if (!element) return
  if (!request) {
    if (element.open) element.close()
    return
  }
  if (!element.open) element.showModal()
  const first = request.destructive ? cancelButton.value : confirmButton.value
  first?.focus()
}, { flush: 'post' })
watch(() => route.fullPath, () => {
  if (confirm.pending.value) confirm.settle(false)
})
const bodyParagraphs = computed(() => {
  const body = shown.value?.body
  if (!body) return []
  return typeof body === 'string' ? [body] : body
})
</script>

<template>
  <dialog
    ref="dialog" class="confirm" role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-body"
    @cancel.prevent="confirm.settle(false)" @click.self="confirm.settle(false)"
  >
    <section v-if="shown" class="confirm__dialog">
      <h2 id="confirm-title">{{ shown.title }}</h2>
      <div id="confirm-body" class="confirm__body">
        <p v-for="(paragraph, index) in bodyParagraphs" :key="index">{{ paragraph }}</p>
      </div>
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
