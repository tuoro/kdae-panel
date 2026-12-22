import { getCurrentInstance, onBeforeUnmount } from 'vue'

interface JobPollingOptions {
  /** 拉一次最新状态。结果由调用方写进自己的 ref，这里只负责节奏。 */
  refresh: (signal: AbortSignal) => Promise<void>
  /** 读取当前任务阶段；undefined 表示还没有任务。 */
  phase: () => string | undefined
  /** 任务离开进行中状态、且阶段确实变化了时回调一次。 */
  onSettled: (phase: string | undefined) => void
  intervalMs?: number
}

/**
 * 后台任务（安装 dae、更新 geo）耗时以分钟计，进度靠轮询而不是把请求挂着。
 * 三处必须防住：组件已卸载后才触发、上一次请求还没回来就发下一次、
 * 以及乱序响应把已结束的任务复活。这些防护在每个轮询点都一模一样，
 * 所以收拢在这里。
 */
export function useJobPolling(options: JobPollingOptions) {
  const intervalMs = options.intervalMs ?? 2000
  let timer: ReturnType<typeof setInterval> | undefined
  let disposed = false
  let inFlight = false
  let controller: AbortController | undefined

  function stop() {
    if (timer !== undefined) {
      clearInterval(timer)
      timer = undefined
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisible)
    }
  }

  async function poll() {
    if (disposed || inFlight) return
    inFlight = true
    const current = new AbortController()
    controller = current
    try {
      const previous = options.phase()
      await options.refresh(current.signal)
      if (disposed || current.signal.aborted) return
      const phase = options.phase()
      if (phase !== 'downloading' && phase !== 'applying') {
        stop()
        if (previous && previous !== phase) options.onSettled(phase)
      }
    } catch {
      // 刷新失败由调用方展示；下一次轮询继续尝试，不能把轮询卡死。
    } finally {
      if (controller === current) {
        controller = undefined
        inFlight = false
      }
    }
  }

  function onVisible() {
    if (typeof document === 'undefined' || document.visibilityState !== 'visible' || !controller) return
    // 切回前台时丢掉卡住的旧请求，立刻重新轮询。
    const previous = controller
    controller = undefined
    inFlight = false
    previous.abort()
    void poll()
  }

  function start() {
    stop()
    if (disposed) return
    timer = setInterval(() => { void poll() }, intervalMs)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisible)
    }
  }

  function dispose() {
    disposed = true
    stop()
    if (controller) {
      const current = controller
      controller = undefined
      inFlight = false
      current.abort()
    }
  }

  // 测试在组件之外调用本 composable，此时没有实例可挂生命周期，
  // 由测试自己调 dispose()。
  if (getCurrentInstance()) onBeforeUnmount(dispose)

  return { start, stop, dispose }
}
