import type { InstallJob } from '../types/api'

export const jobBusy = (job?: InstallJob): boolean => job?.phase === 'downloading' || job?.phase === 'applying'
export const jobFailed = (job?: InstallJob): boolean => job?.phase === 'failed'

/** 后端的错误是「原因：dae 的原话」，拆成两行显示；拆不开就整句放在第一行。 */
export function splitError(error?: string): [reason: string, detail?: string] {
  const text = error?.trim() || '未知原因'
  const match = text.match(/^(.+?)(?:：|: )(.+)$/s)
  return match ? [match[1], match[2]] : [text]
}
