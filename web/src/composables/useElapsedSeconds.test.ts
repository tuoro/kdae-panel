import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { elapsedSeconds, useElapsedSeconds } from './useElapsedSeconds'

describe('elapsedSeconds', () => {
  it('整秒向下取，时钟倒退不出现负数', () => {
    expect(elapsedSeconds(1000, 1000)).toBe(0)
    expect(elapsedSeconds(1000, 1999)).toBe(0)
    expect(elapsedSeconds(1000, 2000)).toBe(1)
    expect(elapsedSeconds(5000, 1000)).toBe(0)
  })
})

describe('useElapsedSeconds', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('每秒走一次；startedAt 变 undefined 就停', async () => {
    const startedAt = ref<number | undefined>(Date.now())
    const scope = effectScope()
    const seconds = scope.run(() => useElapsedSeconds(() => startedAt.value))!

    expect(seconds.value).toBe(0)
    vi.advanceTimersByTime(1000)
    expect(seconds.value).toBe(1)
    vi.advanceTimersByTime(2000)
    expect(seconds.value).toBe(3)

    startedAt.value = undefined
    await nextTick()
    expect(seconds.value).toBeUndefined()
    vi.advanceTimersByTime(5000)
    expect(seconds.value).toBeUndefined()
    scope.stop()
  })

  it('作用域销毁后计时器不再更新', () => {
    const startedAt = ref<number | undefined>(Date.now())
    const scope = effectScope()
    const seconds = scope.run(() => useElapsedSeconds(() => startedAt.value))!
    vi.advanceTimersByTime(1000)
    expect(seconds.value).toBe(1)
    scope.stop()
    vi.advanceTimersByTime(5000)
    expect(seconds.value).toBe(1)
  })

  it('一开始没给 startedAt 就不计时，后来给了才开始', async () => {
    const startedAt = ref<number | undefined>()
    const scope = effectScope()
    const seconds = scope.run(() => useElapsedSeconds(() => startedAt.value))!
    expect(seconds.value).toBeUndefined()
    vi.advanceTimersByTime(3000)
    expect(seconds.value).toBeUndefined()

    startedAt.value = Date.now()
    await nextTick()
    expect(seconds.value).toBe(0)
    vi.advanceTimersByTime(1000)
    expect(seconds.value).toBe(1)
    scope.stop()
  })
})
