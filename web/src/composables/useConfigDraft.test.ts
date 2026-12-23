import { beforeEach, describe, expect, it, vi } from 'vitest'
import { APIError, getJSON, postJSON, putJSON } from '../api/client'
import type { ConfigDocument, ConfigSaveResult, ManagedSubscription } from '../types/api'
import { useConfigDraft } from './useConfigDraft'

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>()
  return { ...actual, getJSON: vi.fn(), postJSON: vi.fn(), putJSON: vi.fn() }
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
  path: '/etc/dae/config.dae', content, hash, size: content.length, mode: '-rw-------', modifiedAt: '2026-08-01T00:00:00Z',
})
const managed: ManagedSubscription[] = [
  { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A', localUrl: 'file://managed.d/alpha' },
  { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B', localUrl: 'file://managed.d/beta' },
]
const saved = (hash = 'hash-2'): ConfigSaveResult => ({ hash, applied: false, savedAt: '2026-08-01T01:00:00Z', rolledBack: false })

function mockLoad(content = BASE_CONTENT, managedResult: Promise<{ subscriptions: ManagedSubscription[] }> = Promise.resolve({ subscriptions: managed })): void {
  getJSONMock.mockImplementation((path: string) => {
    if (path === '/api/v1/config') return Promise.resolve(doc(content))
    if (path === '/api/v1/subscriptions/managed') return managedResult
    return Promise.reject(new Error(`unexpected GET ${path}`))
  })
}
async function waitForManaged(draft: ReturnType<typeof useConfigDraft>): Promise<void> {
  await vi.waitFor(() => expect(draft.managedSubscriptions.value !== null || draft.managedError.value !== '').toBe(true))
}

describe('useConfigDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    postJSONMock.mockResolvedValue(undefined)
  })

  it('加载保留完整托管列表；保存正文快照并按正文提取订阅定义', async () => {
    mockLoad()
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    expect(draft.managedError.value).toBe('')
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta'])
    expect(draft.dirty.value).toBe(false)
    expect(draft.userDirty.value).toBe(false)
    draft.content.value = `${BASE_CONTENT}\n# 修改\n`
    expect(draft.dirty.value).toBe(true)
    await draft.save(false)
    const payload = putJSONMock.mock.calls[0][1] as Record<string, unknown>
    expect(payload).toMatchObject({ content: `${BASE_CONTENT}\n# 修改\n`, expectedHash: 'hash-1', apply: false })
    expect(payload.managedSubscriptions).toBeDefined()
    expect(draft.status.value).toEqual({ kind: 'saved', text: '已保存，还没重载' })
    expect(draft.dirty.value).toBe(false)
  })

  it('托管订阅列表 pending 不阻塞配置文件；结果迟到后仍然就绪', async () => {
    let resolveManaged!: (value: { subscriptions: ManagedSubscription[] }) => void
    const pending = new Promise<{ subscriptions: ManagedSubscription[] }>((resolve) => { resolveManaged = resolve })
    mockLoad(BASE_CONTENT, pending)
    const draft = useConfigDraft()
    await draft.load()
    expect(draft.loading.value).toBe(false)
    expect(draft.content.value).toBe(BASE_CONTENT)
    expect(draft.managedSubscriptions.value).toBeNull()
    resolveManaged({ subscriptions: managed })
    await vi.waitFor(() => expect(draft.managedSubscriptions.value).not.toBeNull())
    expect(draft.managedSubscriptions.value).toHaveLength(2)
  })

  it('保存提交点击时快照；途中编辑仍为未保存，状态回到 idle，不重复提交', async () => {
    mockLoad()
    let resolveSave!: (value: ConfigSaveResult) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((resolve) => { resolveSave = resolve }))
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 提交\n`
    const submitted = draft.content.value
    const first = draft.save(true)
    const duplicate = draft.save(true)
    await vi.waitFor(() => expect(putJSONMock).toHaveBeenCalledTimes(1))
    draft.content.value = `${submitted}# 途中\n`
    resolveSave(saved())
    await Promise.all([first, duplicate])
    expect(draft.content.value).toBe(`${submitted}# 途中\n`)
    expect(draft.dirty.value).toBe(true)
    expect(draft.userDirty.value).toBe(true)
    expect(draft.document.value?.hash).toBe('hash-2')
    expect(draft.status.value.kind).toBe('idle')
  })

  it('内容变化清掉校验/保存结果，但校验或保存进行中时不动状态', async () => {
    mockLoad()
    let resolveSave!: (value: ConfigSaveResult) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((resolve) => { resolveSave = resolve }))
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# x\n`
    const task = draft.save(true)
    await vi.waitFor(() => expect(draft.status.value.kind).toBe('saving'))
    draft.content.value = `${BASE_CONTENT}# y\n`
    expect(draft.status.value.kind).toBe('saving')
    resolveSave(saved())
    await task
    expect(draft.status.value.kind).toBe('idle')
  })

  it('409 留在保存栏状态，保留当前编辑；重新读取后更新草稿', async () => {
    mockLoad()
    putJSONMock.mockRejectedValue(new APIError(409, { error: { message: '配置已变化' } }))
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 本地修改\n`
    expect(await draft.save(false)).toBe(false)
    expect(draft.status.value).toEqual({ kind: 'conflict' })
    expect(draft.content.value).toContain('# 本地修改')
    mockLoad('dns {}\n# 磁盘新版本\n', Promise.resolve({ subscriptions: [] }))
    await draft.load()
    expect(draft.content.value).toBe('dns {}\n# 磁盘新版本\n')
    expect(draft.dirty.value).toBe(false)
    expect(draft.status.value.kind).toBe('idle')
  })

  it('404 载入初始内容，不显示已修改，不标记自动补 DNS', async () => {
    getJSONMock.mockImplementation((path: string) => {
      if (path === '/api/v1/config') return Promise.reject(new APIError(404, { error: { message: 'not found' } }))
      if (path === '/api/v1/subscriptions/managed') return Promise.resolve({ subscriptions: [] })
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })
    const draft = useConfigDraft()
    await draft.load()
    expect(draft.document.value).toBeNull()
    expect(draft.content.value).toContain('dns {')
    expect(draft.dnsDraftAdded.value).toBe(false)
    expect(draft.dirty.value).toBe(true)
    expect(draft.userDirty.value).toBe(false)
    draft.content.value = `${draft.content.value}\n# 用户编辑\n`
    expect(draft.userDirty.value).toBe(true)
  })

  it('自动补默认 DNS 时 dirty 但 userDirty 为假；保存后提示并清除', async () => {
    mockLoad('global {\n  wan_interface: auto\n}\n', Promise.resolve({ subscriptions: [] }))
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    expect(draft.dnsDraftAdded.value).toBe(true)
    expect(draft.dirty.value).toBe(true)
    expect(draft.userDirty.value).toBe(false)
    expect(draft.changes.value).toBe('1 处')
    expect(draft.diff.value?.changes).toBe(1)
    await draft.save(false)
    expect(draft.dnsDraftAdded.value).toBe(false)
    expect(draft.status.value).toEqual({ kind: 'saved', text: '已保存，还没重载' })
  })

  it('托管订阅读取失败仍可保存原文，且省略 managedSubscriptions', async () => {
    mockLoad(BASE_CONTENT, Promise.reject(new Error('托管订阅服务不可用')))
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    expect(draft.managedError.value).toBe('托管订阅服务不可用')
    draft.content.value = `${BASE_CONTENT}\n# 改\n`
    await draft.save(false)
    const payload = putJSONMock.mock.calls[0][1] as Record<string, unknown>
    expect('managedSubscriptions' in payload).toBe(false)
  })

  it('dae 会放过的同名分组，校验、保存、仅保存都不发请求', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = 'group {\n  direct {\n    policy: random\n  }\n}\n'
    for (const run of [draft.validate, () => draft.save(true), () => draft.save(false)]) {
      draft.status.value = { kind: 'idle' }
      expect(await run()).toBe(false)
      expect(draft.status.value).toMatchObject({ kind: 'rejected', line: 2 })
    }
    expect(postJSONMock).not.toHaveBeenCalled()
    expect(putJSONMock).not.toHaveBeenCalled()
  })

  it('422 拆出原因和行号；非 422 失败保留原因；内容改变后回到 idle', async () => {
    mockLoad()
    postJSONMock.mockRejectedValueOnce(new APIError(422, { error: {
      message: "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-1.dae:\nline 21:0 token recognition error at: '='",
    } }))
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# error\n`
    expect(await draft.validate()).toBe(false)
    expect(draft.status.value).toEqual({ kind: 'rejected', reason: "token recognition error at: '='", line: 21 })
    draft.content.value = `${BASE_CONTENT}# fixed\n`
    expect(draft.status.value.kind).toBe('idle')
    putJSONMock.mockRejectedValueOnce(new APIError(500, { error: { message: 'daemon reload failed' } }))
    expect(await draft.save(true)).toBe(false)
    expect(draft.status.value).toEqual({ kind: 'failed', title: '没有保存成功', reason: 'daemon reload failed' })
  })

  it('校验通过、保存/延迟/仅保存三种 saved 文案和 dismissSaved', async () => {
    mockLoad()
    postJSONMock.mockResolvedValue(undefined)
    putJSONMock.mockResolvedValue({ ...saved(), deferred: true })
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# 改\n`
    expect(await draft.validate()).toBe(true)
    expect(draft.status.value).toEqual({ kind: 'valid' })
    await draft.save(true)
    expect(draft.status.value).toEqual({ kind: 'saved', text: '已保存，dae 启动后生效' })
    draft.dismissSaved()
    expect(draft.status.value.kind).toBe('idle')
    putJSONMock.mockResolvedValue(saved())
    await draft.save(true)
    expect(draft.status.value).toEqual({ kind: 'saved', text: '已保存并重载' })
  })

  it('读取失败保留原因且等待中的保存失败状态是 failed', async () => {
    getJSONMock.mockImplementation((path: string) => {
      if (path === '/api/v1/config') return Promise.reject(new Error('磁盘读取失败'))
      return Promise.resolve({ subscriptions: [] })
    })
    const draft = useConfigDraft()
    await draft.load()
    expect(draft.loadError.value).toBe('磁盘读取失败')
    expect(await draft.save(false)).toBe(false)
    expect(putJSONMock).not.toHaveBeenCalled()
  })

  it('校验时网络失败用校验标题，不冒充保存失败', async () => {
    mockLoad()
    postJSONMock.mockRejectedValueOnce(new Error('network unreachable'))
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# 待校验\n`
    expect(await draft.validate()).toBe(false)
    expect(draft.status.value).toEqual({ kind: 'failed', title: '校验失败', reason: 'network unreachable' })
  })
  it.each([
    ['failed', new APIError(500, { error: { message: '网络中断' } }), { kind: 'failed', title: '没有保存成功', reason: '网络中断' }],
    ['conflict', new APIError(409, { error: { message: '文件已变' } }), { kind: 'conflict' }],
    ['rejected', new APIError(422, { error: { message: 'dae 配置校验失败: line 3:1 bad' } }), { kind: 'rejected', reason: 'bad', line: 3 }],
  ] as const)('保存途中又改内容，%s 仍显示，不被内容变化吞掉', async (_name, error, expected) => {
    mockLoad()
    let rejectSave!: (reason: unknown) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((_resolve, reject) => { rejectSave = reject }))
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# 保存前\n`
    const pending = draft.save(true)
    draft.content.value = `${BASE_CONTENT}# 途中继续写\n`
    expect(draft.status.value.kind).toBe('saving')
    rejectSave(error)
    await pending
    expect(draft.status.value).toEqual(expected)
  })

  it('保存失败时 waitForSave 返回 false 且状态为 failed', async () => {
    mockLoad()
    let rejectSave!: (reason: unknown) => void
    putJSONMock.mockImplementation(() => new Promise<ConfigSaveResult>((_resolve, reject) => { rejectSave = reject }))
    const draft = useConfigDraft()
    await draft.load()
    draft.content.value = `${BASE_CONTENT}# 在途失败\n`
    const pending = draft.save(false)
    const wait = draft.waitForSave()
    rejectSave(new APIError(500, { error: { code: 'configuration_apply_failed', message: '重载失败' } }))
    await expect(wait).resolves.toBe(false)
    await expect(pending).resolves.toBe(false)
    expect(draft.status.value).toEqual({ kind: 'failed', title: '没有保存成功', reason: '重载失败' })
    expect(draft.dirty.value).toBe(true)
    expect(draft.userDirty.value).toBe(true)
  })
})

describe('useConfigDraft 托管订阅只增不减', () => {
  it('loadManaged 按 localUrl 合并：更新同一条、保留旧条目、新增新条目', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    const refreshed = [
      { ...managed[0], updatedAt: '2026-08-01T03:00:00Z', lastError: '403 Forbidden' },
      { tag: 'gamma', url: 'https://feed.example.net/gamma', userAgent: 'UA-C', localUrl: 'file://managed.d/gamma' },
    ]
    getJSONMock.mockResolvedValueOnce({ subscriptions: refreshed })
    await draft.loadManaged()
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta', 'gamma'])
    expect(draft.managedSubscriptions.value?.find((item) => item.tag === 'alpha')).toMatchObject({
      updatedAt: '2026-08-01T03:00:00Z', lastError: '403 Forbidden',
    })
    expect(draft.managedError.value).toBe('')
  })

  it('重读失败只设置 managedError，保留已有列表', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    getJSONMock.mockRejectedValueOnce(new Error('托管订阅服务不可用'))
    await draft.loadManaged()
    expect(draft.managedError.value).toBe('托管订阅服务不可用')
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta'])
  })

  it('addManaged 按 localUrl 替换或新增', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    draft.addManaged({ ...managed[0], updatedAt: '2026-08-01T03:00:00Z' })
    expect(draft.managedSubscriptions.value?.[0].updatedAt).toBe('2026-08-01T03:00:00Z')
    draft.addManaged({ tag: 'gamma', url: 'https://feed.example.net/gamma', userAgent: 'UA-C', localUrl: 'file://managed.d/gamma' })
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta', 'gamma'])
  })

  it('重新 load 不清空已拿到的托管订阅', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    let resolveManaged!: (value: { subscriptions: ManagedSubscription[] }) => void
    const pending = new Promise<{ subscriptions: ManagedSubscription[] }>((resolve) => { resolveManaged = resolve })
    getJSONMock.mockImplementation((path: string) => {
      if (path === '/api/v1/config') return Promise.resolve(doc())
      if (path === '/api/v1/subscriptions/managed') return pending
      return Promise.reject(new Error(`unexpected GET ${path}`))
    })
    await draft.load()
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta'])
    resolveManaged({ subscriptions: [] })
    await draft.loadManaged()
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta'])
  })

  it('保存成功后重新读一次托管订阅，拿到新的 updatedAt/lastError', async () => {
    mockLoad()
    putJSONMock.mockResolvedValue(saved())
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    const before = getJSONMock.mock.calls.filter(([path]) => path === '/api/v1/subscriptions/managed').length
    const refreshed = [{ ...managed[0], updatedAt: '2026-08-01T03:00:00Z', lastError: 'timeout' }, managed[1]]
    getJSONMock.mockResolvedValueOnce({ subscriptions: refreshed })
    draft.content.value = `${BASE_CONTENT}\n# 保存\n`
    await draft.save(false)
    await vi.waitFor(() => expect(draft.managedSubscriptions.value?.[0].updatedAt).toBe('2026-08-01T03:00:00Z'))
    expect(draft.managedSubscriptions.value?.[0].lastError).toBe('timeout')
    expect(getJSONMock.mock.calls.filter(([path]) => path === '/api/v1/subscriptions/managed').length).toBe(before + 1)
  })

  it('保存失败不重读托管订阅', async () => {
    mockLoad()
    putJSONMock.mockRejectedValue(new Error('保存失败'))
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    const before = getJSONMock.mock.calls.filter(([path]) => path === '/api/v1/subscriptions/managed').length
    draft.content.value = `${BASE_CONTENT}\n# 失败\n`
    await draft.save(false)
    expect(getJSONMock.mock.calls.filter(([path]) => path === '/api/v1/subscriptions/managed').length).toBe(before)
  })

  it('放弃修改后托管订阅列表还在', async () => {
    mockLoad()
    const draft = useConfigDraft()
    await draft.load()
    await waitForManaged(draft)
    draft.content.value = `${BASE_CONTENT}\n# 放弃\n`
    draft.discard()
    expect(draft.content.value).toBe(BASE_CONTENT)
    expect(draft.managedSubscriptions.value?.map((item) => item.tag)).toEqual(['alpha', 'beta'])
  })
})
