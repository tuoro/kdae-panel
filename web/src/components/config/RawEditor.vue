<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const props = withDefaults(defineProps<{ modelValue: string; ariaLabel?: string; errorLine?: number | null }>(), {
  ariaLabel: '配置原文',
  errorLine: null,
})
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const route = useRoute()
const router = useRouter()
const input = ref<HTMLTextAreaElement | null>(null)
const code = ref<HTMLElement | null>(null)
const lines = () => props.modelValue.split('\n')

type Segment = { text: string; kind: 'plain' | 'key' | 'punct' | 'comment' }

/** 一行切成片段，只用墨色深浅和字重：注释变浅，键加粗，标点变浅。 */
function tokenizeLine(line: string): Segment[] {
  if (!line) return [{ text: '\u200b', kind: 'plain' }]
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
  const segments: Segment[] = []
  let index = 0
  const key = body.match(/^(\s*)([A-Za-z_][\w.-]*)(?=\s*:)/)
  if (key) {
    if (key[1]) segments.push({ text: key[1], kind: 'plain' })
    segments.push({ text: key[2], kind: 'key' })
    index = key[0].length
  }
  let buffer = ''
  let innerQuote = ''
  const flush = () => {
    if (buffer) segments.push({ text: buffer, kind: 'plain' })
    buffer = ''
  }
  for (; index < body.length; index += 1) {
    const char = body[index]
    if (innerQuote) {
      buffer += char
      if (char === innerQuote && body[index - 1] !== '\\') innerQuote = ''
    } else if (char === '"' || char === "'") {
      buffer += char
      innerQuote = char
    } else if ('{}()[]:,'.includes(char)) {
      flush()
      segments.push({ text: char, kind: 'punct' })
    } else {
      buffer += char
    }
  }
  flush()
  if (end < line.length) segments.push({ text: line.slice(end), kind: 'comment' })
  return segments
}

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}

function jumpToLine(raw: number): void {
  const all = lines()
  const line = Math.min(Math.max(raw, 1), all.length)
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

watch(() => route.hash, (hash) => {
  const match = hash.match(/^#L(\d+)$/)
  if (!match) return
  void nextTick(() => {
    jumpToLine(Number(match[1]))
    void router.replace({ path: route.path, query: route.query, hash: '' })
  })
}, { immediate: true })
</script>

<template>
  <div ref="code" class="cf-code">
    <div class="cf-code__rows" aria-hidden="true">
      <div
        v-for="(line, index) in props.modelValue.split('\n')" :key="index" v-memo="[line, index, errorLine === index + 1]"
        class="cf-code__row" :class="{ 'is-error': errorLine === index + 1 }" :data-line="index + 1"
      >
        <span class="cf-ln">{{ index + 1 }}</span>
        <span class="cf-tx">
          <template v-for="(part, partIndex) in tokenizeLine(line)" :key="partIndex">
            <b v-if="part.kind === 'key'">{{ part.text }}</b>
            <i v-else-if="part.kind === 'punct'" class="p">{{ part.text }}</i>
            <i v-else-if="part.kind === 'comment'">{{ part.text }}</i>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
      </div>
    </div>
    <textarea
      ref="input" class="cf-input" :value="modelValue" :aria-label="ariaLabel" :aria-invalid="errorLine ? true : undefined"
      spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="soft" @input="onInput"
    />
  </div>
</template>
