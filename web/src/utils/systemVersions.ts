import type { InstallJob, InstallProvision, InstallStatus, UpstreamSource, UpstreamVersion } from '../types/api'
import { formatBytes } from './format'
import { kernelVersion } from './overview'

/* ---- 状态与页头事实 ---- */

export type DaeState = 'running' | 'stopped' | 'not-installed'
export type FactTone = 'ok' | 'warn' | 'err' | 'off'

export interface VersionFact {
  label: string
  value: string
  dot?: FactTone
}

export interface VersionListSnapshot {
  versions: readonly UpstreamVersion[]
  error?: string
  limited?: boolean
  /** 至少成功或失败地读过一次；没读过时不能拿空数组当「已是最新」。 */
  loaded: boolean
}

export type VersionLists = Partial<Record<UpstreamSource, VersionListSnapshot>>

export interface InstalledVersion {
  source: UpstreamSource
  ref: string
  label: string
}

export const DEFAULT_VISIBLE_VERSIONS = 6

export function isUpstreamSource(value: unknown): value is UpstreamSource {
  return value === 'kdae' || value === 'official'
}

/** 页头的「来源」写 kdae / 官方 dae。 */
export function sourceName(source: UpstreamSource): string {
  return source === 'official' ? '官方 dae' : 'kdae'
}

export function daeState(status: InstallStatus): DaeState {
  if (status.serviceActive) return 'running'
  if (status.ready || status.present) return 'stopped'
  return 'not-installed'
}

export function listComplete(snapshot: VersionListSnapshot | undefined): snapshot is VersionListSnapshot {
  return !!snapshot && snapshot.loaded && !snapshot.error && !snapshot.limited
}

/** 第一个能装的、不是预发布的。顺序照接口给的。 */
export function latestInstallable(versions: readonly UpstreamVersion[]): UpstreamVersion | null {
  return versions.find((version) => version.installable && !version.prerelease) ?? null
}

/**
 * 面板装的那个版本（来源 + ref + 列表里的名称）。
 * 被外部替换、没有面板记录、来源不明都算「不知道」，不能拿它比较更新。
 */
export function currentInstall(status: InstallStatus, lists: VersionLists): InstalledVersion | null {
  if (status.drifted) return null
  const managed = status.managed
  if (!managed || !isUpstreamSource(managed.source)) return null
  const list = lists[managed.source]?.versions ?? []
  const matched = (managed.ref ? list.find((version) => version.ref === managed.ref) : undefined)
    ?? (managed.label ? list.find((version) => version.label === managed.label) : undefined)
  const ref = managed.ref || matched?.ref || ''
  if (!ref) return null
  return {
    source: managed.source,
    ref,
    label: matched?.label || managed.label || managed.ref || ref,
  }
}

export function currentVersionLabel(status: InstallStatus, lists: VersionLists): string {
  if (!status.drifted) {
    const installed = currentInstall(status, lists)
    if (installed) return installed.label
    const fallback = status.managed?.label || status.managed?.ref
    if (fallback) return fallback
  }
  // 不是面板安装的，或是被外部替换过的，以 dae 自己报的为准。
  return kernelVersion(status.version) || '—'
}

export function currentSourceLabel(status: InstallStatus): string {
  if (!status.drifted && isUpstreamSource(status.managed?.source)) return sourceName(status.managed.source)
  return '不是由面板安装'
}

/** 装的是哪个构建；没有面板记录里的 platform 就用本机架构。 */
export function currentPlatform(status: InstallStatus): string {
  return status.managed?.platform || status.architecture || status.platform || '—'
}

export type UpdateState = 'new' | 'latest'

/**
 * 「有新版本」只在装的是什么、来源是哪个都知道，没被外部替换，
 * 那个来源的列表完整读到，而且最新候选不是当前这个时成立；否则没有这项事实。
 */
export function updateState(status: InstallStatus, lists: VersionLists): UpdateState | undefined {
  const installed = currentInstall(status, lists)
  if (!installed) return undefined
  const snapshot = lists[installed.source]
  if (!listComplete(snapshot)) return undefined
  const latest = latestInstallable(snapshot.versions)
  if (!latest) return undefined
  return latest.ref === installed.ref && latest.source === installed.source ? 'latest' : 'new'
}

export function headerFacts(status: InstallStatus, lists: VersionLists): VersionFact[] {
  const state = daeState(status)
  if (state === 'not-installed') {
    return [
      { label: '状态', value: '未安装', dot: 'off' },
      { label: '架构', value: currentPlatform(status) },
    ]
  }
  const facts: VersionFact[] = [
    { label: '状态', value: state === 'running' ? '运行中' : '没有运行', dot: state === 'running' ? 'ok' : 'off' },
    { label: '版本', value: currentVersionLabel(status, lists) },
    { label: '来源', value: currentSourceLabel(status) },
    { label: '架构', value: currentPlatform(status) },
  ]
  const update = updateState(status, lists)
  if (update === 'new') facts.push({ label: '更新', value: '有新版本', dot: 'warn' })
  else if (update === 'latest') facts.push({ label: '更新', value: '已是最新', dot: 'ok' })
  return facts
}

/* ---- 列表里的标签与说明 ---- */

export type VersionTagTone = 'plain' | 'ok' | 'warn' | 'err'

export interface VersionTag {
  label: string
  tone: VersionTagTone
}

export interface VersionTagContext {
  installed: InstalledVersion | null
  latest: UpstreamVersion | null
  listComplete: boolean
  now: number
}

export function sameVersion(left: { source: UpstreamSource; ref: string }, right: { source: UpstreamSource; ref: string }): boolean {
  return left.source === right.source && left.ref === right.ref
}

export function expiryTag(version: UpstreamVersion, now: number): VersionTag | null {
  if (version.expiresAt) {
    const at = Date.parse(version.expiresAt)
    if (!Number.isNaN(at)) {
      const days = Math.ceil((at - now) / 86_400_000)
      if (days <= 0) return { label: '已过期', tone: 'err' }
      if (days <= 14) return { label: `${days} 天后过期`, tone: 'warn' }
    }
  }
  if (!version.installable) return { label: '已过期', tone: 'err' }
  return null
}

export function versionTags(version: UpstreamVersion, context: VersionTagContext): VersionTag[] {
  const inUse = !!context.installed && sameVersion(context.installed, version)
  const tags: VersionTag[] = []
  if (context.listComplete && context.latest && sameVersion(context.latest, version)) {
    // 装的就是这个来源、又不是最新时用提醒色；没装或装的是别的来源就普通。
    tags.push({
      label: '最新',
      tone: context.installed?.source === version.source && !inUse ? 'warn' : 'plain',
    })
  }
  if (inUse) tags.push({ label: '使用中', tone: 'ok' })
  else if (version.cached) tags.push({ label: '已下载', tone: 'plain' })
  if (version.prerelease) tags.push({ label: '预发布', tone: 'warn' })
  const expiry = expiryTag(version, context.now)
  if (expiry) tags.push(expiry)
  return tags
}

/** 中间一列：cachedOnly 写本机大小；没有提交说明就把不可装的原因（note）拿出来。 */
export function versionDescription(version: UpstreamVersion): string {
  if (version.cachedOnly) return `保存在本机，${formatBytes(version.cachedBytes)}`
  return version.description || version.note || ''
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** 今年写 12-18 15:46，跨年写 2025-11-04 04:57（与样稿一致）。 */
export function formatVersionTime(value: string | undefined, now = Date.now()): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  const day = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  if (date.getFullYear() === new Date(now).getFullYear()) return `${day} ${time}`
  return `${date.getFullYear()}-${day} ${time}`
}

/* ---- 默认显示哪些行 ---- */

export interface DefaultVisibleOptions {
  installed?: { source: UpstreamSource; ref: string } | null
  task?: { source?: string; ref?: string } | null
  limit?: number
  showAll?: boolean
}

/**
 * 顺序照接口给的，不把已下载的提到前面。
 * 先显示前 limit 个，再加上正在用的、已下载的和任务所在的那一行（被折叠了也要看得见）。
 */
export function defaultVisibleVersions(
  versions: readonly UpstreamVersion[],
  options: DefaultVisibleOptions = {},
): UpstreamVersion[] {
  if (options.showAll) return [...versions]
  const limit = options.limit ?? DEFAULT_VISIBLE_VERSIONS
  return versions.filter((version, index) =>
    index < limit
    || (!!options.installed && sameVersion(options.installed, version))
    || version.cached
    || (!!options.task && options.task.source === version.source && options.task.ref === version.ref))
}

export function hiddenVersionCount(versions: readonly UpstreamVersion[], visible: readonly UpstreamVersion[]): number {
  return Math.max(0, versions.length - visible.length)
}

/* ---- 任务与失败 ---- */

export function jobBusy(job: InstallJob | null | undefined): boolean {
  return job?.phase === 'downloading' || job?.phase === 'applying'
}

export function jobFailed(job: InstallJob | null | undefined): boolean {
  return job?.phase === 'failed'
}

export function jobTargets(job: InstallJob | null | undefined, version: UpstreamVersion): boolean {
  return !!job && job.source === version.source && job.ref === version.ref
}

/** 任务的那一行也可能不在这次列表里：用 job 里的来源和 ref 补一行出来。 */
export function taskVersion(job: InstallJob | null | undefined): UpstreamVersion | null {
  if (!job || !isUpstreamSource(job.source) || !job.ref) return null
  return {
    source: job.source,
    ref: job.ref,
    label: job.label || job.ref,
    publishedAt: job.startedAt ?? '',
    installable: true,
    cached: job.cached === true,
  }
}

export function listWithTask(versions: readonly UpstreamVersion[], job: InstallJob | null | undefined): UpstreamVersion[] {
  if (!job || !isUpstreamSource(job.source) || !job.ref) return [...versions]
  if (versions.some((version) => sameVersion(version, { source: job.source as UpstreamSource, ref: job.ref as string }))) {
    return [...versions]
  }
  const task = taskVersion(job)
  return task ? [task, ...versions] : [...versions]
}

/** 下载中 / 首次安装 / 检查配置并重启。从本机装的（cached）没有下载这一步。 */
export function busyText(job: InstallJob, firstInstall: boolean): string {
  if (job.phase === 'downloading' && !job.cached) return '正在下载并校验'
  if (firstInstall) return '正在安装'
  return '正在检查配置并重启 dae'
}

export interface InstallErrorParts {
  summary: string
  detail?: string
}

function splitColon(text: string): number {
  const full = text.indexOf('：')
  if (full > 0 && full < text.length - 1) return full
  for (let index = 1; index < text.length - 1; index += 1) {
    if (text[index] === ':' && text[index + 1] === ' ') return index
  }
  return -1
}

/** 「原因：dae 的原话」拆成两行；拆不开就把整句留在 summary，不丢字。 */
export function splitInstallError(error: string | undefined): InstallErrorParts {
  const text = (error ?? '').trim()
  if (!text) return { summary: '未知原因' }
  const index = splitColon(text)
  if (index < 0) return { summary: text }
  const summary = text.slice(0, index).trim()
  const detail = text.slice(index + 1).trim()
  if (!summary || !detail) return { summary: text }
  return { summary, detail }
}

/** 行里红字的「更新失败：…」与下面一行 dae 的原话。 */
export function failureLines(error: string | undefined): { heading: string; detail?: string } {
  const parts = splitInstallError(error)
  return parts.detail
    ? { heading: `更新失败：${parts.summary}`, detail: parts.detail }
    : { heading: `更新失败：${parts.summary}` }
}

/* ---- 页头下面只显示最要紧的一条提示 ---- */

export type PageNoticeTone = 'err' | 'warn' | 'off'
export type PageNoticeActionKind = 'retry-status' | 'retry-versions' | 'github-token'

export interface PageNoticeAction {
  kind: PageNoticeActionKind
  label: string
}

export interface PageNotice {
  tone: PageNoticeTone
  messages: string[]
  action?: PageNoticeAction
}

export interface PageNoticeInput {
  disabledMessage?: string
  loadError?: string
  status: InstallStatus | null
  provision?: InstallProvision | null
  job?: InstallJob | null
  list?: VersionListSnapshot | null
  githubConfigured?: boolean
}

export const FIRST_INSTALL_NOTICE = '这台机器还没有安装 dae，选一个版本安装。装好后不会自动启动，先写好配置再启动。'

/** 回退与卸载没有对应的版本行，任务阶段靠 label 认：Go 里它们分别写「回滚」「卸载 dae」。 */
export function pageJobKind(job: InstallJob | null | undefined): 'rollback' | 'uninstall' | null {
  if (!job || job.source || job.ref) return null
  if (job.label === '卸载 dae') return 'uninstall'
  if (job.label === '回滚' || job.phase === 'applying') return 'rollback'
  return null
}

export function pageNotice(input: PageNoticeInput): PageNotice | null {
  if (input.disabledMessage) {
    return { tone: 'off', messages: [input.disabledMessage] }
  }
  if (input.loadError) {
    return {
      tone: 'err',
      messages: [`读不到 dae 状态：${input.loadError}`],
      action: { kind: 'retry-status', label: '重试' },
    }
  }

  const job = input.job
  const pageJob = pageJobKind(job)
  if (pageJob && job) {
    const name = pageJob === 'uninstall' ? '卸载' : '回退'
    if (jobBusy(job)) return { tone: 'off', messages: [pageJob === 'uninstall' ? '正在卸载 dae…' : '正在回退…'] }
    if (jobFailed(job)) return { tone: 'err', messages: [`${name}失败：${job.error || '未知原因'}`] }
  }

  if (input.status && daeState(input.status) === 'not-installed' && input.provision) {
    if (input.provision.possible) return { tone: 'off', messages: [FIRST_INSTALL_NOTICE] }
    const blockers = (input.provision.blockers ?? []).filter(Boolean)
    return blockers.length
      ? { tone: 'warn', messages: blockers }
      : { tone: 'warn', messages: ['现在还不能安装 dae。'] }
  }

  // 任务进行中 status 的 problem / drifted / warnings 不是故障，中途状态不显示。
  if (input.status && !jobBusy(job)) {
    const messages: string[] = []
    if (input.status.problem) messages.push(input.status.problem)
    if (input.status.drifted) {
      messages.push(`${input.status.binaryPath || '/usr/bin/dae'} 被面板以外的程序替换过，现在的版本以 dae 自己报的为准。`)
    }
    if (input.status.warnings?.length) messages.push(...input.status.warnings)
    if (messages.length) return { tone: input.status.problem ? 'err' : 'warn', messages }
  }

  if (input.list?.limited) {
    const configured = input.githubConfigured === true
    return {
      tone: 'warn',
      messages: [configured
        ? 'GitHub 限制了请求次数，暂时只能显示已下载的版本。'
        : 'GitHub 限制了请求次数，暂时只能显示已下载的版本。填写 Token 可以提高上限。'],
      ...(configured ? {} : { action: { kind: 'github-token', label: '填写 Token' } }),
    }
  }
  if (input.list?.error) {
    return {
      tone: 'err',
      messages: [`读不到版本列表：${input.list.error}`],
      action: { kind: 'retry-versions', label: '重试' },
    }
  }
  return null
}
