import { computed, ref, type Ref } from 'vue'
import { useMessage } from 'naive-ui'
import { postJSON } from '../api/client'
import type { ConnectionsResponse, NativeAPIResult } from '../types/api'
import { useConfirm } from './useConfirm'

/**
 * offer：这个版本的 dae 有 API，还没开启；restart：配置里开了，dae 还没重启；
 * none：已经在用，或这个版本没有 API。
 */
export type NativeAPIPrompt = 'offer' | 'restart' | 'none'

export function nativeAPIPrompt(data: ConnectionsResponse | null | undefined): NativeAPIPrompt {
  if (!data?.serviceRunning || data.source === 'api' || !data.nativeApi) return 'none'
  if (data.nativeApi.enabled) return data.nativeApi.reachable ? 'none' : 'restart'
  return data.nativeApi.supported ? 'offer' : 'none'
}

export interface NativeAPIOptions {
  /** 需要把失败原因放到页面自己的提示位时用；给了就不再弹消息。 */
  onError?: (message: string) => void
}

/** 连接活动页、概览页和节点页共用同一套说明和确认流程。 */
export function useNativeAPI(
  data: Ref<ConnectionsResponse | null | undefined>,
  reload: () => Promise<void>,
  options: NativeAPIOptions = {},
) {
  const confirm = useConfirm()
  const message = useMessage()
  const enabling = ref(false)
  const prompt = computed(() => nativeAPIPrompt(data.value))
  const actionLabel = computed(() => prompt.value === 'restart' ? '重启 dae' : '开启 API')

  async function enable() {
    enabling.value = true
    try {
      const result = await postJSON<NativeAPIResult>('/api/v1/connections/native-api')
      if (result.reachable || result.deferred) {
        if (!options.onError) message.success(result.message)
      } else if (options.onError) {
        options.onError(result.message)
      } else {
        message.warning(result.message)
      }
      await reload()
    } catch (error) {
      const text = error instanceof Error ? error.message : '开启 dae API 失败'
      if (options.onError) options.onError(text)
      else message.error(text, { duration: 15_000, closable: true })
      await reload()
    } finally {
      enabling.value = false
    }
  }

  function confirmEnable(run: () => Promise<void> = enable) {
    const restartOnly = prompt.value === 'restart'
    void confirm.ask({
      title: restartOnly ? '重启 dae' : '开启 dae 的 API',
      body: restartOnly
        ? '配置里已经开启 API，要重启 dae 才会生效。重启时现有连接会中断几秒。'
        : '面板会在 dae 配置里加上 api 设置（只允许本机访问，自动生成密钥），然后重启 dae。重启时现有连接会中断几秒。如果 dae 没能启动，会自动恢复原来的配置。日志级别保持不变。',
      confirmLabel: restartOnly ? '重启 dae' : '开启并重启 dae',
      cancelLabel: '取消',
    }).then((confirmed) => {
      if (confirmed) void run()
    })
  }

  return { prompt, actionLabel, enabling, confirmEnable, enable }
}
