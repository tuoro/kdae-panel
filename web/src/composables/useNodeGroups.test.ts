import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DaeGroup, DaeGroupsResponse, DaeNode, DaeProbeResponse } from '../types/api'
import { APIError, deleteJSON, getJSON, postJSON, putJSON } from '../api/client'
import { useNodeGroups } from './useNodeGroups'

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return {
    ...actual,
    getJSON: vi.fn(),
    putJSON: vi.fn(),
    deleteJSON: vi.fn(),
    postJSON: vi.fn(),
  }
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

async function flush(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

function node(id: string, name: string, latency = 20): DaeNode {
  return {
    id,
    name,
    protocol: 'shadowsocks',
    subscription: 'sub',
    tcp: { state: 'healthy', latencyMs: latency, at: 100 },
    udp: { state: 'healthy', latencyMs: latency, at: 100 },
  }
}

function group(overrides: Partial<DaeGroup> = {}): DaeGroup {
  return {
    id: 'g',
    name: '选择',
    policy: 'select(0)',
    kind: 'select',
    tcp: 'n1',
    udp: 'n1',
    pinned: false,
    members: ['n1', 'n2'],
    ...overrides,
  }
}

const initial: DaeGroupsResponse = {
  groups: [group(), group({ id: 'auto', name: '自动', policy: 'min_moving_avg', kind: 'pin', pinned: false })],
  nodes: [node('n1', '香港 01', 20), node('n2', '日本 02', 10)],
  subscriptions: [],
}

describe('useNodeGroups', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    vi.mocked(getJSON).mockReset()
    vi.mocked(putJSON).mockReset()
    vi.mocked(deleteJSON).mockReset()
    vi.mocked(postJSON).mockReset()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('切换完成后取消在途读取并重读，旧响应不能盖掉新数据', async () => {
    const stale = deferred<DaeGroupsResponse>()
    const updated: DaeGroupsResponse = {
      ...initial,
      groups: [{ ...initial.groups[0], tcp: 'n2', udp: 'n2' }, initial.groups[1]],
    }
    vi.mocked(getJSON)
      .mockResolvedValueOnce(initial)
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValueOnce(updated)
    const action = deferred<void>()
    vi.mocked(putJSON).mockReturnValueOnce(action.promise)
    const state = useNodeGroups()
    state.start()
    await flush()
    expect(state.loaded.value).toBe(true)

    await vi.advanceTimersByTimeAsync(10_000)
    expect(getJSON).toHaveBeenCalledTimes(2)
    const staleSignal = vi.mocked(getJSON).mock.calls[1][1]?.signal

    const selecting = state.selectNode('g', 'n2')
    expect(state.actionPending.value).toBe(true)
    expect(staleSignal?.aborted).toBe(false)
    action.resolve(undefined)
    await flush()
    await selecting
    await flush()
    expect(staleSignal?.aborted).toBe(true)
    expect(getJSON).toHaveBeenCalledTimes(3)
    expect(putJSON).toHaveBeenCalledWith('/api/v1/dae/groups/g/selection', { member: 'n2' })
    expect(state.actionPending.value).toBe(false)
    expect(state.groups.value[0]).toMatchObject({ tcp: 'n2', udp: 'n2' })

    stale.resolve({ ...initial, groups: [{ ...initial.groups[0], tcp: 'n1', udp: 'n1' }, initial.groups[1]] })
    await flush()
    expect(state.groups.value[0]).toMatchObject({ tcp: 'n2', udp: 'n2' })
    state.stop()
  })

  it('轮询失败时保留旧数据并给出一行提示，下一次成功后清除', async () => {
    vi.mocked(getJSON)
      .mockResolvedValueOnce(initial)
      .mockRejectedValueOnce(new Error('dae service unavailable'))
      .mockResolvedValueOnce(initial)
    const state = useNodeGroups()
    state.start()
    await flush()
    await vi.advanceTimersByTimeAsync(10_000)
    await flush()
    expect(state.groups.value).toHaveLength(2)
    expect(state.notice.value).toBe('dae service unavailable')
    await vi.advanceTimersByTimeAsync(10_000)
    await flush()
    expect(state.notice.value).toBe('')
    state.stop()
  })

  it('group_changed 后立刻重读，并把错误留在对应分组', async () => {
    const refreshed: DaeGroupsResponse = {
      groups: [{ ...initial.groups[0], tcp: 'n1', udp: 'n1' }, { ...initial.groups[1], members: ['n1'] }],
      nodes: initial.nodes,
      subscriptions: initial.subscriptions,
    }
    vi.mocked(getJSON).mockResolvedValueOnce(initial).mockResolvedValueOnce(refreshed)
    vi.mocked(putJSON).mockRejectedValueOnce(new APIError(422, { error: { code: 'group_changed', message: '节点已不在这个分组里' } }))
    const state = useNodeGroups()
    state.start()
    await flush()
    await state.selectNode('g', 'n2')
    expect(getJSON).toHaveBeenCalledTimes(2)
    expect(state.groupErrors.value.g).toBe('节点已不在这个分组里')
    expect(state.loaded.value).toBe(true)
    state.stop()
  })

  it('测速按 8 个一批，结果保留，失败后不再派发后续批次', async () => {
    const members = Array.from({ length: 48 }, (_, index) => `n${index}`)
    const manyNodes = members.map((id, index) => node(id, `节点 ${index}`, 20))
    vi.mocked(getJSON).mockResolvedValueOnce({
      groups: [group({ members })],
      nodes: manyNodes,
      subscriptions: [],
    })
    let calls = 0
    vi.mocked(postJSON).mockImplementation((_path, payload) => {
      calls += 1
      if (calls === 1) return Promise.reject(new APIError(429, { error: { code: 'probe_busy', message: '测速太频繁，请稍后再试' } }))
      const batch = (payload as { members: string[] }).members
      const results = batch.map((id) => ({ id, state: 'healthy' as const, latencyMs: 12, at: 200, error: '' }))
      return Promise.resolve<DaeProbeResponse>({ results })
    })
    const state = useNodeGroups()
    state.start()
    await flush()
    await state.probeGroup('g', members)
    expect(vi.mocked(postJSON).mock.calls.every(([, payload]) => {
      const batch = (payload as { members: string[] }).members
      return batch.length > 0 && batch.length <= 8
    })).toBe(true)
    expect(vi.mocked(postJSON).mock.calls.length).toBeLessThan(6)
    expect(state.probeStates.value.g).toMatchObject({ running: false, total: 48 })
    expect(state.groupErrors.value.g).toBe('测速太频繁，请稍后再试')
    expect(state.nodesById.value.get('n8')?.tcp?.latencyMs).toBe(12)
    expect(state.nodesById.value.get('n0')?.tcp?.latencyMs).toBe(20)
    state.stop()
  })

  it('取消某个分组的测速会中止请求，旧测速结果不回写', async () => {
    vi.mocked(getJSON).mockResolvedValueOnce(initial)
    const pending = deferred<DaeProbeResponse>()
    vi.mocked(postJSON).mockReturnValueOnce(pending.promise)
    const state = useNodeGroups()
    state.start()
    await flush()
    const running = state.probeGroup('g', ['n1', 'n2'])
    await flush()
    const signal = vi.mocked(postJSON).mock.calls[0][2]?.signal
    state.stop()
    expect(signal?.aborted).toBe(true)
    pending.resolve({ results: [{ id: 'n1', state: 'healthy', latencyMs: 1, at: 999, error: '' }] })
    await running
    expect(state.nodesById.value.get('n1')?.tcp?.latencyMs).toBe(20)
  })
})
