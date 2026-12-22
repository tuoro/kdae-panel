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
import { managedDefinitions, managedForContent, managedSnapshot } from '../utils/managedSubscriptions'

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
  const originalManaged = ref('[]')
  const managedLoaded = ref(false)
  const managedError = ref('')
  const validationMessage = ref('')
  const validationError = ref('')
  const dnsDraftAdded = ref(false)
  let alive = true
  let loadGeneration = 0

  const dirty = computed(() => content.value !== originalContent.value
    || (managedLoaded.value && managedSnapshot(managedSubscriptions.value) !== originalManaged.value))
  const unparsedLines = computed(
    () => readSection(content.value, 'global').unparsedLines
      + readSection(content.value, 'node').unparsedLines
      + readSection(content.value, 'subscription').unparsedLines,
  )

  async function loadManaged(generation: number, sourceContent: string): Promise<void> {
    try {
      const managed = await getJSON<ManagedSubscriptionsResponse>('/api/v1/subscriptions/managed')
      if (!alive || generation !== loadGeneration) return
      managedLoaded.value = true
      managedError.value = ''
      managedSubscriptions.value = managedForContent(sourceContent, managed.subscriptions)
      originalManaged.value = managedSnapshot(managedSubscriptions.value)
    } catch (error) {
      if (!alive || generation !== loadGeneration) return
      managedLoaded.value = false
      managedError.value = error instanceof Error ? error.message : '读取托管订阅列表失败'
      managedSubscriptions.value = []
      originalManaged.value = '[]'
    }
  }

  async function load(): Promise<void> {
    const generation = ++loadGeneration
    loading.value = true
    validationMessage.value = ''
    validationError.value = ''
    dnsDraftAdded.value = false
    try {
      const loaded = await getJSON<ConfigDocument>('/api/v1/config')
      if (!alive || generation !== loadGeneration) return
      document.value = loaded
      content.value = withDefaultDNS(loaded.content)
      originalContent.value = loaded.content
      dnsDraftAdded.value = content.value !== loaded.content
      managedLoaded.value = false
      managedError.value = ''
      managedSubscriptions.value = []
      originalManaged.value = '[]'
      loading.value = false
      void loadManaged(generation, loaded.content)
    } catch (error) {
      if (!alive || generation !== loadGeneration) return
      if (error instanceof APIError && error.status === 404) {
        document.value = null
        content.value = defaultConfiguration()
        originalContent.value = ''
        dnsDraftAdded.value = true
        managedLoaded.value = false
        managedError.value = ''
        managedSubscriptions.value = []
        originalManaged.value = '[]'
        loading.value = false
        notify.missingDraft()
        void loadManaged(generation, content.value)
      } else {
        notify.error(error instanceof Error ? error.message : '读取配置失败')
      }
    } finally {
      if (alive && generation === loadGeneration) loading.value = false
    }
  }

  async function validate(successMessage: string): Promise<boolean> {
    validating.value = true
    validationMessage.value = ''
    validationError.value = ''
    try {
      await postJSON('/api/v1/config/validate', { content: content.value })
      if (!alive) return false
      validationMessage.value = successMessage
      notify.success('配置校验通过')
      return true
    } catch (error) {
      if (!alive) return false
      validationError.value = error instanceof Error ? error.message : '配置校验失败'
      return false
    } finally {
      if (alive) validating.value = false
    }
  }

  async function save(apply: boolean): Promise<void> {
    if (saving.value || loading.value) return
    saving.value = true
    validationMessage.value = ''
    validationError.value = ''
    // 提交的是点击那一刻的快照。请求在途时用户可能继续编辑，
    // 因此成功后只把快照记为已保存，dirty 会如实保留其后的新改动。
    const submitted = content.value
    const submittedManagedLoaded = managedLoaded.value
    const submittedManaged = managedDefinitions(managedForContent(submitted, managedSubscriptions.value))
    try {
      const payload: {
        content: string
        expectedHash: string
        apply: boolean
        managedSubscriptions?: ManagedSubscriptionDefinition[]
      } = {
        content: submitted,
        expectedHash: document.value?.hash || '',
        apply,
      }
      if (submittedManagedLoaded) payload.managedSubscriptions = submittedManaged
      const result = await putJSON<ConfigSaveResult>('/api/v1/config', payload)
      if (!alive) return
      originalContent.value = submitted
      if (submittedManagedLoaded) {
        originalManaged.value = managedSnapshot(submittedManaged)
        managedSubscriptions.value = managedForContent(content.value, managedSubscriptions.value)
      }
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
    } catch (error) {
      if (!alive) return
      if (error instanceof APIError && error.status === 409) {
        notify.conflict()
      } else {
        validationError.value = error instanceof Error ? error.message : '保存配置失败'
        if (error instanceof APIError && error.code === 'configuration_apply_failed') {
          await load()
        }
      }
    } finally {
      if (alive) saving.value = false
    }
  }

  function dispose(): void {
    alive = false
  }

  return {
    loading,
    validating,
    saving,
    document,
    content,
    originalContent,
    managedSubscriptions,
    originalManaged,
    managedLoaded,
    managedError,
    validationMessage,
    validationError,
    dnsDraftAdded,
    dirty,
    unparsedLines,
    load,
    validate,
    save,
    dispose,
  }
}

export type ConfigDraft = ReturnType<typeof useConfigDraft>

export const configDraftKey: InjectionKey<ConfigDraft> = Symbol('configDraft')

export function injectConfigDraft(): ConfigDraft {
  const draft = inject(configDraftKey)
  if (!draft) throw new Error('配置草稿只能在外壳配置区中使用')
  return draft
}
