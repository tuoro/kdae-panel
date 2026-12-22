import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError, getJSON, postJSON, putJSON } from '../api/client'
import type { ConfigDocument, ConfigSaveResult, ManagedSubscription } from '../types/api'
import { useConfigDraft } from './useConfigDraft'

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return {
    ...actual,
    getJSON: vi.fn(),
    postJSON: vi.fn(),
    putJSON: vi.fn(),
  }
})

const getJSONMock = vi.mocked(getJSON)
const postJSONMock = vi.mocked(postJSON)
const putJSONMock = vi.mocked(putJSON)

const BASE_CONTENT = `global {
  wan_interface: auto
}

dns {
  upstream {
    alidns: 'udp://223.5.5.5:53'
  }
}

subscription {
  alpha: 'file://managed.d/alpha'
  beta: 'file://managed.d/beta'
}
`

const doc = (content = BASE_CONTENT, hash = 'hash-1'): ConfigDocument => ({
  path: '/etc/dae/config.dae',
  content,
  hash,
  size: content.length,
  mode: '-rw-------',
  modifiedAt: '2026-08-01T00:00:00Z',
})

const managed: ManagedSubscription[] = [
  { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A', localUrl: 'file://managed.d/alpha' },
  { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B', localUrl: 'file://managed.d/beta' },
]

const saved = (hash = 'hash-2'): ConfigSaveResult => ({
  hash,
  applied: false,
  savedAt: '2026-08-01T01:00:00Z',
  rolledBack: false,
})

function notifications() {
  return {
    success: vi.fn(),
    error: vi.fn(),
    missingDraft: vi.fn(),
    conflict: vi.fn(),
  }
}

async function waitForManaged(draft: ReturnType<typeof useConfigDraft>): Promise<void> {
  await vi.waitFor(() => expect(draft.managedLoaded.value || draft.managedError.value !== '').toBe(true))
}

function mockLoad(content = BASE_CONTENT, managedResult: Promise<{ subscriptions: ManagedSubscription[] }> = Promise.resolve({ subscriptions: managed })): void {
  getJSONMock.mockImplementation((path: string) => {
    if (path === '/api/v1/config') return Promise.resolve(doc(content))
    if (path === '/api/v1/subscriptions/managed') return managedResult
    throw new Error(`unexpected GET ${path}`)
  })
}

describe('useConfigDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    postJSONMock.mockResolvedValue(undefined)
  })

  it('加载后按原文过滤托管订阅，删除原文订阅后保存提交过滤后的定义并清除脏状态', async () => {
    mockLoad()
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft(notifications())
    await draft.load()
    await waitForManaged(draft)
    expect(draft.managedLoaded.value).toBe(true)
    expect(draft.managedSubscriptions.value.map((item) => item.tag)).toEqual(['alpha', 'beta'])
    expect(draft.dirty.value).toBe(false)

    draft.content.value = draft.content.value.replace("  alpha: 'file://managed.d/alpha'\n", '')
    expect(draft.dirty.value).toBe(true)
    await draft.save(false)

    expect(putJSONMock).toHaveBeenCalledTimes(1)
    expect(putJSONMock).toHaveBeenCalledWith('/api/v1/config', {
      content: expect.not.stringContaining('alpha:'),
      expectedHash: 'hash-1',
      apply: false,
      managedSubscriptions: [{ tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B' }],
    })
    expect(draft.dirty.value).toBe(false)
    expect(draft.managedSubscriptions.value.map((item) => item.tag)).toEqual(['beta'])
    expect(draft.originalManaged.value).not.toContain('alpha')
  })

  it('保存提交点击时的快照，途中新编辑保留为未保存，保存中不重复提交', async () => {
    mockLoad()
    let resolveSave!: (value: ConfigSaveResult) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((resolve) => { resolveSave = resolve }))
    const notify = notifications()
    const draft = useConfigDraft(notify)
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 提交的版本\n`
    const submitted = draft.content.value

    const first = draft.save(true)
    const duplicate = draft.save(true)
    await vi.waitFor(() => expect(putJSONMock).toHaveBeenCalledTimes(1))
    draft.content.value = `${submitted}# 途中编辑\n`
    resolveSave(saved('hash-2'))
    await Promise.all([first, duplicate])

    expect(putJSONMock).toHaveBeenCalledTimes(1)
    expect(draft.originalContent.value).toBe(submitted)
    expect(draft.content.value).toBe(`${submitted}# 途中编辑\n`)
    expect(draft.dirty.value).toBe(true)
    expect(draft.document.value?.hash).toBe('hash-2')
    expect(notify.success).toHaveBeenCalledWith('配置已保存并完成无损重载')
  })

  it('409 保留当前编辑并请求重新读取对话框', async () => {
    mockLoad()
    putJSONMock.mockRejectedValue(new APIError(409, { error: { message: '配置已变化' } }))
    const notify = notifications()
    const draft = useConfigDraft(notify)
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 本地修改\n`

    await draft.save(false)
    expect(notify.conflict).toHaveBeenCalledOnce()
    expect(draft.content.value).toContain('# 本地修改')
    expect(draft.validationError.value).toBe('')

    mockLoad('dns {}\n# 磁盘新版本\n', Promise.resolve({ subscriptions: [] }))
    await draft.load()
    expect(draft.content.value).toBe('dns {}\n# 磁盘新版本\n')
    expect(draft.dirty.value).toBe(false)
    expect(draft.loading.value).toBe(false)
  })

  it('404 载入带默认 DNS 的初始草稿并通知', async () => {
    getJSONMock.mockImplementation((path: string) => {
      if (path === '/api/v1/config') return Promise.reject(new APIError(404, { error: { message: 'not found' } }))
      if (path === '/api/v1/subscriptions/managed') return Promise.resolve({ subscriptions: [] })
      throw new Error(`unexpected GET ${path}`)
    })
    const notify = notifications()
    const draft = useConfigDraft(notify)
    await draft.load()
    expect(draft.document.value).toBeNull()
    expect(draft.content.value).toContain('dns {')
    expect(draft.dnsDraftAdded.value).toBe(true)
    expect(draft.dirty.value).toBe(true)
    expect(draft.loading.value).toBe(false)
    expect(notify.missingDraft).toHaveBeenCalledOnce()
  })

  it('托管订阅读取失败仍可打开并保存原文，保存时省略 managedSubscriptions', async () => {
    mockLoad(BASE_CONTENT, Promise.reject(new Error('托管订阅服务不可用')))
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft(notifications())
    await draft.load()
    await waitForManaged(draft)
    expect(draft.content.value).toBe(BASE_CONTENT)
    expect(draft.loading.value).toBe(false)
    expect(draft.managedLoaded.value).toBe(false)
    expect(draft.managedError.value).toBe('托管订阅服务不可用')
    expect(draft.dirty.value).toBe(false)

    draft.content.value = `${BASE_CONTENT}\n# 原文编辑\n`
    await draft.save(false)
    const payload = putJSONMock.mock.calls[0][1] as Record<string, unknown>
    expect('managedSubscriptions' in payload).toBe(false)
    expect(draft.validationError.value).toBe('')
    expect(draft.dirty.value).toBe(false)
  })

  it('configuration_apply_failed 后重新读取配置', async () => {
    mockLoad()
    putJSONMock.mockRejectedValue(new APIError(500, {
      error: { code: 'configuration_apply_failed', message: '重载失败' },
    }))
    const draft = useConfigDraft(notifications())
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 即将保存失败\n`
    mockLoad('dns {}\n# 回滚后的配置\n', Promise.resolve({ subscriptions: [] }))

    await draft.save(true)
    expect(getJSONMock.mock.calls.filter(([path]) => path === '/api/v1/config')).toHaveLength(2)
    expect(draft.content.value).toBe('dns {}\n# 回滚后的配置\n')
    expect(draft.loading.value).toBe(false)
  })

  it('离开销毁后到达的保存结果不写回也不通知', async () => {
    mockLoad()
    let resolveSave!: (value: ConfigSaveResult) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((resolve) => { resolveSave = resolve }))
    const notify = notifications()
    const draft = useConfigDraft(notify)
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 离开前保存\n`
    const pending = draft.save(false)
    await vi.waitFor(() => expect(putJSONMock).toHaveBeenCalledTimes(1))
    draft.dispose()
    resolveSave(saved('hash-3'))
    await pending
    expect(draft.originalContent.value).toBe(BASE_CONTENT)
    expect(draft.document.value?.hash).toBe('hash-1')
    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.error).not.toHaveBeenCalled()
  })
})
