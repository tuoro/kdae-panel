import { injectConfigDraft, type ConfigDraft } from './useConfigDraft'
import { useConfirm } from './useConfirm'

/** 重新读取前确认会丢掉用户改动；草稿和旧页共用。 */
export function useConfigReload(existing?: ConfigDraft) {
  const draft = existing ?? injectConfigDraft()
  const confirm = useConfirm()
  return async function reloadConfig(): Promise<boolean> {
    if (draft.userDirty.value) {
      const ok = await confirm.ask({
        title: '重新读取配置？',
        body: `重新读取磁盘上的配置会丢掉还没保存的 ${draft.changes.value}修改。`,
        confirmLabel: '重新读取',
        cancelLabel: '取消',
        destructive: true,
      })
      if (!ok) return false
    }
    await draft.load()
    return true
  }
}
