import { ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useConfirm } from './useConfirm'

/** 一页同时只开一个编辑栏；没点「完成」就关掉、换别的或离开，都先问一句。 */
export function useEditing() {
  const confirm = useConfirm()
  /** 正在改哪一项，空的就是没开。 */
  const key = ref('')
  /** 每次打开都换一个新的编辑栏。 */
  const opened = ref(0)
  const editor = ref<{ dirty: boolean }>()

  const leave = async () => !editor.value?.dirty || confirm.ask({
    title: '放弃没填完的修改？', body: '还没点「完成」，现在离开就不会写进配置。', confirmLabel: '放弃', cancelLabel: '继续编辑', destructive: true,
  })
  onBeforeRouteLeave(leave)

  async function edit(next: string): Promise<void> {
    if (next === key.value || !(await leave())) return
    key.value = next
    opened.value += 1
  }

  watch(key, () => document.querySelector('.cf-row.on')?.scrollIntoView({ block: 'nearest' }), { flush: 'post' })
  return { key, opened, editor, edit }
}

export type Editing = ReturnType<typeof useEditing>
