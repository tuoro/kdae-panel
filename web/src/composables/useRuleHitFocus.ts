import { nextTick, watch, type ComputedRef, type Ref } from 'vue'

/** 新结果来了才清掉挡住命中行的筛选并滚过去；用户输入搜索词时不动。 */
export function useRuleHitFocus(
  result: Ref<unknown>,
  highlight: ComputedRef<number | null>,
  shown: ComputedRef<readonly { index: number }[]>,
  clearFilters: () => void,
) {
  watch(result, async () => {
    const index = highlight.value
    if (index == null) return
    if (index >= 0 && !shown.value.some((row) => row.index === index)) clearFilters()
    await nextTick()
    if (typeof document !== 'undefined') document.querySelector('.cf-row.hit')?.scrollIntoView({ block: 'nearest' })
  }, { flush: 'post' })
}
