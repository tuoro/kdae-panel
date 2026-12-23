import type { PanelUpdatePayload } from '../types/api'
import type { UiFact } from '../components/ui/UiFacts.vue'
import { formatRecentTime } from './format'

export interface PanelUpdateView {
  /** 页头里的那个词。 */
  word: string
  dot?: UiFact['dot']
  title: string
  notes: string[]
  /** 有新版本时才有。 */
  version?: string
  /** 有新版本，但不能在网页上更新。 */
  blocked?: boolean
}

/** 版本检查的结果写成页面上的字；error 是这次请求本身的错误。 */
export function panelUpdateView(payload?: PanelUpdatePayload, error = ''): PanelUpdateView {
  const { check, status } = payload ?? {}
  const checked = check ? [`现在是 ${check.current}，${formatRecentTime(check.checkedAt)} 检查`] : []
  const failed = error || check?.error
  if (failed) return { word: '检查失败', dot: 'err', title: `检查失败：${failed}`, notes: checked }
  if (!check) return { word: '—', title: '正在读取版本信息', notes: [] }
  if (check.latest && check.updateAvailable) {
    const problem = status?.updatable ? '' : status?.problem || '这个部署不能在网页上更新面板'
    return { word: '有新版本', dot: 'warn', title: `有新版本 ${check.latest}`, notes: problem ? [...checked, problem] : checked, version: check.latest, blocked: Boolean(problem) }
  }
  if (check.latest) return { word: '已是最新', dot: 'ok', title: '已是最新', notes: checked }
  // 没有错误也没有最新版本：开发版没有可以比较的版本号，其余是检查被关掉了。
  return /^v?\d+\.\d+\.\d+/.test(check.current)
    ? { word: '不检查', dot: 'off', title: '不检查更新', notes: ['安装时的配置关掉了更新检查'] }
    : { word: '开发版', dot: 'off', title: '开发版不检查更新', notes: [`现在是 ${check.current}，没有可以比较的版本号`] }
}

/** 说明指向这个版本，不是 latest：预发布版不在 latest 里。 */
export const panelReleaseUrl = (version: string): string =>
  `https://github.com/tuoro/kdae-panel/releases/tag/${encodeURIComponent(version)}`
