import { computed, ref, type Ref } from 'vue'
import { useDialog, useMessage } from 'naive-ui'
import { postJSON } from '../api/client'
import type { ConnectionsResponse, NativeAPIResult } from '../types/api'

/**
 * offer：这个版本的 dae 有 API，还没开启；restart：配置里开了，dae 还没重启；
 * none：已经在用，或这个版本没有 API。
 */
export type NativeAPIPrompt = 'offer' | 'restart' | 'none'

export function nativeAPIPrompt(data: ConnectionsResponse | null): NativeAPIPrompt {
  if (!data?.serviceRunning || data.source === 'api' || !data.nativeApi) return 'none'
  if (data.nativeApi.enabled) return data.nativeApi.reachable ? 'none' : 'restart'
  return data.nativeApi.supported ? 'offer' : 'none'
}

/** 连接活动页与概览页共用同一套说明和确认流程。 */
export function useNativeAPI(data: Ref<ConnectionsResponse | null>, reload: () => Promise<void>) {
  const dialog = useDialog()
  const message = useMessage()
  const enabling = ref(false)
  const prompt = computed(() => nativeAPIPrompt(data.value))
  const actionLabel = computed(() => prompt.value === 'restart' ? '重启 dae' : '开启 API')

  async function enable() {
    enabling.value = true
    try {
      const result = await postJSON<NativeAPIResult>('/api/v1/connections/native-api')
      if (result.reachable || result.deferred) message.success(result.message)
      else message.warning(result.message)
      await reload()
    } catch (error) {
      // 失败信息里有是否已恢复原配置，停留久一点，也允许手动关掉。
      message.error(error instanceof Error ? error.message : '开启 dae API 失败', { duration: 15_000, closable: true })
      await reload()
    } finally {
      enabling.value = false
    }
  }

  function confirmEnable() {
    const restartOnly = prompt.value === 'restart'
    dialog.warning({
      title: restartOnly ? '重启 dae' : '开启 dae 的 API',
      content: restartOnly
        ? '配置里已经开启 API，要重启 dae 才会生效。重启时现有连接会中断几秒。'
        : '面板会在 dae 配置里加上 api 设置（只允许本机访问，自动生成密钥），然后重启 dae。重启时现有连接会中断几秒。如果 dae 没能启动，会自动恢复原来的配置。日志级别保持不变。',
      positiveText: restartOnly ? '重启 dae' : '开启并重启 dae',
      negativeText: '取消',
      // 不返回 Promise：重启要等十几秒，让对话框先关掉，进度显示在按钮上。
      onPositiveClick: () => { void enable() },
    })
  }

  return { prompt, actionLabel, enabling, confirmEnable }
}
