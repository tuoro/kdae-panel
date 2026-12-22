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
import { managedDefinitions, managedForContent } from '../utils/managedSubscriptions'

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
  const originalContent = ref('')
  const managedSubscriptions = ref<ManagedSubscription[]>([])
  const managedLoaded = ref(false)
  const managedPending = ref(false)
  const managedError = ref('')
  const validationMessage = ref('')
  const validationError = ref('')
  const dnsDraftAdded = ref(false)
  let loadGeneration = 0
  let inFlight: Promise<boolean> | null = null

  const dirty = computed(() => content.value !== originalContent.value)
  // 默认 DNS 与 404 初始草稿是打开页面时自动生成的；只有用户自己改过才拦截离开。
  const userDirty = computed(() => {
    if (!dnsDraftAdded.value) return content.value !== originalContent.value
    if (document.value === null && originalContent.value === '') {
      return content.value !== '' && content.value !== defaultConfiguration()
    }
    return content.value !== withDefaultDNS(originalContent.value)
  })
  const unparsedLines = computed(
    () => readSection(content.value, 'global').unparsedLines
      + readSection(content.value, 'node').unparsedLines
      + readSection(content.value, 'subscription').unparsedLines,
  )

  async function loadManaged(generation: number): Promise<void> {
    try {
      const managed = await getJSON<ManagedSubscriptionsResponse>('/api/v1/subscriptions/managed')
      if (generation !== loadGeneration) return
      managedLoaded.value = true
      managedError.value = ''
      managedSubscriptions.value = managed.subscriptions
    } catch (error) {
      if (generation !== loadGeneration) return
      managedLoaded.value = false
      managedError.value = error instanceof Error ? error.message : '读取托管订阅列表失败'
      managedSubscriptions.value = []
    } finally {
      if (generation === loadGeneration) managedPending.value = false
    }
  }

  async function load(): Promise<void> {
    const generation = ++loadGeneration
    loading.value = true
    managedPending.value = false
    validationMessage.value = ''
    validationError.value = ''
    dnsDraftAdded.value = false
    try {
      let loaded: ConfigDocument | null = null
      try {
        loaded = await getJSON<ConfigDocument>('/api/v1/config')
      } catch (error) {
        if (!(error instanceof APIError && error.status === 404)) throw error
      }
      if (generation !== loadGeneration) return
      document.value = loaded
      content.value = loaded ? withDefaultDNS(loaded.content) : defaultConfiguration()
      originalContent.value = loaded?.content ?? ''
      dnsDraftAdded.value = content.value !== originalContent.value
      managedLoaded.value = false
      managedError.value = ''
      managedPending.value = true
      if (!loaded) notify.missingDraft()
      void loadManaged(generation)
    } catch (error) {
      if (generation === loadGeneration) {
        notify.error(error instanceof Error ? error.message : '读取配置失败')
      }
    } finally {
      if (generation === loadGeneration) loading.value = false
    }
  }

  async function validate(successMessage: string): Promise<void> {
    validating.value = true
    validationMessage.value = ''
    validationError.value = ''
    try {
      await postJSON('/api/v1/config/validate', { content: content.value })
      validationMessage.value = successMessage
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
    // 因此成功后只把快照记为已保存，dirty 会如实保留其后的新改动。
    const submitted = content.value
    const submittedManagedLoaded = managedLoaded.value
    const submittedManaged = managedDefinitions(managedForContent(submitted, managedSubscriptions.value))
    try {
      const payload: {
        content: string; expectedHash: string; apply: boolean
        managedSubscriptions?: ManagedSubscriptionDefinition[]
      } = { content: submitted, expectedHash: document.value?.hash || '', apply }
      if (submittedManagedLoaded) payload.managedSubscriptions = submittedManaged
      const result = await putJSON<ConfigSaveResult>('/api/v1/config', payload)
      originalContent.value = submitted
      dnsDraftAdded.value = false
      document.value = {
        path: document.value?.path || '/etc/dae/config.dae',
        content: submitted,
        hash: result.hash,
        size: new Blob([submitted]).size,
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
    managedSubscriptions, managedLoaded, managedPending, managedError,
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
