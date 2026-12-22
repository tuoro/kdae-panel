<script setup lang="ts">
// 来源仓库：tuoro/kixdns-panel（UiNumber.vue）；GPL-3.0。
import { computed, ref, watch } from 'vue'
import { diffDigits, rollsUp } from '../../ui/digits'

// 数字：值变了只有变了的那几位滚动，变大往上、变小往下；第一次显示和值没变时一位都不动。
// 调用方负责格式化（千分位、单位），这里只按显示出来的字符比较。
// A number whose changed positions roll when the value changes, up as it grows and down as it shrinks; nothing
// moves on first render or when the value is unchanged. Callers format the value (grouping, units); this compares
// the rendered characters only.
const props = defineProps<{ value: string }>()
const cells = ref(diffDigits(null, props.value))
const up = ref(true)
// 第一次显示之后长出来的位（999 → 1,000 左边多的那位）才滚进来 / Only positions that appear after the first render (the new left one in 999 → 1,000) roll in
const updated = ref(false)
watch(() => props.value, (next, previous) => {
  cells.value = diffDigits(previous, next)
  up.value = rollsUp(previous, next)
  updated.value = true
})
// 变了的几位从左到右排号，每位晚一步 / The changed positions are numbered left to right, each one step later
const steps = computed(() => {
  let step = 0
  return cells.value.map((cell) => (cell.changed ? step++ : 0))
})
</script>

<template>
  <!-- 每一位按离右边的距离认：位数变了，没变的个位十位还是同一格 / Each position is keyed by its distance from the right, so the units and tens keep their cells when the length changes -->
  <span class="ui-num" :data-roll="up ? 'up' : 'down'" :aria-label="value"><span v-for="(cell, index) in cells" :key="cells.length - index" class="ui-num__digit"
    :style="{ '--step': steps[index] }" aria-hidden="true"><Transition name="ui-num" :appear="updated"><span :key="cell.char" class="ui-num__char">{{ cell.char }}</span></Transition></span></span>
</template>
