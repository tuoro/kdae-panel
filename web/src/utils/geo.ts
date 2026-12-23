import type { CustomGeoSource, CustomGeoSourceInput, GeoFile, GeoSource, GeoSourceInfo, GeoStatus, InstallJob, ScheduleStatus } from '../types/api'
import type { UiFact } from '../components/ui/UiFacts.vue'
import type { ConfirmRequest } from '../composables/useConfirm'
import { APIError } from '../api/client'
import { formatBytes, formatInterval, formatRecentTime } from './format'
import { jobBusy, jobFailed } from './job'
import type { Notice } from './notice'

/** 自动更新可以选的间隔（分钟）。 */
export const GEO_INTERVALS = [1440, 4320, 10080, 20160, 43200]

const sourceInfo = (status: GeoStatus, source?: GeoSource): GeoSourceInfo | undefined => status.sources.find((item) => item.source === source)

/** 「立即更新」用的来源：没有更新过就用默认的，来源被删了就没有。 */
export const geoCurrentSource = (status: GeoStatus): GeoSource | undefined => sourceInfo(status, status.managed?.source ?? status.defaultSource)?.source

export function geoFacts(status: GeoStatus, schedule?: ScheduleStatus): UiFact[] {
  const { managed } = status
  return [
    ...(managed ? [{ label: '来源', value: sourceInfo(status, managed.source)?.label ?? '已删除' }, { label: '版本', value: managed.tag }] : []),
    { label: '上次更新', value: managed ? formatRecentTime(managed.updatedAt) : '没有更新过', tail: managed && ' 更新' },
    ...(schedule ? [{ label: '自动更新', value: schedule.enabled ? formatInterval(schedule.intervalMinutes) : '不自动更新', tail: schedule.enabled ? '自动更新' : undefined }] : []),
  ]
}

/** 数据文件那一行最后一列：在哪里，以及更新后会不会换地方。 */
export function geoFilePlaces(file: GeoFile): string[] {
  const moves = file.targetPath !== file.path
  return [
    ...(file.present && file.path ? [file.path] : []),
    ...(moves ? [`更新后写到 ${file.targetPath}`] : []),
    ...(file.shadowed ?? []).map((path) => `另有一份没有用到：${path}`),
  ]
}

export interface GeoSourceRow {
  source: GeoSourceInfo
  using: boolean
  /** 这一行正在做或刚失败的任务。 */
  job?: InstallJob
}

export function geoSourceRows(status: GeoStatus, job?: InstallJob): GeoSourceRow[] {
  const shown = jobBusy(job) || jobFailed(job)
  return status.sources.map((source) => ({
    source, using: source.source === status.managed?.source, job: shown && job?.source === source.source ? job : undefined,
  }))
}

export function geoJobText(status: GeoStatus, job: InstallJob): string {
  if (job.phase === 'downloading') return '正在下载并校验'
  return status.serviceState === 'inactive' ? '正在写入' : '正在写入并重新加载 dae'
}

/** residual：有残留要处理；带 path 是恢复那一份，不带是全部清理。 */
export type GeoNotice = Notice & { residual?: { path?: string } }

/** 页头下面只说最要紧的一条。 */
export function geoNotice(status: GeoStatus, busy: boolean): GeoNotice | undefined {
  const { managed, residuals = [], problem, warnings } = status
  const lost = residuals.find((item) => item.restorable)
  if (lost) {
    return { tone: 'err', lines: [`${lost.targetPath} 不见了，还留着更新前的那一份。`], action: '恢复', residual: { path: lost.path } }
  }
  if (managed && !sourceInfo(status, managed.source)) return { lines: ['正在用的来源已经删掉了，不会再自动更新。在下面换一个来源。'] }
  // 任务进行中，中途的状态不是故障。
  if (busy) return undefined
  const unused = residuals.filter((item) => item.deletable)
  if (unused.length) {
    const size = formatBytes(unused.reduce((total, item) => total + item.size, 0))
    return { lines: [`上次更新中断，留下了 ${unused.length} 个用不到的文件（${size}），正在使用的数据不受影响。`], action: '清理', residual: {} }
  }
  if (residuals.length) return { tone: 'err', lines: [`${residuals[0].path} 不是普通文件，面板不敢动它。请到主机上处理后再更新。`] }
  const lines = [problem, ...warnings ?? []].filter((line) => line !== undefined)
  return lines.length ? { tone: problem ? 'err' : undefined, lines } : undefined
}

export function geoSwitchConfirm(status: GeoStatus, source: GeoSource): ConfirmRequest {
  const running = status.serviceState !== 'inactive'
  return {
    title: `切换到 ${sourceInfo(status, source)?.label}`,
    body: [
      running ? '会立即下载并重载 dae，已有连接不会断开。' : '会立即下载，dae 启动后生效。',
      `同名分类里的域名和现在的不完全一样，分流结果可能会变。${running ? '缺少规则用到的分类时，自动恢复现在的数据。' : 'dae 没有运行，查不出规则用到的分类在不在新数据里。'}`,
    ],
    confirmLabel: '切换',
  }
}

type GeoSourceField = keyof CustomGeoSourceInput
export type GeoSourceErrors = Partial<Record<GeoSourceField | 'other', string>>

/** 编辑来源时的几段。 */
export const GEO_SOURCE_PARTS: { key: GeoSourceField; label: string }[][] = [
  [{ key: 'label', label: '名称' }],
  [{ key: 'geoipUrl', label: 'geoip.dat 地址' }, { key: 'geoipSha256Url', label: 'geoip.dat 的 SHA-256 地址' }],
  [{ key: 'geositeUrl', label: 'geosite.dat 地址' }, { key: 'geositeSha256Url', label: 'geosite.dat 的 SHA-256 地址' }],
]

export const geoSourceInput = (source?: CustomGeoSource): CustomGeoSourceInput => ({
  label: source?.label ?? '',
  geoipUrl: source?.geoipUrl ?? '', geoipSha256Url: source?.geoipSha256Url ?? '',
  geositeUrl: source?.geositeUrl ?? '', geositeSha256Url: source?.geositeSha256Url ?? '',
})

/** 后端说了是哪个字段就放到那个框下面，没说就放在最下面。 */
export function geoSourceError(error: unknown): GeoSourceErrors {
  const { field } = ((error instanceof APIError && error.body.error?.details) || {}) as { field?: GeoSourceField }
  return { [field ?? 'other']: (error as Error).message }
}
