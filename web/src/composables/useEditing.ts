import { ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useConfirm, type ConfirmRequest } from './useConfirm'

/** 离开确认的文案可以换：Geo 这类写来源的编辑不属于「写进配置」。 */
export interface EditingOptions {
  leaveTitle?: string
  leaveBody?: string
  leaveConfirmLabel?: string
  leaveCancelLabel?: string
}

/** 未传 options 时保持原来的确认框文字。 */
export function editingLeaveRequest(options: EditingOptions = {}): ConfirmRequest {
  return {
    title: options.leaveTitle ?? '放弃没填完的修改？',
    body: options.leaveBody ?? '还没点「完成」，现在离开就不会写进配置。',
    confirmLabel: options.leaveConfirmLabel ?? '放弃',
    cancelLabel: options.leaveCancelLabel ?? '继续编辑',
    destructive: true,
  }
}

/** 一页同时只开一个编辑栏；没点「完成」就关掉、换别的或离开，都先问一句。 */
export function useEditing(options: EditingOptions = {}) {
  const confirm = useConfirm()
  /** 正在改哪一项，空的就是没开。 */
  const key = ref('')
  /** 每次打开都换一个新的编辑栏。 */
  const opened = ref(0)
  /** abort：正在下载的先停下，不然问到一半就写进去了。 */
  const editor = ref<{ dirty: boolean; abort?: () => void }>()

  async function leave(): Promise<boolean> {
    editor.value?.abort?.()
    return !editor.value?.dirty || confirm.ask(editingLeaveRequest(options))
  }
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
