import { computed, inject, ref, watch, type InjectionKey } from 'vue'
import { APIError, getJSON, postJSON, putJSON } from '../api/client'
import type {
  ConfigDocument,
  ConfigSaveResult,
  ManagedSubscription,
  ManagedSubscriptionDefinition,
  ManagedSubscriptionsResponse,
} from '../types/api'
import { findSection, readSection } from '../utils/daeconf'
import { findProblem } from '../utils/configProblem'
import { explain, parseDaeValidationError } from '../utils/configValidation'
import { defaultConfiguration, withDefaultDNS } from '../utils/dns'
import { managedDefinitions } from '../utils/subscription'
import { lineDiff } from '../utils/lineDiff'

export type DraftStatus =
  | { kind: 'idle' | 'validating' | 'saving' | 'valid' | 'conflict' }
  | { kind: 'rejected'; reason: string; line?: number }
  | { kind: 'failed'; title: string; reason: string }
  | { kind: 'saved'; text: string }

/** 托管订阅只增不减：按 localUrl 认，同一条替换，新的一条追加。 */
function mergeManaged(current: ManagedSubscription[] | null, incoming: readonly ManagedSubscription[]): ManagedSubscription[] {
  const next = [...(current ?? [])]
  for (const item of incoming) {
    const at = next.findIndex((candidate) => candidate.localUrl === item.localUrl)
    if (at >= 0) next[at] = item
    else next.push(item)
  }
  return next
}

export function useConfigDraft() {
  const loading = ref(true)
  const loadError = ref('')
  const status = ref<DraftStatus>({ kind: 'idle' })
  const document = ref<ConfigDocument | null>(null)
  const content = ref('')
  const openedContent = ref('')
  const managedSubscriptions = ref<ManagedSubscription[] | null>(null)
  const managedError = ref('')
  let loadGeneration = 0
  let inFlight: Promise<boolean> | null = null

  const originalContent = computed(() => document.value?.content ?? '')
  const dirty = computed(() => content.value !== originalContent.value)
  const diff = computed(() => lineDiff(originalContent.value, content.value))
  const changes = computed(() => diff.value ? `${diff.value.changes} 处` : '多处')
  const userDirty = computed(() => content.value !== openedContent.value)
  const dnsDraftAdded = computed(() => {
    const disk = document.value?.content
    return disk !== undefined && !findSection(disk, 'dns') && Boolean(findSection(content.value, 'dns'))
  })
  const unparsedLines = computed(
    () => readSection(content.value, 'global').unparsed.length
      + readSection(content.value, 'node').unparsed.length
      + readSection(content.value, 'subscription').unparsed.length,
  )

  watch(content, () => {
    if (status.value.kind !== 'validating' && status.value.kind !== 'saving') {
      status.value = { kind: 'idle' }
    }
  }, { flush: 'sync' })

  async function loadManaged(): Promise<void> {
    const generation = loadGeneration
    try {
      const managed = await getJSON<ManagedSubscriptionsResponse>('/api/v1/subscriptions/managed')
      if (generation !== loadGeneration) return
      managedSubscriptions.value = mergeManaged(managedSubscriptions.value, managed.subscriptions)
      managedError.value = ''
    } catch (error) {
      if (generation !== loadGeneration) return
      managedError.value = error instanceof Error ? error.message : '读取托管订阅列表失败'
    }
  }

  /** 面板刚下载好的订阅（prepare 的返回）：按 localUrl 合并进当前列表。 */
  function addManaged(item: ManagedSubscription): void {
    managedSubscriptions.value = mergeManaged(managedSubscriptions.value, [item])
  }

  async function load(): Promise<void> {
    const generation = ++loadGeneration
    loading.value = true
    loadError.value = ''
    status.value = { kind: 'idle' }
    managedError.value = ''
    void loadManaged()
    try {
      const loaded = await getJSON<ConfigDocument>('/api/v1/config')
      if (generation !== loadGeneration) return
      document.value = loaded
      const opened = withDefaultDNS(loaded.content)
      openedContent.value = opened
      content.value = opened
    } catch (error) {
      if (generation !== loadGeneration) return
      if (error instanceof APIError && error.status === 404) {
        document.value = null
        openedContent.value = defaultConfiguration()
        content.value = openedContent.value
      } else {
        loadError.value = error instanceof Error ? error.message : '读取配置失败'
      }
    } finally {
      if (generation === loadGeneration) loading.value = false
    }
  }

  function rejectProblem(): boolean {
    const problem = findProblem(content.value)
    if (problem) status.value = { kind: 'rejected', ...problem }
    return problem !== null
  }

  async function validate(): Promise<boolean> {
    if (loading.value || loadError.value || rejectProblem()) return false
    const candidate = content.value
    status.value = { kind: 'validating' }
    try {
      await postJSON('/api/v1/config/validate', { content: candidate })
      if (content.value !== candidate) {
        status.value = { kind: 'idle' }
        return false
      }
      status.value = { kind: 'valid' }
      return true
    } catch (error) {
      if (content.value !== candidate) {
        status.value = { kind: 'idle' }
      } else if (error instanceof APIError && error.status === 422) {
        status.value = { kind: 'rejected', ...parseDaeValidationError(error.message) }
      } else {
        status.value = { kind: 'failed', title: '校验失败', reason: error instanceof Error ? error.message : '校验配置失败' }
      }
      return false
    }
  }

  async function executeSave(apply: boolean): Promise<boolean> {
    const payload: {
      content: string
      expectedHash: string
      apply: boolean
      managedSubscriptions?: ManagedSubscriptionDefinition[]
    } = { content: content.value, expectedHash: document.value?.hash || '', apply }
    if (managedSubscriptions.value !== null) {
      payload.managedSubscriptions = managedDefinitions(payload.content, managedSubscriptions.value)
    }
    status.value = { kind: 'saving' }
    try {
      const result = await putJSON<ConfigSaveResult>('/api/v1/config', payload)
      openedContent.value = payload.content
      document.value = {
        path: document.value?.path || '/etc/dae/config.dae',
        content: payload.content,
        hash: result.hash,
        size: new Blob([payload.content]).size,
        mode: document.value?.mode || '-rw-------',
        modifiedAt: result.savedAt,
      }
      const text = !apply
        ? '已保存，还没重载'
        : result.deferred
          ? '已保存，dae 启动后生效'
          : '已保存并重载'
      status.value = content.value === payload.content ? { kind: 'saved', text } : { kind: 'idle' }
      void loadManaged()
      return true
    } catch (error) {
      if (error instanceof APIError && error.status === 409) {
        status.value = { kind: 'conflict' }
      } else if (error instanceof APIError && error.status === 422) {
        status.value = { kind: 'rejected', ...parseDaeValidationError(error.message) }
      } else {
        status.value = { kind: 'failed', title: '没有保存成功', reason: error instanceof Error ? explain(error.message) : '保存配置失败' }
      }
      return false
    }
  }

  function save(apply: boolean): Promise<boolean> {
    if (inFlight) return inFlight
    if (loading.value || loadError.value || rejectProblem()) return Promise.resolve(false)
    return (inFlight = executeSave(apply).finally(() => { inFlight = null }))
  }

  function discard(): void {
    if (status.value.kind === 'validating' || status.value.kind === 'saving') return
    content.value = openedContent.value
    status.value = { kind: 'idle' }
  }

  function dismissSaved(): void {
    if (status.value.kind === 'saved') status.value = { kind: 'idle' }
  }

  function waitForSave(): Promise<boolean> {
    return inFlight ?? Promise.resolve(true)
  }

  return {
    loading, loadError, status, document, content, openedContent,
    managedSubscriptions, managedError,
    dnsDraftAdded, dirty, userDirty, unparsedLines, diff, changes,
    load, loadManaged, addManaged, validate, save, discard, dismissSaved, waitForSave,
  }
}

export type ConfigDraft = ReturnType<typeof useConfigDraft>

export const configDraftKey: InjectionKey<ConfigDraft> = Symbol('configDraft')

export function injectConfigDraft(): ConfigDraft {
  const draft = inject(configDraftKey)
  if (!draft) throw new Error('配置草稿只能在外壳配置区中使用')
  return draft
}
