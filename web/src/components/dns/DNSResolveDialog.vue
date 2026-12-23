<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Info, X } from '@lucide/vue'
import UiSheet from '../ui/UiSheet.vue'
import type { DNSResolve } from '../../composables/useDNSResolve'
import { resolveRowView } from '../../utils/dnsResolve'

const props = defineProps<{ open: boolean; resolve: DNSResolve; upstreamCount: number }>()
const emit = defineEmits<{ close: [] }>()
const { domain, invalid, rows, banner, run } = props.resolve
const input = ref<HTMLInputElement | null>(null)
watch(() => props.open, async (open) => {
  if (!open || domain.value) return
  await nextTick()
  globalThis.setTimeout(() => input.value?.focus(), 0)
}, { flush: 'post' })
const viewRows = computed(() => rows.value.map((row) => ({ ...resolveRowView(row), name: row.name, state: row.state })))
</script>

<template>
  <div class="ql-test">
    <UiSheet :open="open" label="解析测试" @close="emit('close')">
      <div class="ed">
        <header class="ed-head">
          <h2>解析测试</h2>
          <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="emit('close')">
            <X :size="16" aria-hidden="true" />
          </button>
        </header>
        <section class="ed-part">
          <form class="tr-form" novalidate @submit.prevent="run()">
            <label class="ui-input"><input ref="input" v-model="domain" type="text" placeholder="域名或网址" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
            <button class="ui-btn ui-btn--secondary" type="submit">测试</button>
          </form>
          <p v-if="invalid" class="ui-field-error" role="alert">{{ invalid }}</p>
          <p v-if="!upstreamCount" class="ed-hint">还没有上游</p>
          <p v-if="banner" class="ui-notice ui-notice--off" role="status"><Info :size="16" aria-hidden="true" /><span>{{ banner }}</span></p>
          <div v-if="viewRows.length" class="ql-rows">
            <div v-for="row in viewRows" :key="row.name">
              <b>{{ row.name }}<i v-if="row.rule" class="ql-rule">{{ row.rule }}</i></b>
              <span :class="row.a.tone">{{ row.a.text }}<small v-if="row.aaaa.text && row.state !== 'pending'" :class="row.aaaa.tone">{{ row.aaaa.text }}</small></span>
              <i>{{ row.elapsed }}</i>
            </div>
          </div>
          <p class="ed-hint">每个上游都直接问一次，不用缓存。</p>
        </section>
      </div>
    </UiSheet>
  </div>
</template>
