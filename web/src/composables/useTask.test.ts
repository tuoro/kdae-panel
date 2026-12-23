import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { getJSON, postJSON } = vi.hoisted(() => ({ getJSON: vi.fn(), postJSON: vi.fn() }))
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON, postJSON }
})

import type { InstallJob } from '../types/api'
import { useTask } from './useTask'

type Payload = { status: string; job?: InstallJob }

describe('useTask', () => {
  beforeEach(() => { vi.useFakeTimers(); getJSON.mockReset(); postJSON.mockReset() })
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers() })

  it('任务进行中页面停在开始前的状态，结束了再换', async () => {
    getJSON.mockResolvedValueOnce({ status: 'before' })
    const task = useTask<Payload>('/api/v1/test', () => {})
    await task.load()
    expect(task.held.value?.status).toBe('before')

    postJSON.mockResolvedValueOnce({ job: { phase: 'downloading' } })
    await task.start('/api/v1/test', {})
    expect(task.busy.value).toBe(true)

    getJSON.mockResolvedValueOnce({ status: 'during', job: { phase: 'downloading' } })
    await task.load()
    expect(task.data.value?.status).toBe('during')
    expect(task.held.value?.status).toBe('before')

    getJSON.mockResolvedValueOnce({ status: 'after', job: { phase: 'done' } })
    await task.load()
    expect(task.held.value?.status).toBe('after')
  })
})
