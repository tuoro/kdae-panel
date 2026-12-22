import { getCurrentInstance, onBeforeUnmount } from 'vue'

export interface VisiblePollingOptions {
  /** 拉一次最新数据。错误由 refresh 自己处理，这里只负责节奏和取消。 */
  refresh: (signal: AbortSignal) => Promise<void>
  intervalMs: number
}

/**
 * 页面可见才轮询：同一时刻只允许一个请求，取消后旧响应也不能再写回。
 * 定时器、visibilitychange 与组件卸载都由这里统一收口。
 */
export function useVisiblePolling(options: VisiblePollingOptions) {
  let current: AbortController | undefined
  let timer: ReturnType<typeof setInterval> | undefined

  async function poll(): Promise<void> {
    if (current) return
    const own = new AbortController()
    current = own
    try {
      await options.refresh(own.signal)
    } finally {
      // 已被 cancel 或新请求取代时，不能清掉别人的 current。
      if (current === own) current = undefined
    }
  }

  function cancel(): void {
    const old = current
    current = undefined
    old?.abort()
  }

  function kick(): void {
    void poll().catch(() => {
      // 错误展示由 refresh 负责；自动触发时没人 await，不能留下未处理的拒绝。
    })
  }

  function onVisibility(): void {
    if (document.visibilityState !== 'visible') return
    cancel()
    kick()
  }

  function start(): void {
    if (timer !== undefined) return
    timer = globalThis.setInterval(() => {
      if (document.visibilityState === 'visible') kick()
    }, options.intervalMs)
    document.addEventListener('visibilitychange', onVisibility)
    kick()
  }

  function stop(): void {
    globalThis.clearInterval(timer)
    timer = undefined
    document.removeEventListener('visibilitychange', onVisibility)
    cancel()
  }

  // 测试在组件之外调用本 composable，此时没有实例可挂生命周期，由测试自己调 stop()。
  if (getCurrentInstance()) onBeforeUnmount(stop)

  return { start, stop, poll, cancel }
}
