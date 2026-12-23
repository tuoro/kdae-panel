import { injectConfigDraft, type ConfigDraft } from './useConfigDraft'
import { useConfirm } from './useConfirm'
import { lineDiff } from '../utils/lineDiff'

/** 重新读取前确认会丢掉用户改动；草稿和旧页共用。 */
export function useConfigReload(existing?: ConfigDraft) {
  const draft = existing ?? injectConfigDraft()
  const confirm = useConfirm()
  return async function reloadConfig(): Promise<boolean> {
    if (draft.userDirty.value) {
      const diff = lineDiff(draft.document.value?.content ?? '', draft.content.value)
      const count = diff === null ? '多处修改' : `${diff.changes} 处修改`
      const ok = await confirm.ask({
        title: '重新读取配置？',
        body: `重新读取磁盘上的配置会丢掉还没保存的 ${count}。`,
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
