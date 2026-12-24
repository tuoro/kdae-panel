import { nextTick, ref, watch } from 'vue'

export interface ListNavigationOptions<T extends { id: string }> {
  rows: () => readonly T[]
  selectedId: () => string | undefined
  atTop: { value: boolean }
  onSelect: (row: T) => void
  onLoadMore: () => void
}

/** 连接和 DNS 日志两张列表共用的滚动、加载更多、上下键和关闭详情后的焦点。 */
export function useListNavigation<T extends { id: string }>(options: ListNavigationOptions<T>) {
  const list = ref<HTMLDivElement | null>(null)

  function onScroll(): void {
    const el = list.value
    if (!el) return
    options.atTop.value = el.scrollTop <= 4
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 400) options.onLoadMore()
  }

  watch(options.atTop, (top) => {
    if (top && list.value) list.value.scrollTop = 0
  })

  // 关掉详情后，焦点回到刚才那一行。
  watch(options.selectedId, (id, previous) => {
    if (!id && previous) list.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(previous)}"]`)?.focus({ preventScroll: true })
  })

  function move(index: number, delta: number): void {
    const next = options.rows()[index + delta]
    if (!next) return
    options.onSelect(next)
    void nextTick(() => {
      const buttons = list.value?.querySelectorAll<HTMLButtonElement>('.cn-row')
      buttons?.[index + delta]?.focus()
    })
  }

  return { list, onScroll, move }
}
