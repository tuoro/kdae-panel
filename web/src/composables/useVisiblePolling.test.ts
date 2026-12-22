import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useVisiblePolling } from './useVisiblePolling'

const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve() }

describe('useVisiblePolling', () => {
  let visibility: DocumentVisibilityState = 'visible'
  let listener: (() => void) | undefined

  beforeEach(() => {
    vi.useFakeTimers()
    visibility = 'visible'
    listener = undefined
    vi.stubGlobal('document', {
      get visibilityState() { return visibility },
      addEventListener: (_name: string, fn: () => void) => { listener = fn },
      removeEventListener: (_name: string, fn: () => void) => { if (listener === fn) listener = undefined },
    })
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

  it('start 立即轮询且幂等，之后按间隔轮询', async () => {
    const refresh = vi.fn(async (_signal: AbortSignal) => {})
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    polling.start()
    expect(refresh).toHaveBeenCalledTimes(1)
    const signal = refresh.mock.calls[0]?.[0]
    expect(signal).toBeInstanceOf(AbortSignal)
    expect(signal?.aborted).toBe(false)

    await vi.advanceTimersByTimeAsync(999)
    expect(refresh).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(refresh).toHaveBeenCalledTimes(2)
    polling.stop()
  })

  it('隐藏时定时器不轮询，切回可见时立即重读', async () => {
    const refresh = vi.fn(async (_signal: AbortSignal) => {})
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    await flush()
    expect(refresh).toHaveBeenCalledTimes(1)

    visibility = 'hidden'
    listener?.()
    await vi.advanceTimersByTimeAsync(5000)
    expect(refresh).toHaveBeenCalledTimes(1)

    visibility = 'visible'
    listener?.()
    expect(refresh).toHaveBeenCalledTimes(2)
    await flush()
    polling.stop()
  })

  it('切回可见时中止在途请求并立刻重读，旧请求的 finally 不会清掉新 current', async () => {
    const signals: AbortSignal[] = []
    const releases: Array<() => void> = []
    const refresh = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<void>((resolve) => { releases.push(resolve) })
    })
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    expect(refresh).toHaveBeenCalledTimes(1)

    visibility = 'hidden'
    listener?.()
    visibility = 'visible'
    listener?.()
    expect(signals[0]?.aborted).toBe(true)
    expect(refresh).toHaveBeenCalledTimes(2)
    expect(signals[1]?.aborted).toBe(false)

    // 旧请求迟到返回也不能清掉新请求的 current，否则下一 tick 会重复发送。
    releases[0]?.()
    await flush()
    await vi.advanceTimersByTimeAsync(1000)
    expect(refresh).toHaveBeenCalledTimes(2)

    releases[1]?.()
    await flush()
    await vi.advanceTimersByTimeAsync(1000)
    expect(refresh).toHaveBeenCalledTimes(3)
    polling.stop()
  })

  it('在途时 tick 不会重复发起请求', async () => {
    let release: (() => void) | undefined
    const refresh = vi.fn((_signal: AbortSignal) => new Promise<void>((resolve) => { release = resolve }))
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    expect(refresh).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(5000)
    expect(refresh).toHaveBeenCalledTimes(1)

    release?.()
    await flush()
    await vi.advanceTimersByTimeAsync(1000)
    expect(refresh).toHaveBeenCalledTimes(2)
    polling.stop()
  })

  it('stop 取消在途信号、移除监听并不再轮询', async () => {
    const signals: AbortSignal[] = []
    const refresh = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<void>(() => {})
    })
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    polling.stop()
    expect(signals[0]?.aborted).toBe(true)
    expect(listener).toBeUndefined()

    await vi.advanceTimersByTimeAsync(5000)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('cancel 中止在途请求并清空 current，下一次 poll 可以立刻发出', async () => {
    const signals: AbortSignal[] = []
    const refresh = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<void>(() => {})
    })
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    void polling.poll()
    polling.cancel()
    expect(signals[0]?.aborted).toBe(true)
    void polling.poll()
    expect(refresh).toHaveBeenCalledTimes(2)
    polling.stop()
  })

  it('refresh 拒绝后仍可继续轮询（错误由调用方处理）', async () => {
    const refresh = vi.fn<(signal: AbortSignal) => Promise<void>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(undefined)
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    await expect(polling.poll()).rejects.toThrow('boom')
    await polling.poll()
    expect(refresh).toHaveBeenCalledTimes(2)
    polling.stop()
  })

  it('定时触发时 refresh 拒绝也不会卡住之后的轮询', async () => {
    const refresh = vi.fn<(signal: AbortSignal) => Promise<void>>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(undefined)
    const polling = useVisiblePolling({ refresh, intervalMs: 1000 })
    polling.start()
    await flush()
    expect(refresh).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1000)
    expect(refresh).toHaveBeenCalledTimes(2)
    polling.stop()
  })
})
