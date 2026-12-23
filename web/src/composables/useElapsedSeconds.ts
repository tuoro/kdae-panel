import { onScopeDispose, readonly, ref, watch, type Ref } from 'vue'

/** 从毫秒时间戳算到 now 为止已经过去的整秒数；时钟倒退也不会出现负数。 */
export function elapsedSeconds(startedAt: number, now: number): number {
  return Math.max(0, Math.floor((now - startedAt) / 1000))
}

/**
 * 每秒更新一次「已用几秒」。startedAt 变成 undefined 就停表，所在作用域销毁也停。
 * 组件只用可见文字里的秒数（aria-hidden），读屏不会被每秒念一次。
 */
export function useElapsedSeconds(startedAt: () => number | undefined): Readonly<Ref<number | undefined>> {
  const seconds = ref<number | undefined>()
  let timer: ReturnType<typeof setInterval> | undefined

  function stop(): void {
    if (timer === undefined) return
    clearInterval(timer)
    timer = undefined
  }

  function tick(): void {
    const at = startedAt()
    if (at === undefined || !Number.isFinite(at)) {
      stop()
      seconds.value = undefined
      return
    }
    seconds.value = elapsedSeconds(at, Date.now())
  }

  watch(startedAt, () => {
    stop()
    tick()
    if (startedAt() !== undefined) timer = setInterval(tick, 1000)
  }, { immediate: true, flush: 'sync' })
  onScopeDispose(stop)

  return readonly(seconds)
}
