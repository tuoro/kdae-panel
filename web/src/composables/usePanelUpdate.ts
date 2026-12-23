import { getCurrentInstance, inject, onBeforeUnmount, onMounted, ref, type InjectionKey } from 'vue'
import { getJSON, POLL_TIMEOUT_MS, postJSON, putJSON } from '../api/client'
import type { InstallJob, PanelUpdateCheck, PanelUpdatePayload, PanelUpdateStatus } from '../types/api'
import { useConfirm } from './useConfirm'

/** 面板更新要等自己重启回来：健康接口报出目标版本才算成功，和 dae/Geo 的任务轮询不同。 */
export const PANEL_RESTART_TIMEOUT_MS = 120_000
export const PANEL_RESTART_INTERVAL_MS = 2_000

export type PanelCheckOutcome =
  | { kind: 'available'; version: string } | { kind: 'latest' } | { kind: 'failed'; reason: string }
  | { kind: 'dev' } | { kind: 'disabled' } | { kind: 'unknown' }

export type PanelUpdateRun =
  | { kind: 'idle' } | { kind: 'downloading' } | { kind: 'restarting' }
  | { kind: 'failed'; reason: string } | { kind: 'timeout' }

const releaseVersion = /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/
const prereleaseVersion = /^v?\d+\.\d+\.\d+-/

export function isPrereleaseVersion(version?: string): boolean {
  return !!version && prereleaseVersion.test(version)
}

/** 把版本检查结果归类；没有 latest 时还要分清是开发构建还是检查被关掉了。 */
export function panelCheckOutcome(check?: PanelUpdateCheck): PanelCheckOutcome {
  if (!check) return { kind: 'unknown' }
  if (check.error) return { kind: 'failed', reason: check.error }
  if (check.latest) return check.updateAvailable ? { kind: 'available', version: check.latest } : { kind: 'latest' }
  // 开发构建没有可比的版本号，后端不联网也不给 latest；关掉检查时同样没有 latest。
  return releaseVersion.test(check.current) ? { kind: 'disabled' } : { kind: 'dev' }
}

/** 空串表示能在网页上更新；否则是原因，照实显示。 */
export function panelUpdateBlocked(status?: PanelUpdateStatus): string {
  if (!status) return '当前部署不能在网页上更新面板。'
  if (!status.enabled) return '安装时的配置关掉了网页更新，请在主机上更新。'
  if (!status.updatable) return status.problem || '当前部署不能在网页上更新面板。'
  return ''
}

export function panelReleaseUrl(version: string): string {
  return `https://github.com/tuoro/kdae-panel/releases/tag/${encodeURIComponent(version)}`
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : '请求失败，请稍后重试'
}

/** 外框、概览和设置页共用这一份状态：只有外壳加载一次，三个地方读到的都是它。 */
export function usePanelUpdate() {
  const confirm = useConfirm()
  const payload = ref<PanelUpdatePayload>()
  const loading = ref(false)
  const loadError = ref('')
  const checking = ref(false)
  const checkError = ref('')
  const channelSaving = ref(false)
  const channelError = ref('')
  const run = ref<PanelUpdateRun>({ kind: 'idle' })
  let waitTicket = 0
  let waitTimer: ReturnType<typeof setTimeout> | undefined

  async function load(): Promise<void> {
    if (loading.value) return
    loading.value = true
    try {
      payload.value = await getJSON<PanelUpdatePayload>('/api/v1/panel/update', { timeoutMs: POLL_TIMEOUT_MS })
      loadError.value = ''
      checkError.value = ''
    } catch (error) {
      loadError.value = messageOf(error)
    } finally {
      loading.value = false
    }
  }

  async function check(): Promise<void> {
    if (checking.value) return
    checking.value = true
    checkError.value = ''
    try {
      payload.value = await postJSON<PanelUpdatePayload>('/api/v1/panel/update/check')
      loadError.value = ''
    } catch (error) {
      checkError.value = messageOf(error)
    } finally {
      checking.value = false
    }
  }

  async function setChannel(channel: PanelUpdateStatus['channel']): Promise<void> {
    const status = payload.value?.status
    if (!status || status.channel === channel || channelSaving.value) return
    channelSaving.value = true
    channelError.value = ''
    try {
      const result = await putJSON<{ status: PanelUpdateStatus }>('/api/v1/panel/update/preference', { channel })
      if (payload.value) payload.value.status = result.status
      await check()
    } catch (error) {
      channelError.value = messageOf(error)
    } finally {
      channelSaving.value = false
    }
  }

  async function confirmUpdate(): Promise<void> {
    const outcome = panelCheckOutcome(payload.value?.check)
    if (outcome.kind !== 'available' || panelUpdateBlocked(payload.value?.status)) return
    const accepted = await confirm.ask({
      title: `更新面板到 ${outcome.version}`,
      body: '下载并校验后重启面板，这一页会断开几秒，dae 和代理不受影响。',
      confirmLabel: '更新',
    })
    if (accepted) void startUpdate()
  }

  async function startUpdate(): Promise<void> {
    if (run.value.kind === 'downloading' || run.value.kind === 'restarting') return
    const outcome = panelCheckOutcome(payload.value?.check)
    if (outcome.kind !== 'available' || panelUpdateBlocked(payload.value?.status)) return
    run.value = { kind: 'downloading' }
    try {
      const { job } = await postJSON<{ job: InstallJob }>('/api/v1/panel/update', { version: outcome.version })
      if (payload.value) payload.value.job = job
    } catch (error) {
      run.value = { kind: 'failed', reason: messageOf(error) }
      return
    }
    void waitForRestart(outcome.version)
  }

  async function waitForRestart(version: string): Promise<void> {
    const ticket = ++waitTicket
    const alive = () => ticket === waitTicket
    const deadline = Date.now() + PANEL_RESTART_TIMEOUT_MS
    while (alive() && Date.now() < deadline) {
      await new Promise<void>((resolve) => { waitTimer = setTimeout(resolve, PANEL_RESTART_INTERVAL_MS) })
      waitTimer = undefined
      if (!alive() || Date.now() >= deadline) break
      try {
        const health = await getJSON<{ version: string }>('/api/v1/health', { timeoutMs: POLL_TIMEOUT_MS })
        if (!alive()) return
        if (health.version === version) {
          window.location.reload()
          return
        }
      } catch {
        // 面板还在重启，没回来就继续等。
      }
      if (!alive()) return
      try {
        const next = await getJSON<PanelUpdatePayload>('/api/v1/panel/update', { timeoutMs: POLL_TIMEOUT_MS })
        if (!alive()) return
        payload.value = next
        if (next.job?.phase === 'failed') {
          run.value = { kind: 'failed', reason: next.job.error || '未知原因' }
          return
        }
        run.value = next.job?.phase === 'downloading' ? { kind: 'downloading' } : { kind: 'restarting' }
      } catch {
        run.value = { kind: 'restarting' }
      }
    }
    if (alive()) run.value = { kind: 'timeout' }
  }

  function stop(): void {
    waitTicket += 1
    if (waitTimer !== undefined) clearTimeout(waitTimer)
    waitTimer = undefined
  }

  if (getCurrentInstance()) {
    onMounted(() => { void load() })
    onBeforeUnmount(stop)
  }

  return { payload, loading, loadError, checking, checkError, channelSaving, channelError, run, load, check, setChannel, confirmUpdate, startUpdate, stop }
}

export type PanelUpdate = ReturnType<typeof usePanelUpdate>

export const panelUpdateKey: InjectionKey<PanelUpdate> = Symbol('panelUpdate')

export function injectPanelUpdate(): PanelUpdate {
  const update = inject(panelUpdateKey)
  if (!update) throw new Error('面板更新只能在外壳里使用')
  return update
}
