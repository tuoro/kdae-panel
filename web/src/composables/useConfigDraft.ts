import { computed, inject, ref, type InjectionKey } from 'vue'
import { APIError, getJSON, postJSON, putJSON } from '../api/client'
import type {
  ConfigDocument,
  ConfigSaveResult,
  ManagedSubscription,
  ManagedSubscriptionDefinition,
  ManagedSubscriptionsResponse,
} from '../types/api'
import { readSection } from '../utils/daeconf'
import { defaultConfiguration, withDefaultDNS } from '../utils/dns'
import { managedDefinitions } from '../utils/managedSubscriptions'

export interface ConfigDraftNotify {
  success: (message: string) => void
  error: (message: string) => void
  missingDraft: () => void
  conflict: () => void
}

export function useConfigDraft(notify: ConfigDraftNotify) {
  const loading = ref(true)
  const validating = ref(false)
  const saving = ref(false)
  const document = ref<ConfigDocument | null>(null)
  const content = ref('')
  const openedContent = ref('')
  const managedSubscriptions = ref<ManagedSubscription[] | null>(null)
  const managedError = ref('')
  const validationMessage = ref('')
  const validationError = ref('')
  let loadGeneration = 0
  let inFlight: Promise<boolean> | null = null

  const originalContent = computed(() => document.value?.content ?? '')
  const dirty = computed(() => content.value !== originalContent.value)
  const userDirty = computed(() => content.value !== openedContent.value)
  const dnsDraftAdded = computed(() => openedContent.value !== originalContent.value)
  const unparsedLines = computed(
    () => readSection(content.value, 'global').unparsedLines
      + readSection(content.value, 'node').unparsedLines
      + readSection(content.value, 'subscription').unparsedLines,
  )

  async function loadManaged(generation: number): Promise<void> {
    try {
      const managed = await getJSON<ManagedSubscriptionsResponse>('/api/v1/subscriptions/managed')
      if (generation !== loadGeneration) return
      managedSubscriptions.value = managed.subscriptions
      managedError.value = ''
    } catch (error) {
      if (generation !== loadGeneration) return
      managedSubscriptions.value = null
      managedError.value = error instanceof Error ? error.message : '读取托管订阅列表失败'
    }
  }

  async function load(): Promise<void> {
    const generation = ++loadGeneration
    loading.value = true
    validationMessage.value = ''
    validationError.value = ''
    managedSubscriptions.value = null
    managedError.value = ''
    void loadManaged(generation)
    try {
      const loaded = await getJSON<ConfigDocument>('/api/v1/config')
      if (generation !== loadGeneration) return
      document.value = loaded
      openedContent.value = withDefaultDNS(loaded.content)
      content.value = openedContent.value
    } catch (error) {
      if (generation !== loadGeneration) return
      if (error instanceof APIError && error.status === 404) {
        document.value = null
        openedContent.value = defaultConfiguration()
        content.value = openedContent.value
        notify.missingDraft()
      } else {
        notify.error(error instanceof Error ? error.message : '读取配置失败')
      }
    } finally {
      if (generation === loadGeneration) loading.value = false
    }
  }

  async function validate(): Promise<void> {
    validating.value = true
    validationMessage.value = ''
    validationError.value = ''
    try {
      await postJSON('/api/v1/config/validate', { content: content.value })
      validationMessage.value = '当前配置已通过安装版本的 dae 校验'
      notify.success('配置校验通过')
    } catch (error) {
      validationError.value = error instanceof Error ? error.message : '配置校验失败'
    } finally {
      validating.value = false
    }
  }

  async function executeSave(apply: boolean): Promise<boolean> {
    validationMessage.value = ''
    validationError.value = ''
    // 提交的是点击那一刻的快照。请求在途时用户可能继续编辑，
    // 成功后只把快照记为已保存，dirty 会如实保留其后的新改动。
    const payload: {
      content: string; expectedHash: string; apply: boolean
      managedSubscriptions?: ManagedSubscriptionDefinition[]
    } = { content: content.value, expectedHash: document.value?.hash || '', apply }
    if (managedSubscriptions.value !== null) {
      payload.managedSubscriptions = managedDefinitions(payload.content, managedSubscriptions.value)
    }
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
      validationMessage.value = !apply
        ? '配置已保存，尚未应用到运行进程'
        : result.deferred
          ? '配置已保存；dae 当前未运行，下次启动时生效'
          : '配置已保存并完成无损重载'
      notify.success(validationMessage.value)
      return true
    } catch (error) {
      if (error instanceof APIError && error.status === 409) {
        notify.conflict()
      } else {
        validationError.value = error instanceof Error ? error.message : '保存配置失败'
      }
      return false
    }
  }

  function save(apply: boolean): Promise<boolean> {
    if (inFlight) return inFlight
    if (loading.value) return Promise.resolve(false)
    saving.value = true
    return (inFlight = executeSave(apply).finally(() => {
      inFlight = null
      saving.value = false
    }))
  }

  function waitForSave(): Promise<boolean> {
    return inFlight ?? Promise.resolve(true)
  }

  return {
    loading, validating, saving, document, content,
    managedSubscriptions, managedError,
    validationMessage, validationError, dnsDraftAdded, dirty, userDirty, unparsedLines,
    load, validate, save, waitForSave,
  }
}

export type ConfigDraft = ReturnType<typeof useConfigDraft>

export const configDraftKey: InjectionKey<ConfigDraft> = Symbol('configDraft')

export function injectConfigDraft(): ConfigDraft {
  const draft = inject(configDraftKey)
  if (!draft) throw new Error('配置草稿只能在外壳配置区中使用')
  return draft
}
