import type { CustomGeoSource, CustomGeoSourceInput, GeoFile, GeoSource, GeoSourceInfo, GeoStatus, InstallJob, ScheduleStatus } from '../types/api'
import type { UiFact } from '../components/ui/UiFacts.vue'
import { APIError } from '../api/client'
import { formatBytes, formatInterval, formatRecentTime } from './format'
import { jobBusy, jobFailed } from './job'
import type { Notice } from './notice'

/** 自动更新可以选的间隔（分钟）。 */
export const GEO_INTERVALS = [1440, 4320, 10080, 20160, 43200]

/** 页头：来源、版本、上次更新、自动更新。没有更新过就没有前两项。 */
export function geoFacts(status: GeoStatus, schedule?: ScheduleStatus): UiFact[] {
  const { managed } = status
  const source = managed && status.sources.find((item) => item.source === managed.source)
  const facts: UiFact[] = managed
    ? [{ label: '来源', value: source?.label ?? '已删除的来源' }, { label: '版本', value: managed.tag }]
    : []
  facts.push({ label: '上次更新', value: managed ? formatRecentTime(managed.updatedAt) : '没有更新过', tail: managed ? '更新' : undefined })
  if (schedule) {
    facts.push(schedule.enabled
      ? { label: '自动更新', value: formatInterval(schedule.intervalMinutes), tail: '自动更新' }
      : { label: '自动更新', value: '不自动更新' })
  }
  return facts
}

export interface GeoFileRow {
  name: string
  missing: boolean
  size: string
  time: string
  path: string
  notes: string[]
}

export function geoFileRows(files: GeoFile[]): GeoFileRow[] {
  return files.map((file) => ({
    name: file.name,
    missing: !file.present,
    size: file.present ? formatBytes(file.size) : '没有安装',
    time: file.present ? formatRecentTime(file.modTime) : '',
    path: file.path ?? '',
    notes: [
      ...(file.targetPath && file.targetPath !== file.path ? [`下次会写到别的地方：${file.targetPath}`] : []),
      ...(file.shadowed?.length ? [`有被遮住的同名文件：${file.shadowed.join('、')}`] : []),
    ],
  }))
}

export interface GeoSourceRow {
  source: GeoSourceInfo
  using: boolean
  /** 这一行上正在做或刚失败的任务。 */
  job?: InstallJob
  /** 任务是更新当前来源还是切换来源。 */
  verb: '更新' | '切换'
  /** 任务进行时写的字。 */
  text: string
}

export function geoSourceRows(status: GeoStatus, job?: InstallJob): GeoSourceRow[] {
  const task = jobBusy(job) || jobFailed(job) ? job : undefined
  return status.sources.map((source) => {
    const using = source.source === status.managed?.source
    return {
      source,
      using,
      job: task?.source === source.source ? task : undefined,
      verb: using ? '更新' : '切换',
      text: task?.phase === 'downloading' ? '正在下载并校验'
        : status.serviceState === 'inactive' ? '正在写入，dae 启动后生效' : '正在写入并重新加载 dae',
    }
  })
}

export type GeoNotice = Notice & {
  /** 按钮要做的事。 */
  act?: 'cleanup' | 'restore'
  /** 要恢复的那一份。 */
  path?: string
}

const basename = (path: string): string => path.split(/[\\/]/).pop() || path

/** 页头下面只说最要紧的一条：来源不见了、残留、其他 problem。 */
export function geoNotice(status: GeoStatus, job?: InstallJob): GeoNotice | undefined {
  const { managed } = status
  if (managed && !status.sources.some((item) => item.source === managed.source)) {
    return { lines: ['正在用的来源已经被删掉，自动更新不会运行。在下面选一个来源切换。'] }
  }
  const residuals = status.residuals ?? []
  const restorable = residuals.filter((item) => item.restorable)
  if (restorable.length) {
    const names = [...new Set(restorable.map((item) => basename(item.targetPath || item.path.replace(/\.kdae-panel-previous$/, ''))))]
    return { tone: 'err', lines: [`${names.join('、')} 不见了，还留着更新前的一份。`], action: '恢复', act: 'restore', path: restorable[0].path }
  }
  const cleanable = residuals.filter((item) => item.deletable)
  if (cleanable.length) {
    const size = cleanable.reduce((total, item) => total + item.size, 0)
    return { lines: [`上次更新中断，留下了 ${cleanable.length} 个临时文件（${formatBytes(size)}），正在使用的数据不受影响。`], action: '清理', act: 'cleanup' }
  }
  if (residuals.length) {
    return { tone: 'err', lines: [`请到主机上检查这些残留文件：${residuals.map((item) => item.path).join('、')}`] }
  }
  // 任务进行中，中途的状态不是故障。
  if (!jobBusy(job)) {
    const lines = [...(status.problem ? [status.problem] : []), ...(status.warnings ?? [])]
    if (lines.length) return { tone: status.problem ? 'err' : undefined, lines }
  }
  return undefined
}

/** 切换到另一个来源前的两段确认。dae 没运行时不会 reload，也就检查不了规则用到的分类。 */
export function geoSwitchConfirm(status: GeoStatus, source: GeoSource) {
  const label = status.sources.find((item) => item.source === source)?.label ?? source
  const inactive = status.serviceState === 'inactive'
  return {
    title: `切换到 ${label}`,
    body: inactive
      ? ['会立即下载，dae 启动后生效。', '同名分类里的域名和现在的不完全一样，分流结果可能会变。dae 没有运行，检查不了规则用到的分类，请确认规则在新来源下仍然成立。']
      : ['会立即下载并重载 dae，已有连接不会断开。', '同名分类里的域名和现在的不完全一样，分流结果可能会变。缺少规则用到的分类时，自动恢复现在的数据。'],
    confirmLabel: '切换',
  }
}

export const GEO_SOURCE_FIELDS = ['label', 'geoipUrl', 'geoipSha256Url', 'geositeUrl', 'geositeSha256Url'] as const
export type GeoSourceField = typeof GEO_SOURCE_FIELDS[number]

/** 后端指出哪个字段就放到那个框下面，指不出就整句放在最下面。 */
export function geoFieldError(error: unknown): { field?: GeoSourceField; message: string } {
  const message = error instanceof Error ? error.message : '保存失败'
  const details = error instanceof APIError ? error.body.error?.details : undefined
  const field = details && typeof details === 'object' ? (details as { field?: unknown }).field : undefined
  return { field: GEO_SOURCE_FIELDS.includes(field as GeoSourceField) ? field as GeoSourceField : undefined, message }
}

export function geoSourceInput(source?: CustomGeoSource): CustomGeoSourceInput {
  return source
    ? { label: source.label, geoipUrl: source.geoipUrl, geoipSha256Url: source.geoipSha256Url, geositeUrl: source.geositeUrl, geositeSha256Url: source.geositeSha256Url }
    : { label: '', geoipUrl: '', geoipSha256Url: '', geositeUrl: '', geositeSha256Url: '' }
}
