<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const props = withDefaults(defineProps<{ modelValue: string; ariaLabel?: string }>(), { ariaLabel: '配置原文' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const route = useRoute()
const input = ref<HTMLTextAreaElement | null>(null)
const code = ref<HTMLElement | null>(null)
const errorLine = ref<number | null>(null)
const lines = () => props.modelValue.split('\n')

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** 一行里只用墨色深浅和字重：注释变浅，键加粗，标点变浅。 */
function renderLine(line: string): string {
  if (!line) return '\u200b'
  let end = line.length
  let quote = ''
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (quote) {
      if (char === quote && line[index - 1] !== '\\') quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '#') {
      end = index
      break
    }
  }
  const body = line.slice(0, end)
  const comment = line.slice(end)
  let html = escapeHtml(body).replace(/^(\s*)([A-Za-z_][\w.-]*)(?=\s*:)/, '$1<b>$2</b>')
  html = html.replace(/([{}()[\]:,])/g, '<i class="p">$1</i>')
  if (comment) html += `<i>${escapeHtml(comment)}</i>`
  return html
}

function onInput(event: Event): void {
  errorLine.value = null
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}

function jumpToLine(raw: number): void {
  const all = lines()
  const line = Math.min(Math.max(raw, 1), all.length)
  errorLine.value = line
  let offset = 0
  for (let index = 0; index < line - 1; index += 1) offset += all[index].length + 1
  void nextTick(() => {
    const field = input.value
    if (!field) return
    field.focus({ preventScroll: true })
    field.setSelectionRange(offset, offset)
    code.value?.querySelector<HTMLElement>(`[data-line="${line}"]`)?.scrollIntoView({ block: 'center' })
    field.setSelectionRange(offset, offset)
  })
}

function jumpFromHash(): void {
  const match = window.location.hash.match(/^#L(\d+)$/)
  if (match) jumpToLine(Number(match[1]))
}

watch(() => props.modelValue, () => { if (errorLine.value !== null) errorLine.value = null })
watch(() => route.hash, () => { void nextTick(jumpFromHash) })
onMounted(() => {
  window.addEventListener('hashchange', jumpFromHash)
  void nextTick(jumpFromHash)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', jumpFromHash))
</script>

<template>
  <div ref="code" class="cf-code">
    <div class="cf-code__rows" aria-hidden="true">
      <div
        v-for="(line, index) in props.modelValue.split('\n')" :key="index" v-memo="[line, index, errorLine === index + 1]"
        class="cf-code__row" :class="{ 'is-error': errorLine === index + 1 }" :data-line="index + 1"
      >
        <span class="cf-ln">{{ index + 1 }}</span>
        <span class="cf-tx" v-html="renderLine(line)"></span>
      </div>
    </div>
    <textarea
      ref="input" class="cf-input" :value="modelValue" :aria-label="ariaLabel" :aria-invalid="errorLine ? true : undefined"
      spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="soft" @input="onInput"
    />
  </div>
</template>
