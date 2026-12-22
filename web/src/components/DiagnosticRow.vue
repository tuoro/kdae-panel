<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight } from '@lucide/vue'
import type { DiagnosticItem } from '../types/api'

const props = defineProps<{ item: DiagnosticItem }>()
const DETAIL_PREVIEW = 6
const showAll = ref(false)
const openable = computed(() => Boolean(props.item.details?.length || props.item.suggestion))
const defaultOpen = computed(() => props.item.level !== 'ok')
const levelLabel = computed(() => ({ error: '故障', warning: '注意', unknown: '未知', ok: '' })[props.item.level])
const dotClass = computed(() => ({ error: 'ui-dot--err', warning: 'ui-dot--warn', unknown: 'ui-dot--off', ok: 'ui-dot--ok' })[props.item.level])
const visibleDetails = computed(() => {
  const details = props.item.details ?? []
  return details.length <= DETAIL_PREVIEW || showAll.value ? details : details.slice(0, DETAIL_PREVIEW)
})
const hiddenCount = computed(() => {
  const total = props.item.details?.length ?? 0
  return showAll.value ? 0 : Math.max(0, total - DETAIL_PREVIEW)
})
</script>

<template>
  <details v-if="openable" class="ui-expand diag-row" :class="`diag-row--${item.level}`" :open="defaultOpen">
    <summary class="diag-row__summary">
      <i class="ui-dot" :class="dotClass" aria-hidden="true" />
      <strong>{{ item.title }}</strong>
      <span v-if="levelLabel" class="diag-tag" :class="`diag-tag--${item.level}`">{{ levelLabel }}</span>
      <ChevronRight class="diag-chevron" :size="14" aria-hidden="true" />
    </summary>
    <div class="diag-row__body">
      <p class="diag-summary">{{ item.summary }}</p>
      <ul v-if="item.details?.length" class="diag-details">
        <li v-for="(detail, index) in visibleDetails" :key="index">{{ detail }}</li>
      </ul>
      <button v-if="hiddenCount" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="showAll = true">展开全部 {{ item.details?.length }} 条</button>
      <button v-else-if="(item.details?.length ?? 0) > DETAIL_PREVIEW" class="ui-btn ui-btn--text ui-btn--sm ui-btn--inline diag-more" type="button" @click="showAll = false">收起</button>
      <p v-if="item.suggestion" class="diag-suggestion"><span>建议</span>{{ item.suggestion }}</p>
    </div>
  </details>
  <div v-else class="diag-row diag-row--static" :class="`diag-row--${item.level}`">
    <div class="diag-row__summary">
      <i class="ui-dot" :class="dotClass" aria-hidden="true" />
      <strong>{{ item.title }}</strong>
      <span v-if="levelLabel" class="diag-tag" :class="`diag-tag--${item.level}`">{{ levelLabel }}</span>
      <span class="diag-summary diag-summary--inline">{{ item.summary }}</span>
    </div>
  </div>
</template>
