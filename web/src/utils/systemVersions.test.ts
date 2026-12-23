import { describe, expect, it } from 'vitest'
import type { InstallJob, InstallStatus, UpstreamVersion } from '../types/api'
import {
  FIRST_INSTALL_NOTICE,
  busyText,
  currentInstall,
  currentVersionLabel,
  defaultVisibleVersions,
  failureLines,
  formatVersionTime,
  headerFacts,
  hiddenVersionCount,
  jobBusy,
  listWithTask,
  pageNotice,
  splitInstallError,
  updateState,
  versionDescription,
  versionTags,
  type VersionLists,
  type VersionListSnapshot,
} from './systemVersions'

const DAY = 86_400_000
const NOW = new Date(2026, 11, 20, 12, 0, 0).getTime()

function version(patch: Partial<UpstreamVersion> = {}): UpstreamVersion {
  return {
    source: 'kdae',
    ref: 'aaa1111',
    label: 'aaa1111',
    description: 'commit message',
    publishedAt: new Date(2026, 11, 18, 15, 46).toISOString(),
    installable: true,
    ...patch,
  }
}

function snapshot(versions: UpstreamVersion[], patch: Partial<VersionListSnapshot> = {}): VersionListSnapshot {
  return { versions, loaded: true, ...patch }
}

function status(patch: Partial<InstallStatus> = {}): InstallStatus {
  return {
    platform: 'x86_64',
    architecture: 'x86_64',
    ready: true,
    present: true,
    serviceActive: true,
    rollbackAvailable: false,
    managed: { source: 'kdae', ref: 'ba5a140', label: 'ba5a140', platform: 'x86_64_v2' },
    ...patch,
  }
}

function lists(entries: Partial<Record<'kdae' | 'official', VersionListSnapshot>>): VersionLists {
  return entries
}

function job(patch: Partial<InstallJob> = {}): InstallJob {
  return {
    phase: 'downloading',
    source: 'kdae',
    ref: 'dd083f8',
    label: 'dd083f8',
    startedAt: new Date(2026, 11, 18, 15, 46).toISOString(),
    ...patch,
  }
}

describe('页头事实', () => {
  const list = lists({ kdae: snapshot([version({ ref: 'dd083f8', label: 'dd083f8' }), version({ ref: 'ba5a140', label: 'ba5a140' })]) })

  it('运行中：版本用列表里的名称，来源、架构、更新都在', () => {
    const facts = headerFacts(status(), list)
    expect(facts.map((fact) => fact.label)).toEqual(['状态', '版本', '来源', '架构', '更新'])
    expect(facts.find((fact) => fact.label === '状态')?.value).toBe('运行中')
    expect(facts.find((fact) => fact.label === '版本')?.value).toBe('ba5a140')
    expect(facts.find((fact) => fact.label === '来源')?.value).toBe('kdae')
    expect(facts.find((fact) => fact.label === '架构')?.value).toBe('x86_64_v2')
    expect(facts.find((fact) => fact.label === '更新')?.value).toBe('有新版本')
  })

  it('没有运行、官方来源、已是最新', () => {
    const official = lists({ official: snapshot([version({ source: 'official', ref: 'v2.1.3', label: 'v2.1.3' })]) })
    const facts = headerFacts(status({
      serviceActive: false,
      managed: { source: 'official', ref: 'v2.1.3', label: 'v2.1.3', platform: 'x86_64' },
    }), official)
    expect(facts.find((fact) => fact.label === '状态')?.value).toBe('没有运行')
    expect(facts.find((fact) => fact.label === '来源')?.value).toBe('官方 dae')
    expect(facts.find((fact) => fact.label === '更新')?.value).toBe('已是最新')
  })

  it('未安装只有状态和架构', () => {
    const facts = headerFacts(status({ ready: false, present: false, serviceActive: false, managed: undefined, version: 'dae version v1.0.0' }), list)
    expect(facts.map((fact) => fact.label)).toEqual(['状态', '架构'])
    expect(facts[0].value).toBe('未安装')
  })

  it('不是由面板安装的：版本写 dae 自己报的，来源写原因，没有更新项', () => {
    const facts = headerFacts(status({ managed: undefined, version: 'dae version v1.2.3', drifted: false }), list)
    expect(facts.find((fact) => fact.label === '版本')?.value).toBe('v1.2.3')
    expect(facts.find((fact) => fact.label === '来源')?.value).toBe('不是由面板安装')
    expect(facts.find((fact) => fact.label === '更新')).toBeUndefined()
  })

  it('被外部替换：版本以 dae 自己报的为准，也没有更新项', () => {
    const facts = headerFacts(status({ drifted: true, version: 'dae version v9.9.9' }), list)
    expect(facts.find((fact) => fact.label === '版本')?.value).toBe('v9.9.9')
    expect(facts.find((fact) => fact.label === '来源')?.value).toBe('不是由面板安装')
    expect(facts.find((fact) => fact.label === '更新')).toBeUndefined()
  })

  it('列表没读到、读失败、被限流时都没有更新这项', () => {
    expect(headerFacts(status(), {}).find((fact) => fact.label === '更新')).toBeUndefined()
    expect(headerFacts(status(), lists({ kdae: snapshot([], { loaded: false }) })).find((fact) => fact.label === '更新')).toBeUndefined()
    expect(headerFacts(status(), lists({ kdae: snapshot([version()], { error: 'boom' }) })).find((fact) => fact.label === '更新')).toBeUndefined()
    expect(headerFacts(status(), lists({ kdae: snapshot([version()], { limited: true }) })).find((fact) => fact.label === '更新')).toBeUndefined()
  })

  it('列表里没有能装的正式版就没有更新这项', () => {
    const onlyPre = lists({ kdae: snapshot([version({ ref: 'pre', label: 'pre', prerelease: true })]) })
    expect(headerFacts(status(), onlyPre).find((fact) => fact.label === '更新')).toBeUndefined()
    const uninstallable = lists({ kdae: snapshot([version({ ref: 'old', installable: false })]) })
    expect(headerFacts(status(), uninstallable).find((fact) => fact.label === '更新')).toBeUndefined()
  })

  it('最新是第一个能装的、不是预发布的', () => {
    const candidate = lists({
      kdae: snapshot([
        version({ ref: 'pre', label: 'pre', prerelease: true }),
        version({ ref: 'bad', label: 'bad', installable: false }),
        version({ ref: 'new', label: 'new' }),
        version({ ref: 'newer', label: 'newer' }),
      ]),
    })
    expect(updateState(status(), candidate)).toBe('new')
    expect(headerFacts(status(), candidate).find((fact) => fact.label === '更新')?.value).toBe('有新版本')
  })

  it('当前版本匹配不上列表时也按 ref 比较', () => {
    const onlyCurrent = lists({ kdae: snapshot([version({ ref: 'ba5a140', label: 'ba5a140' })]) })
    expect(updateState(status(), onlyCurrent)).toBe('latest')
    const noRef = status({ managed: { source: 'kdae', label: 'ba5a140' } })
    expect(currentInstall(noRef, onlyCurrent)).toEqual({ source: 'kdae', ref: 'ba5a140', label: 'ba5a140' })
  })
})

describe('默认显示哪些行', () => {
  it('前 6 个按接口顺序，不把已下载的提到前面；再加使用中的、已下载的、任务所在行', () => {
    const versions = Array.from({ length: 12 }, (_, index) => version({
      ref: `r${index}`,
      label: `r${index}`,
      cached: index === 8,
    }))
    const shown = defaultVisibleVersions(versions, {
      installed: { source: 'kdae', ref: 'r2' },
      task: { source: 'kdae', ref: 'r10' },
    })
    expect(shown.map((item) => item.ref)).toEqual(['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'r8', 'r10'])
    expect(hiddenVersionCount(versions, shown)).toBe(4)
  })

  it('使用中与已下载在同一行时只出现一次；showAll 返回全部且不乱序', () => {
    const versions = [version({ ref: 'r0', cached: true }), ...Array.from({ length: 8 }, (_, index) => version({ ref: `r${index + 1}` }))]
    expect(defaultVisibleVersions(versions, { installed: { source: 'kdae', ref: 'r0' } }).map((item) => item.ref))
      .toEqual(['r0', 'r1', 'r2', 'r3', 'r4', 'r5'])
    expect(defaultVisibleVersions(versions, { showAll: true }).map((item) => item.ref))
      .toEqual(versions.map((item) => item.ref))
  })
})

describe('标签', () => {
  const base = { installed: null, latest: null, listComplete: true, now: NOW }

  it('最新：没装或装的是别的来源时普通色；装的是这个来源但不在最新上用提醒色', () => {
    const newest = version({ ref: 'dd083f8', label: 'dd083f8' })
    expect(versionTags(newest, { ...base, latest: newest })).toEqual([{ label: '最新', tone: 'plain' }])
    expect(versionTags(newest, {
      ...base,
      latest: newest,
      installed: { source: 'official', ref: 'v1', label: 'v1' },
    })).toEqual([{ label: '最新', tone: 'plain' }])
    expect(versionTags(newest, {
      ...base,
      latest: newest,
      installed: { source: 'kdae', ref: 'ba5a140', label: 'ba5a140' },
    })).toEqual([{ label: '最新', tone: 'warn' }])
  })

  it('使用中的不再写已下载', () => {
    const current = version({ ref: 'ba5a140', label: 'ba5a140', cached: true })
    expect(versionTags(current, {
      ...base,
      installed: { source: 'kdae', ref: 'ba5a140', label: 'ba5a140' },
    })).toEqual([{ label: '使用中', tone: 'ok' }])
  })

  it('已下载、预发布', () => {
    expect(versionTags(version({ cached: true }), base)).toEqual([{ label: '已下载', tone: 'plain' }])
    expect(versionTags(version({ prerelease: true }), base)).toEqual([{ label: '预发布', tone: 'warn' }])
  })

  it('14 天以内写 N 天后过期，过了写已过期', () => {
    expect(versionTags(version({ expiresAt: new Date(NOW + 14 * DAY).toISOString() }), base))
      .toEqual([{ label: '14 天后过期', tone: 'warn' }])
    expect(versionTags(version({ expiresAt: new Date(NOW + 15 * DAY).toISOString() }), base)).toEqual([])
    expect(versionTags(version({ expiresAt: new Date(NOW - 1).toISOString() }), base))
      .toEqual([{ label: '已过期', tone: 'err' }])
  })

  it('不能装的没有过期时间也写已过期', () => {
    expect(versionTags(version({ installable: false }), base)).toEqual([{ label: '已过期', tone: 'err' }])
  })
})

describe('中间一列的文字', () => {
  it('cachedOnly 写本机大小', () => {
    const size = Math.round(33.7 * 1024 * 1024)
    expect(versionDescription(version({ cachedOnly: true, cachedBytes: size })))
      .toBe('保存在本机，33.7 MiB')
  })

  it('有说明用说明，没有用不可装的原因', () => {
    expect(versionDescription(version())).toBe('commit message')
    expect(versionDescription(version({ description: '', note: '产物已过期' }))).toBe('产物已过期')
  })
})

describe('任务', () => {
  it('进行中与失败看 phase；同一行按 source 和 ref 认', () => {
    expect(jobBusy(job({ phase: 'downloading' }))).toBe(true)
    expect(jobBusy(job({ phase: 'applying' }))).toBe(true)
    expect(jobBusy(job({ phase: 'failed' }))).toBe(false)
    expect(jobBusy(job({ phase: 'done' }))).toBe(false)
    expect(jobBusy(null)).toBe(false)
  })

  it('正在下载并校验 / 首次安装 / 检查配置并重启；cached 没有下载', () => {
    expect(busyText(job({ phase: 'downloading' }), false)).toBe('正在下载并校验')
    expect(busyText(job({ phase: 'applying' }), false)).toBe('正在检查配置并重启 dae')
    expect(busyText(job({ phase: 'applying' }), true)).toBe('正在安装')
    expect(busyText(job({ phase: 'downloading', cached: true }), false)).toBe('正在检查配置并重启 dae')
    expect(busyText(job({ phase: 'downloading', cached: true }), true)).toBe('正在安装')
  })

  it('任务版本不在列表里时补在行首，在列表里就不重复', () => {
    const listed = [version({ ref: 'dd083f8', label: 'dd083f8' })]
    expect(listWithTask(listed, job({ ref: 'dd083f8' }))).toHaveLength(1)
    const missing = listWithTask(listed, job({ ref: 'zzz', label: 'zzz' }))
    expect(missing).toHaveLength(2)
    expect(missing[0]).toMatchObject({ source: 'kdae', ref: 'zzz', label: 'zzz' })
    expect(listWithTask(listed, job({ source: undefined, ref: undefined, label: '回滚' }))).toEqual(listed)
  })
})

describe('更新失败拆行', () => {
  it('原因和 dae 的原话分成两行', () => {
    const parts = splitInstallError('新版本没有通过配置检查，仍在使用 ba5a140：routing: unknown function: dscpx')
    expect(parts.summary).toBe('新版本没有通过配置检查，仍在使用 ba5a140')
    expect(parts.detail).toBe('routing: unknown function: dscpx')
    expect(failureLines('新版本没有通过配置检查，仍在使用 ba5a140：routing: unknown function: dscpx')).toEqual({
      heading: '更新失败：新版本没有通过配置检查，仍在使用 ba5a140',
      detail: 'routing: unknown function: dscpx',
    })
  })

  it('「原因：dae 的原话」也能拆', () => {
    expect(splitInstallError('原因：dae 的原话')).toEqual({ summary: '原因', detail: 'dae 的原话' })
  })

  it('拆不开就整句一行，不丢字；空错误给未知原因', () => {
    expect(splitInstallError('context deadline exceeded')).toEqual({ summary: 'context deadline exceeded' })
    expect(splitInstallError('')).toEqual({ summary: '未知原因' })
    expect(splitInstallError(undefined)).toEqual({ summary: '未知原因' })
    expect(failureLines('context deadline exceeded')).toEqual({ heading: '更新失败：context deadline exceeded' })
  })

  it('网址里的冒号不当分隔', () => {
    expect(splitInstallError('https://example.com/a')).toEqual({ summary: 'https://example.com/a' })
  })
})

describe('页头下面的提示优先级', () => {
  const installed = status({ ready: false, present: false, serviceActive: false, managed: undefined })
  const provision = { possible: true, installed: false, binaryPath: '/usr/bin/dae', configPath: '/etc/dae/config.dae', unitPath: '/etc/systemd/system/dae.service' }

  it('安装被关闭时只有这一条', () => {
    const notice = pageNotice({
      disabledMessage: '面板的 dae 安装功能已关闭。',
      loadError: 'nope',
      status: installed,
      job: job(),
      list: snapshot([], { error: 'boom' }),
    })
    expect(notice?.messages).toEqual(['面板的 dae 安装功能已关闭。'])
    expect(notice?.action).toBeUndefined()
  })

  it('读不到状态最要紧，带重试', () => {
    const notice = pageNotice({
      loadError: 'boom',
      status: installed,
      provision,
      job: job({ source: '', ref: '', label: '回滚', phase: 'failed', error: 'x' }),
      list: snapshot([], { limited: true }),
    })
    expect(notice?.action).toEqual({ kind: 'retry-status', label: '重试' })
    expect(notice?.messages[0]).toContain('boom')
  })

  it('回退/卸载的进行中和失败排在未安装提示前面', () => {
    const rollback = pageNotice({
      status: installed,
      provision,
      job: job({ source: '', ref: '', label: '回滚', phase: 'applying' }),
    })
    expect(rollback?.messages).toEqual(['正在回退…'])
    const uninstall = pageNotice({
      status: installed,
      provision,
      job: job({ source: '', ref: '', label: '卸载 dae', phase: 'failed', error: '权限不足' }),
    })
    expect(uninstall?.messages).toEqual(['卸载失败：权限不足'])
    expect(uninstall?.tone).toBe('err')
  })

  it('未安装：能装写样稿那句，装不了列 blockers', () => {
    expect(pageNotice({ status: installed, provision })?.messages).toEqual([FIRST_INSTALL_NOTICE])
    const blocked = pageNotice({
      status: installed,
      provision: { ...provision, possible: false, blockers: ['没有 systemd', '找不到 dae'] },
    })
    expect(blocked?.messages).toEqual(['没有 systemd', '找不到 dae'])
    expect(blocked?.tone).toBe('warn')
  })

  it('status.problem、被外部替换、warnings 合成一条，优先级高于列表', () => {
    const notice = pageNotice({
      status: status({ problem: '读不到 systemd', drifted: true, warnings: ['w1'], binaryPath: '/usr/bin/dae' }),
      provision,
      list: snapshot([], { limited: true }),
      githubConfigured: false,
    })
    expect(notice?.tone).toBe('err')
    expect(notice?.messages).toEqual([
      '读不到 systemd',
      '/usr/bin/dae 被面板以外的程序替换过，现在的版本以 dae 自己报的为准。',
      'w1',
    ])
    expect(notice?.action).toBeUndefined()
  })

  it('任务进行中 status 的三种故障都不显示', () => {
    const notice = pageNotice({
      status: status({ problem: '读不到 systemd', drifted: true, warnings: ['w1'] }),
      job: job(),
      list: snapshot([], { limited: true }),
      githubConfigured: false,
    })
    expect(notice?.messages[0]).toContain('GitHub 限制了请求次数')
    expect(notice?.tone).toBe('warn')
  })

  it('列表 limited：没 Token 才说后半句并给填写入口；有 Token 不给按钮', () => {
    const without = pageNotice({ status: status(), list: snapshot([], { limited: true }), githubConfigured: false })
    expect(without?.messages).toEqual(['GitHub 限制了请求次数，暂时只能显示已下载的版本。填写 Token 可以提高上限。'])
    expect(without?.action).toEqual({ kind: 'github-token', label: '填写 Token' })
    const withToken = pageNotice({ status: status(), list: snapshot([], { limited: true }), githubConfigured: true })
    expect(withToken?.messages).toEqual(['GitHub 限制了请求次数，暂时只能显示已下载的版本。'])
    expect(withToken?.action).toBeUndefined()
  })

  it('列表读失败：带原话和重试；正常时没有提示', () => {
    const notice = pageNotice({ status: status(), list: snapshot([], { error: 'GitHub 503' }) })
    expect(notice?.tone).toBe('err')
    expect(notice?.messages).toEqual(['读不到版本列表：GitHub 503'])
    expect(notice?.action).toEqual({ kind: 'retry-versions', label: '重试' })
    expect(pageNotice({ status: status(), list: snapshot([version()]) })).toBeNull()
  })
})

describe('时间写法', () => {
  it('今年写月-日 时:分，跨年带年份', () => {
    const now = new Date(2026, 11, 20, 12, 0).getTime()
    expect(formatVersionTime(new Date(2026, 11, 18, 15, 46).toISOString(), now)).toBe('12-18 15:46')
    expect(formatVersionTime(new Date(2025, 10, 4, 4, 57).toISOString(), now)).toBe('2025-11-04 04:57')
    expect(formatVersionTime('')).toBe('')
  })
})

describe('版本名称', () => {
  it('面板装的使用列表里的名称；不是面板安装的用 dae 自己报的', () => {
    const matched = lists({ kdae: snapshot([version({ ref: 'ba5a140', label: 'ba5a140' })]) })
    expect(currentVersionLabel(status(), matched)).toBe('ba5a140')
    expect(currentVersionLabel(status({ managed: undefined, version: 'dae version v1.2.3' }), matched)).toBe('v1.2.3')
  })
})
