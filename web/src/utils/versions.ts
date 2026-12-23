import type { InstallJob, InstallProvision, InstallStatus, UpstreamSource, UpstreamVersion, VersionListResponse } from '../types/api'
import type { UiFact } from '../components/ui/UiFacts.vue'
import { formatBytes } from './format'
import { jobBusy, jobFailed } from './job'
import type { Notice } from './notice'
import { kernelVersion } from './overview'

export type VersionLists = Partial<Record<UpstreamSource, VersionListResponse>>
type Which = { source?: string; ref?: string }

export const SOURCE_NAMES: Record<UpstreamSource, string> = { kdae: 'kdae', official: '官方 dae' }

const same = (left?: Which, right?: Which): boolean => !!left?.ref && left.ref === right?.ref && left.source === right.source

/** 面板装的是哪个版本；装好以后被别的程序替换过就不算数了。 */
export function installed(status: InstallStatus) {
  const { managed, drifted } = status
  return !drifted && managed?.source && managed.ref ? { source: managed.source, ref: managed.ref, label: managed.label || managed.ref } : undefined
}

export const versionLabel = (status: InstallStatus): string => installed(status)?.label ?? (kernelVersion(status.version) || '未知')

/** 第一个能装的正式版。列表没读全时不知道哪个最新。 */
const latest = (list?: VersionListResponse) => list && !list.error ? list.versions.find((version) => version.installable && !version.prerelease) : undefined

/** 有没有比现在更新的版本；装的是什么、最新是哪个，有一样不清楚就是 undefined。 */
export function hasUpdate(status: InstallStatus, lists: VersionLists): boolean | undefined {
  const current = installed(status)
  const list = current && lists[current.source]
  const newest = latest(list)
  if (!list || !newest) return undefined
  // 列表从新到旧排；装着更新的预发布版时，最新的正式版不算更新。
  const position = list.versions.findIndex((version) => same(version, current))
  return position < 0 || position > list.versions.indexOf(newest)
}

const isInstalled = (status: InstallStatus): boolean => status.serviceActive || status.ready || status.present

export function versionFacts(status: InstallStatus, lists: VersionLists): UiFact[] {
  const architecture = { label: '架构', value: status.managed?.platform || status.architecture || status.platform }
  if (!isInstalled(status)) return [{ label: '状态', value: '未安装', dot: 'off' }, architecture]
  const current = installed(status)
  const update = hasUpdate(status, lists)
  return [
    status.serviceActive ? { label: '状态', value: '运行中', dot: 'ok' } : { label: '状态', value: '没有运行', dot: 'off' },
    { label: '版本', value: versionLabel(status) },
    { label: '来源', value: current ? SOURCE_NAMES[current.source] : '不是由面板安装' },
    architecture,
    ...(update === undefined ? [] : [update ? { label: '更新', value: '有新版本', dot: 'warn' } as const : { label: '更新', value: '已是最新', dot: 'ok' } as const]),
  ]
}

export interface VersionRow {
  version: UpstreamVersion
  tags: { text: string; tone?: 'ok' | 'warn' | 'err' }[]
  text: string
  /** 这一行正在进行或者刚失败的任务。 */
  job?: InstallJob
  action?: '更新' | '切换' | '安装'
  primary: boolean
  deletable: boolean
}

const DAY = 86_400_000

function expiry(version: UpstreamVersion): VersionRow['tags'] {
  if (!version.installable) return [{ text: '已过期', tone: 'err' }]
  const days = Math.ceil((Date.parse(version.expiresAt ?? '') - Date.now()) / DAY)
  return days <= 14 ? [{ text: `${days} 天后过期`, tone: 'warn' }] : []
}

/** 列表里的一行行。顺序照接口给的；默认显示前 6 个，再加上正在用的、已下载的和任务所在的。 */
export function versionRows(status: InstallStatus, lists: VersionLists, source: UpstreamSource, job?: InstallJob, all = true): VersionRow[] {
  const list = lists[source]
  const current = installed(status)
  const task = (jobBusy(job) || jobFailed(job)) && job?.source === source ? job : undefined
  const versions = [...list?.versions ?? []]
  if (task?.ref && !versions.some((version) => same(version, task))) {
    versions.unshift({ source, ref: task.ref, label: task.label || task.ref, publishedAt: '', installable: true })
  }
  const newest = latest(list)
  const update = current?.source === source && hasUpdate(status, lists)
  const main = !status.ready ? newest ?? versions.find((version) => version.installable) : update ? newest : undefined

  return versions
    .filter((version, index) => all || index < 6 || version.cached || same(version, current) || same(version, task))
    .map((version) => {
      const using = same(version, current)
      return {
        version,
        tags: [
          ...(version === newest ? [{ text: '最新', tone: update ? 'warn' : undefined } as const] : []),
          ...(using ? [{ text: '使用中', tone: 'ok' } as const] : version.cached ? [{ text: '已下载' }] : []),
          ...(version.prerelease ? [{ text: '预发布', tone: 'warn' } as const] : []),
          ...expiry(version),
        ],
        text: version.cachedOnly ? `保存在本机，${formatBytes(version.cachedBytes)}` : version.description || version.note || '',
        job: same(version, task) ? task : undefined,
        action: using || !version.installable ? undefined : !status.ready ? '安装' : version === main ? '更新' : '切换',
        primary: version === main,
        deletable: !!version.cached && !using,
      }
    })
}

/** 回退和卸载没有对应的版本，写在页头下面。 */
function jobNotice(job?: InstallJob): Notice | undefined {
  if (!job || job.source) return undefined
  const name = job.label === '卸载 dae' ? '卸载' : '回退'
  if (jobBusy(job)) return { tone: 'off', lines: [`正在${name}…`] }
  return jobFailed(job) ? { tone: 'err', lines: [`${name}失败：${job.error || '未知原因'}`] } : undefined
}

/** 页头下面只说最要紧的一条。 */
export function versionNotice(status: InstallStatus, provision?: InstallProvision, job?: InstallJob, list?: VersionListResponse, hasToken = false): Notice | undefined {
  const task = jobNotice(job)
  if (task) return task
  // 任务进行中，中途的状态不是故障。
  if (!jobBusy(job)) {
    if (!isInstalled(status) && provision) {
      return provision.possible
        ? { tone: 'off', lines: ['这台机器还没有安装 dae，选一个版本安装。装好后不会自动启动，先写好配置再启动。'] }
        : { lines: provision.blockers?.length ? provision.blockers : ['现在不能安装 dae。'] }
    }
    const lines = [
      ...(status.problem ? [status.problem] : []),
      ...(status.drifted ? [`${status.binaryPath} 被面板以外的程序替换过，现在的版本以 dae 自己报的为准。`] : []),
      ...status.warnings ?? [],
    ]
    if (lines.length) return { tone: status.problem ? 'err' : undefined, lines }
  }
  if (list?.limited) {
    const text = 'GitHub 限制了请求次数，暂时只能显示已下载的版本。'
    return hasToken ? { lines: [text] } : { lines: [`${text}填写 Token 可以提高上限。`], action: '填写 Token' }
  }
  return list?.error ? { tone: 'err', lines: [`读不到版本列表：${list.error}`], action: '重试' } : undefined
}
