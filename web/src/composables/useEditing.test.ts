import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { useEditing, editingLeaveRequest, type Editing } from './useEditing'
import { useConfirm } from './useConfirm'

describe('useEditing 的离开文案', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('不传 options 时和原来一字不差', () => {
    expect(editingLeaveRequest()).toEqual({
      title: '放弃没填完的修改？',
      body: '还没点「完成」，现在离开就不会写进配置。',
      confirmLabel: '放弃',
      cancelLabel: '继续编辑',
      destructive: true,
    })
  })

  it('Geo 这类可以换成「保存」和别的说明', () => {
    expect(editingLeaveRequest({ leaveBody: '还没保存来源。', leaveTitle: '放弃修改？', leaveConfirmLabel: '放弃修改' })).toMatchObject({
      title: '放弃修改？',
      body: '还没保存来源。',
      confirmLabel: '放弃修改',
      cancelLabel: '继续编辑',
    })
  })

  it('dirty 的编辑换一项时弹的就是自定义的那段', async () => {
    vi.stubGlobal('document', { querySelector: () => null })
    const scope = effectScope()
    const editing = scope.run(() => useEditing({ leaveBody: '还没保存来源。' })) as Editing
    await editing.edit('one')
    editing.editor.value = { dirty: true }

    const pending = editing.edit('two')
    await Promise.resolve()
    const confirm = useConfirm()
    expect(confirm.pending.value?.body).toBe('还没保存来源。')
    confirm.settle(true)
    await pending
    expect(editing.key.value).toBe('two')
    scope.stop()
  })
})
