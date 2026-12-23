import { computed, getCurrentInstance, onBeforeUnmount, ref, shallowRef } from 'vue'
import { APIError, deleteJSON, getJSON, POLL_TIMEOUT_MS, postJSON, putJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { DaeGroup, DaeGroupsResponse, DaeNode, DaeProbeResponse, DaeSubscription } from '../types/api'
import { applyProbeResults, mergeHealthNodes } from '../utils/nodeGroups'
import { useVisiblePolling } from './useVisiblePolling'

const POLL_INTERVAL_MS = 10_000
const PROBE_BATCH_SIZE = 8
const PROBE_CONCURRENCY = 4

export interface NodeGroupFailure {
  code: string
  message: string
}

export interface ProbeState {
  running: boolean
  done: number
  total: number
}

function errorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : '请求失败，请稍后重试'
}

export function useNodeGroups() {
  const groups = shallowRef<DaeGroup[]>([])
  const nodesById = shallowRef<Map<string, DaeNode>>(new Map())
  const nodes = computed(() => [...nodesById.value.values()])
  const subscriptions = shallowRef<DaeSubscription[]>([])
  const probeStates = shallowRef<Record<string, ProbeState>>({})
  const groupErrors = shallowRef<Record<string, string>>({})
  const loaded = ref(false)
  const failure = shallowRef<NodeGroupFailure | null>(null)
  const notice = ref('')
  const actionPending = ref(false)
  const probeControllers = new Map<string, AbortController>()

  async function fetchGroups(signal: AbortSignal): Promise<void> {
    try {
      const data = await getJSON<DaeGroupsResponse>('/api/v1/dae/groups', { signal, timeoutMs: POLL_TIMEOUT_MS })
      if (signal.aborted) return
      nodesById.value = mergeHealthNodes(nodesById.value, data.nodes ?? [])
      groups.value = data.groups ?? []
      subscriptions.value = data.subscriptions ?? []
      loaded.value = true
      failure.value = null
      notice.value = ''
    } catch (caught) {
      if (signal.aborted) return
      const message = errorMessage(caught)
      if (!loaded.value) {
        failure.value = { code: caught instanceof APIError ? caught.code : '', message }
      } else {
        notice.value = message
      }
    }
  }

  const polling = useVisiblePolling({ refresh: fetchGroups, intervalMs: POLL_INTERVAL_MS })

  function setProbeState(groupID: string, patch: Partial<ProbeState>): void {
    const current = probeStates.value[groupID] ?? { running: false, done: 0, total: 0 }
    probeStates.value = { ...probeStates.value, [groupID]: { ...current, ...patch } }
  }

  function stop(): void {
    polling.stop()
    for (const controller of probeControllers.values()) controller.abort()
  }

  /** 丢掉在途的读取再读一次：动作之前发出的旧响应不能盖住动作的结果。 */
  async function reload(): Promise<void> {
    polling.cancel()
    await polling.poll()
  }

  function clearGroupError(groupID: string): void {
    if (!(groupID in groupErrors.value)) return
    const next = { ...groupErrors.value }
    delete next[groupID]
    groupErrors.value = next
  }

  function setGroupError(groupID: string, message: string): void {
    groupErrors.value = { ...groupErrors.value, [groupID]: message }
  }

  /** 成功失败都重读：超时的请求也可能已经生效。 */
  async function mutate(groupID: string, action: (path: string) => Promise<void>): Promise<void> {
    if (actionPending.value) return
    actionPending.value = true
    clearGroupError(groupID)
    try {
      await action(`/api/v1/dae/groups/${encodeURIComponent(groupID)}/selection`)
    } catch (caught) {
      setGroupError(groupID, errorMessage(caught))
    }
    await reload()
    actionPending.value = false
  }

  const selectNode = (groupID: string, nodeID: string) =>
    mutate(groupID, (path) => putJSON<void>(path, { member: nodeID }))
  const unpinGroup = (groupID: string) => mutate(groupID, (path) => deleteJSON<void>(path))

  async function probeGroup(groupID: string, memberIDs: readonly string[]): Promise<void> {
    if (probeControllers.has(groupID) || memberIDs.length === 0) return
    clearGroupError(groupID)
    const controller = new AbortController()
    probeControllers.set(groupID, controller)
    const total = memberIDs.length
    setProbeState(groupID, { running: true, done: 0, total })

    const batches: string[][] = []
    for (let index = 0; index < memberIDs.length; index += PROBE_BATCH_SIZE) {
      batches.push(memberIDs.slice(index, index + PROBE_BATCH_SIZE))
    }
    let next = 0
    let done = 0
    let failed = false

    async function worker(): Promise<void> {
      while (!failed && !controller.signal.aborted) {
        const index = next
        next += 1
        const batch = batches[index]
        if (!batch) return
        try {
          const response = await postJSON<DaeProbeResponse>(
            `/api/v1/dae/groups/${encodeURIComponent(groupID)}/probe`,
            { members: batch },
            { signal: controller.signal, timeoutMs: SLOW_POLL_TIMEOUT_MS },
          )
          if (controller.signal.aborted) return
          done += batch.length
          nodesById.value = applyProbeResults(nodesById.value, response.results)
          setProbeState(groupID, { done })
        } catch (caught) {
          if (controller.signal.aborted) return
          if (!failed) {
            failed = true
            setGroupError(groupID, errorMessage(caught))
          }
        }
      }
    }

    const workers = Array.from(
      { length: Math.min(PROBE_CONCURRENCY, batches.length) },
      () => worker(),
    )
    await Promise.all(workers)
    probeControllers.delete(groupID)
    setProbeState(groupID, { running: false, done })
  }

  if (getCurrentInstance()) onBeforeUnmount(stop)

  return {
    groups,
    nodes,
    nodesById,
    subscriptions,
    probeStates,
    groupErrors,
    loaded,
    failure,
    notice,
    actionPending,
    start: polling.start,
    stop,
    reload,
    selectNode,
    unpinGroup,
    probeGroup,
  }
}
