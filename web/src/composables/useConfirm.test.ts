import { describe, expect, it } from 'vitest'
import { useConfirm } from './useConfirm'

describe('useConfirm 的 body', () => {
  it('两段说明按数组原样保存，确认后 resolve(true)', async () => {
    const confirm = useConfirm()
    const answer = confirm.ask({ title: '更新到 dd083f8', body: ['第一段', '第二段'], confirmLabel: '更新' })
    expect(confirm.pending.value?.body).toEqual(['第一段', '第二段'])
    confirm.settle(true)
    await expect(answer).resolves.toBe(true)
    expect(confirm.pending.value).toBeNull()
  })

  it('原有的字符串 body 调用不受影响', async () => {
    const confirm = useConfirm()
    const answer = confirm.ask({ title: '取消？', body: '还没点「完成」。', confirmLabel: '放弃' })
    expect(confirm.pending.value?.body).toBe('还没点「完成」。')
    confirm.settle(false)
    await expect(answer).resolves.toBe(false)
  })

  it('同一时刻只有一个待答，后来的立刻拿到 false', async () => {
    const confirm = useConfirm()
    const first = confirm.ask({ title: 'a', body: 'x', confirmLabel: '好' })
    const second = await confirm.ask({ title: 'b', body: 'y', confirmLabel: '好' })
    expect(second).toBe(false)
    confirm.settle(true)
    await expect(first).resolves.toBe(true)
  })
})
