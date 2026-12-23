<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const props = withDefaults(defineProps<{ modelValue: string; ariaLabel?: string; errorLine?: number | null }>(), {
  ariaLabel: '配置原文',
  errorLine: null,
})
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const route = useRoute()
const router = useRouter()
const input = ref<HTMLTextAreaElement | null>(null)
const lines = computed(() => props.modelValue.split('\n'))

// 行首的键、注释、标点、带引号的值、其余文字。只用字重和墨色区分，不用彩色（规范 3.9）。
const TOKENS = /(^\s*[A-Za-z_][\w.-]*(?=\s*:))|(#.*)|([{}()[\]:,]+)|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|[^#"'{}()[\]:,]+/g

function tokenize(line: string) {
  return Array.from(line.matchAll(TOKENS), ([text, key, comment, punct]) => ({
    text, tag: key ? 'b' : comment || punct ? 'i' : 'span',
  }))
}

function reveal(line: number): void {
  const field = input.value
  if (!field) return
  const target = Math.min(Math.max(line, 1), lines.value.length)
  const offset = lines.value.slice(0, target - 1).reduce((sum, text) => sum + text.length + 1, 0)
  field.focus({ preventScroll: true })
  field.setSelectionRange(offset, offset)
  field.parentElement?.querySelector(`[data-line="${target}"]`)?.scrollIntoView({ block: 'center' })
}

// 地址里的 #L21 只用一次：跳完就清掉，同一行才能再跳。
watch(() => route.hash, async (hash) => {
  const line = hash.match(/^#L(\d+)$/)?.[1]
  if (!line) return
  await nextTick()
  reveal(Number(line))
  void router.replace({ query: route.query, hash: '' })
}, { immediate: true })
</script>

<template>
  <div class="cf-code">
    <div aria-hidden="true">
      <div
        v-for="(line, index) in lines" :key="index" v-memo="[line, errorLine === index + 1]"
        class="cf-code__row" :class="{ 'is-error': errorLine === index + 1 }" :data-line="index + 1"
      >
        <span class="cf-ln">{{ index + 1 }}</span>
        <span class="cf-tx"><component :is="part.tag" v-for="(part, order) in tokenize(line)" :key="order">{{ part.text }}</component></span>
      </div>
    </div>
    <textarea
      ref="input" class="cf-input" :value="modelValue" :aria-label="ariaLabel" :aria-invalid="errorLine ? true : undefined"
      spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
  </div>
</template>
