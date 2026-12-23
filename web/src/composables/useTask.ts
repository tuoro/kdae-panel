import { computed, shallowRef, watch } from 'vue'
import { APIError, getJSON, POLL_TIMEOUT_MS, postJSON } from '../api/client'
import type { InstallJob } from '../types/api'
import { jobBusy } from '../utils/job'
import { useJobPolling } from './useJobPolling'

/** 一份状态和它的后台任务：读状态、发起任务、轮询到结束。dae 版本和 Geo 数据共用。 */
export function useTask<T extends { job?: InstallJob }>(url: string, settled: () => void) {
  const data = shallowRef<T>()
  /** 任务进行中状态会来回变，页面停在开始前的样子，结束了再换。 */
  const held = shallowRef<T>()
  const loadError = shallowRef<Error>()
  const startError = shallowRef('')
  const busy = computed(() => jobBusy(data.value?.job))

  async function load(signal?: AbortSignal): Promise<void> {
    try {
      data.value = await getJSON<T>(url, signal && { signal, timeoutMs: POLL_TIMEOUT_MS })
      loadError.value = undefined
    } catch (error) {
      if (!signal?.aborted) loadError.value = error as Error
    }
  }

  const polling = useJobPolling({ refresh: load, phase: () => data.value?.job?.phase, onSettled: settled })
  watch(busy, (running) => { if (running) polling.start() })
  watch(data, (next) => { if (!held.value || !busy.value) held.value = next }, { flush: 'sync' })

  async function start(path: string, payload?: unknown): Promise<void> {
    startError.value = ''
    try {
      const { job } = await postJSON<{ job: InstallJob }>(path, payload)
      data.value = { ...data.value!, job }
    } catch (error) {
      startError.value = (error as Error).message
      // 别处已经在跑一个任务：读回来接着显示它。
      if (error instanceof APIError && error.status === 409) await load()
    }
  }

  return { data, held, loadError, startError, busy, load, start }
}
