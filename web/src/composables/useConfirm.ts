import { readonly, ref } from 'vue'

export interface ConfirmRequest {
  title: string
  /** 一段文字，或每项各自成一个 `<p>` 的多段说明。 */
  body: string | readonly string[]
  confirmLabel: string
  cancelLabel?: string
  items?: string[]
  destructive?: boolean
}

interface PendingConfirm extends ConfirmRequest {
  resolve: (confirmed: boolean) => void
}

const pending = ref<PendingConfirm | null>(null)

// 原生 dialog 确认框；同一时刻只允许一个待答复请求，避免前一个调用方永远等不到结果。
export function useConfirm() {
  return {
    pending: readonly(pending),
    ask(request: ConfirmRequest): Promise<boolean> {
      if (pending.value) return Promise.resolve(false)
      return new Promise<boolean>((resolve) => {
        pending.value = { ...request, resolve }
      })
    },
    settle(confirmed: boolean): void {
      const current = pending.value
      pending.value = null
      current?.resolve(confirmed)
    },
  }
}
