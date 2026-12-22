export interface APIErrorBody {
  error?: {
    code?: string
    message?: string
    [key: string]: unknown
  }
}

export class APIError extends Error {
  readonly status: number
  readonly code: string
  readonly body: APIErrorBody

  constructor(status: number, body: APIErrorBody) {
    super(body.error?.message || `请求失败（${status}）`)
    this.name = 'APIError'
    this.status = status
    this.code = body.error?.code || 'request_failed'
    this.body = body
  }
}

/** 不执行 dae、不读 journald 的轮询读取超时，只用来防止半断连接永远卡住。 */
export const POLL_TIMEOUT_MS = 10_000
/** 会执行 dae 或读 journald 的轮询读取超时。 */
export const SLOW_POLL_TIMEOUT_MS = 60_000

export interface APIRequestOptions extends RequestInit {
  /** 超过该毫秒数仍没完成就中止请求；0 表示不设超时。 */
  timeoutMs?: number
}

let csrfToken = ''

export function setCSRFToken(token: string): void {
  csrfToken = token
}

export async function apiRequest<T>(path: string, options: APIRequestOptions = {}): Promise<T> {
  const { timeoutMs = 0, signal, ...requestOptions } = options
  const method = (requestOptions.method || 'GET').toUpperCase()
  const headers = new Headers(requestOptions.headers)
  if (requestOptions.body && !(requestOptions.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken)
  }

  const controller = new AbortController()
  let timedOut = false
  let timer: ReturnType<typeof setTimeout> | undefined
  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
  }
  const abortFromCaller = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', abortFromCaller, { once: true })
  }

  try {
    const response = await fetch(path, {
      ...requestOptions,
      method,
      headers,
      credentials: 'same-origin',
      signal: controller.signal,
    })
    if (response.status === 204) {
      return undefined as T
    }

    const contentType = response.headers.get('Content-Type') || ''
    const body = contentType.includes('application/json')
      ? await response.json()
      : { error: { message: await response.text() } }
    if (!response.ok) {
      if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
        window.dispatchEvent(new CustomEvent('kdae-panel:auth-expired'))
      }
      throw new APIError(response.status, body as APIErrorBody)
    }
    return body as T
  } catch (error) {
    if (timedOut) {
      throw new APIError(0, { error: { code: 'request_timeout', message: '请求超时，请稍后重试' } })
    }
    if (signal?.aborted) {
      throw new APIError(0, { error: { code: 'request_aborted', message: '请求已取消' } })
    }
    throw error
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', abortFromCaller)
  }
}

export function getJSON<T>(path: string, options: Pick<APIRequestOptions, 'signal' | 'timeoutMs'> = {}): Promise<T> {
  return apiRequest<T>(path, options)
}

export function postJSON<T>(path: string, payload?: unknown, options: Pick<APIRequestOptions, 'signal' | 'timeoutMs'> = {}): Promise<T> {
  return apiRequest<T>(path, {
    ...options,
    method: 'POST',
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
}

export function postForm<T>(path: string, payload: FormData): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body: payload })
}

export function putJSON<T>(path: string, payload: unknown, options: Pick<APIRequestOptions, 'signal' | 'timeoutMs'> = {}): Promise<T> {
  return apiRequest<T>(path, {
    ...options,
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteJSON<T>(path: string, payload?: unknown, options: Pick<APIRequestOptions, 'signal' | 'timeoutMs'> = {}): Promise<T> {
  return apiRequest<T>(path, {
    ...options,
    method: 'DELETE',
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
}

export async function getDownload(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await fetch(path, { credentials: 'same-origin' })
  if (!response.ok) {
    const contentType = response.headers.get('Content-Type') || ''
    const body = contentType.includes('application/json')
      ? await response.json()
      : { error: { message: await response.text() } }
    if (response.status === 401 && !path.startsWith('/api/v1/auth/')) {
      window.dispatchEvent(new CustomEvent('kdae-panel:auth-expired'))
    }
    throw new APIError(response.status, body as APIErrorBody)
  }
  const disposition = response.headers.get('Content-Disposition') || ''
  const encoded = /filename\*=utf-8''([^;]+)/i.exec(disposition)
  const matched = /filename="?([^";]+)"?/i.exec(disposition)
  let filename = matched?.[1] || 'dae-sysdump.tar.gz'
  if (encoded?.[1]) {
    try {
      filename = decodeURIComponent(encoded[1])
    } catch {
      // 非法扩展文件名退回普通 filename，下载内容本身不受影响。
    }
  }
  return {
    blob: await response.blob(),
    filename,
  }
}
