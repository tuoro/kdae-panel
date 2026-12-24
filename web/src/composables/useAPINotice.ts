import { computed, ref, watch, type Ref } from 'vue'
import { getJSON, SLOW_POLL_TIMEOUT_MS } from '../api/client'
import type { ConnectionsResponse } from '../types/api'
import { apiNotice, type APIProblem, type APINoticeOptions } from '../utils/apiNotice'
import { useNativeAPI } from './useNativeAPI'

/** 读接口失败时重新问一次 dae 的状态，决定说哪句话、要不要给「开启 API」或「重试」。 */
export function useAPINotice(
  failure: Ref<APIProblem | null>,
  reload: () => Promise<void>,
  options: APINoticeOptions,
) {
  const connections = ref<ConnectionsResponse | null | undefined>()
  const enableError = ref('')
  const { prompt, actionLabel, enabling, confirmEnable } = useNativeAPI(connections, reload, (message) => { enableError.value = message })
  const notice = computed(() => apiNotice(failure.value, connections.value, prompt.value, options))
  // 每次读失败都重新问一次 dae 的状态，说明文字跟着变，不用手动刷新
  watch(failure, async (failure) => {
    if (failure) connections.value = await getJSON<ConnectionsResponse>('/api/v1/connections', { timeoutMs: SLOW_POLL_TIMEOUT_MS }).catch(() => null)
  })
  return { notice, enableError, actionLabel, enabling, confirmEnable, reload }
}

export type APINoticeState = ReturnType<typeof useAPINotice>
