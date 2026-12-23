import { computed, getCurrentInstance, inject, onBeforeUnmount, shallowRef, type InjectionKey, type ShallowRef } from 'vue'
import { APIError, getJSON, POLL_TIMEOUT_MS, postJSON, putJSON } from '../api/client'
import type { InstallJob, PanelUpdatePayload, PanelUpdateStatus } from '../types/api'
import { jobBusy, jobFailed } from '../utils/job'
import { panelUpdateView } from '../utils/panelUpdate'
import { useConfirm } from './useConfirm'

const URL = '/api/v1/panel/update'
const INTERVAL_MS = 2_000
/** 下载多久都等；停在重启这一步超过两分钟就不等了。 */
const RESTART_MS = 120_000

/** 外框、概览和设置页共用的面板更新：外框读一次，更新要等面板自己换成新版本回来。 */
export function usePanelUpdate() {
  const confirm = useConfirm()
  const payload = shallowRef<PanelUpdatePayload>()
  const reading = shallowRef(false)
  const error = shallowRef('')
  const channelError = shallowRef('')
  const stopped = shallowRef('')
  /** 更新走到哪一步，空的就是没在更新。 */
  const step = shallowRef<'' | 'downloading' | 'restarting'>('')
  const view = computed(() => panelUpdateView(payload.value, error.value))
  const failure = computed(() => {
    const job = payload.value?.job
    return stopped.value || (jobFailed(job) && job?.ref === view.value.version ? job?.error || '未知原因' : '')
  })
  let alive = true
  if (getCurrentInstance()) onBeforeUnmount(() => { alive = false })

  async function read(request: () => Promise<PanelUpdatePayload>, failed: ShallowRef<string> = error): Promise<void> {
    reading.value = true
    failed.value = ''
    try {
      payload.value = await request()
      error.value = ''
    } catch (caught) {
      failed.value = (caught as Error).message
    } finally {
      reading.value = false
    }
    // 刷新页面或者别处点的更新，也接着显示。
    const job = payload.value?.job
    if (jobBusy(job) && !step.value) void follow(job!.ref!)
  }
  const load = () => read(() => getJSON(URL))
  const check = () => read(() => postJSON(`${URL}/check`))
  const setChannel = (channel: PanelUpdateStatus['channel']) => read(async () => {
    await putJSON(`${URL}/preference`, { channel })
    return postJSON(`${URL}/check`)
  }, channelError)

  async function update(): Promise<void> {
    const { version } = view.value
    const accepted = version && await confirm.ask({
      title: `更新面板到 ${version}`, body: '下载并校验后重启面板，这一页会断开几秒，dae 和代理不受影响。', confirmLabel: '更新',
    })
    if (!accepted) return
    stopped.value = ''
    try {
      const { job } = await postJSON<{ job: InstallJob }>(URL, { version })
      payload.value = { ...payload.value!, job }
      void follow(version)
    } catch (caught) {
      stopped.value = (caught as Error).message
      // 别处已经在更新：读回来接着显示它。
      if (caught instanceof APIError && caught.status === 409) await load()
    }
  }

  async function follow(version: string): Promise<void> {
    const ask = <T>(url: string) => getJSON<T>(url, { timeoutMs: POLL_TIMEOUT_MS }).catch(() => undefined)
    stopped.value = ''
    step.value = 'downloading'
    let since = Date.now()
    while (Date.now() - since < RESTART_MS) {
      await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS))
      const [health, next] = await Promise.all([ask<{ version: string }>('/api/v1/health'), ask<PanelUpdatePayload>(URL)])
      if (!alive) return
      if (health?.version === version) return window.location.reload()
      if (next) payload.value = next
      if (jobFailed(next?.job)) {
        step.value = ''
        return
      }
      step.value = next?.job?.phase === 'downloading' ? 'downloading' : 'restarting'
      if (step.value === 'downloading') since = Date.now()
    }
    step.value = ''
    stopped.value = '等了两分钟还没有换成新版本，请刷新页面看看'
  }

  return { payload, reading, error, channelError, step, view, failure, load, check, setChannel, update }
}

export const panelUpdateKey: InjectionKey<ReturnType<typeof usePanelUpdate>> = Symbol('panelUpdate')
export const injectPanelUpdate = () => inject(panelUpdateKey)!
