import { getCurrentInstance, onBeforeUnmount, ref } from 'vue'
import { APIError, deleteJSON, getJSON, POLL_TIMEOUT_MS, postJSON, putJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { DaeGroup, DaeGroupsResponse, DaeNode, DaeProbeResponse, DaeProbeResult } from '../types/api'
import { mergeProbeResults, pruneProbeResults } from '../utils/nodeGroups'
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
  error: string
}

type Action = (signal: AbortSignal) => Promise<void>

function errorMessage(caught: unknown): string {
  return caught instanceof Error ? caught.message : '请求失败，请稍后重试'
}

export function useNodeGroups() {
  const groups = ref<DaeGroup[]>([])
  const nodes = ref<DaeNode[]>([])
  const probeResults = ref<Record<string, DaeProbeResult>>({})
  const probeStates = ref<Record<string, ProbeState>>({})
  const groupErrors = ref<Record<string, string>>({})
  const loaded = ref(false)
  const loading = ref(true)
  const failure = ref<NodeGroupFailure | null>(null)
  const notice = ref('')
  const actionPending = ref(false)
  const probeControllers = new Map<string, AbortController>()
  let actionController: AbortController | undefined
  let disposed = false

  async function fetchGroups(signal?: AbortSignal): Promise<boolean> {
    try {
      const data = await getJSON<DaeGroupsResponse>('/api/v1/dae/groups', { signal, timeoutMs: POLL_TIMEOUT_MS })
      if (signal?.aborted || disposed) return false
      groups.value = data.groups ?? []
      nodes.value = data.nodes ?? []
      probeResults.value = pruneProbeResults(probeResults.value, nodes.value)
      loaded.value = true
      loading.value = false
      failure.value = null
      notice.value = ''
      return true
    } catch (caught) {
      if (signal?.aborted || disposed) return false
      const message = errorMessage(caught)
      if (!loaded.value) {
        failure.value = { code: caught instanceof APIError ? caught.code : '', message }
        loading.value = false
      } else {
        notice.value = message
      }
      return false
    }
  }

  const polling = useVisiblePolling({
    intervalMs: POLL_INTERVAL_MS,
    refresh: async (signal) => {
      if (actionPending.value) return
      await fetchGroups(signal)
    },
  })

  function start(): void {
    disposed = false
    polling.start()
  }

  function abortProbes(): void {
    for (const [groupID, controller] of probeControllers) {
      controller.abort()
      setProbeState(groupID, { running: false })
    }
    probeControllers.clear()
  }

  function stop(): void {
    disposed = true
    polling.stop()
    actionController?.abort()
    actionController = undefined
    actionPending.value = false
    abortProbes()
  }

  async function reload(): Promise<void> {
    polling.cancel()
    await fetchGroups()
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

  async function mutate(groupID: string, action: Action): Promise<void> {
    if (actionPending.value) return
    polling.cancel()
    actionPending.value = true
    clearGroupError(groupID)
    const controller = new AbortController()
    actionController = controller
    try {
      await action(controller.signal)
      if (!controller.signal.aborted) await fetchGroups(controller.signal)
    } catch (caught) {
      if (controller.signal.aborted) return
      setGroupError(groupID, errorMessage(caught))
      if (caught instanceof APIError && caught.code === 'group_changed') {
        await fetchGroups(controller.signal)
      }
    } finally {
      if (actionController === controller) {
        actionController = undefined
        actionPending.value = false
      }
    }
  }

  async function selectNode(groupID: string, nodeID: string): Promise<void> {
    if (actionPending.value) return
    const group = groups.value.find((item) => item.id === groupID)
    if (!group || !group.members.includes(nodeID)) {
      await reload()
      return
    }
    await mutate(groupID, async (signal) => {
      await putJSON<void>(
        `/api/v1/dae/groups/${encodeURIComponent(groupID)}/selection`,
        { member: nodeID },
        { signal },
      )
    })
  }

  async function unpinGroup(groupID: string): Promise<void> {
    if (actionPending.value) return
    await mutate(groupID, async (signal) => {
      await deleteJSON<void>(`/api/v1/dae/groups/${encodeURIComponent(groupID)}/selection`, undefined, { signal })
    })
  }

  function setProbeState(groupID: string, patch: Partial<ProbeState>): void {
    const current = probeStates.value[groupID] ?? { running: false, done: 0, total: 0, error: '' }
    probeStates.value = { ...probeStates.value, [groupID]: { ...current, ...patch } }
  }

  async function probeGroup(groupID: string, memberIDs: readonly string[]): Promise<void> {
    if (probeControllers.has(groupID) || probeStates.value[groupID]?.running || memberIDs.length === 0) return
    clearGroupError(groupID)
    const controller = new AbortController()
    probeControllers.set(groupID, controller)
    const total = memberIDs.length
    setProbeState(groupID, { running: true, done: 0, total, error: '' })

    const batches: string[][] = []
    for (let index = 0; index < memberIDs.length; index += PROBE_BATCH_SIZE) {
      batches.push(memberIDs.slice(index, index + PROBE_BATCH_SIZE))
    }
    let next = 0
    let done = 0
    let failed = false
    let failureMessage = ''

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
          probeResults.value = mergeProbeResults(probeResults.value, response.results)
          setProbeState(groupID, { done })
        } catch (caught) {
          if (controller.signal.aborted) return
          if (!failed) {
            failed = true
            failureMessage = errorMessage(caught)
            setProbeState(groupID, { error: failureMessage })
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
    setProbeState(groupID, { running: false, done, error: failed ? failureMessage : '' })
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(stop)
  }

  return {
    groups,
    nodes,
    probeResults,
    probeStates,
    groupErrors,
    loaded,
    loading,
    failure,
    notice,
    actionPending,
    start,
    stop,
    reload,
    selectNode,
    unpinGroup,
    probeGroup,
  }
}
