import { afterEach, describe, expect, it, vi } from 'vitest'
import { getJSON, postJSON, READ_TIMEOUT_MS } from './client'

function hangingFetch() {
  let aborted = false
  vi.stubGlobal('fetch', vi.fn((_path: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      aborted = true
      reject(new DOMException('Aborted', 'AbortError'))
    }, { once: true })
  })))
  return { wasAborted: () => aborted }
}

describe('api client', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('读取请求超时后中止并给出中文提示', async () => {
    vi.useFakeTimers()
    const { wasAborted } = hangingFetch()
    const pending = getJSON('/api/v1/connections')
    const rejection = expect(pending).rejects.toMatchObject({
      code: 'request_timeout',
      message: '请求超时，请稍后重试',
    })
    await vi.advanceTimersByTimeAsync(READ_TIMEOUT_MS)
    await rejection
    expect(wasAborted()).toBe(true)
  })

  it('慢请求不被读取超时误伤', async () => {
    vi.useFakeTimers()
    const signals: AbortSignal[] = []
    const resolvers: Array<(response: Response) => void> = []
    vi.stubGlobal('fetch', vi.fn((_path: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((resolve) => {
      if (init?.signal) signals.push(init.signal)
      resolvers.push(resolve)
    })))
    const post = postJSON('/api/v1/dae/install', { version: 'v1' })
    const list = getJSON('/api/v1/dae/versions?source=official', { timeoutMs: 0 })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(signals).toHaveLength(2)
    expect(signals.every((signal) => !signal.aborted)).toBe(true)
    for (const resolve of resolvers) {
      resolve(new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    }
    await expect(post).resolves.toEqual({ ok: true })
    await expect(list).resolves.toEqual({ ok: true })
  })

  it('外部取消信号立即中止请求', async () => {
    const { wasAborted } = hangingFetch()
    const controller = new AbortController()
    const pending = getJSON('/api/v1/service', { signal: controller.signal })
    const rejection = expect(pending).rejects.toMatchObject({
      code: 'request_aborted',
      message: '请求已取消',
    })
    controller.abort()
    await rejection
    expect(wasAborted()).toBe(true)
  })
})
