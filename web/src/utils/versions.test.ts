import { describe, expect, it } from 'vitest'
import type { InstallJob, InstallStatus, UpstreamVersion } from '../types/api'
import { hasUpdate, versionFacts, versionNotice, versionRows } from './versions'

const version = (label: string, patch: Partial<UpstreamVersion> = {}): UpstreamVersion => ({ source: 'kdae', ref: label, label, publishedAt: '2026-12-18T07:46:00Z', installable: true, ...patch })
const status = (patch: Partial<InstallStatus> = {}): InstallStatus => ({
  platform: 'x86_64', ready: true, present: true, serviceActive: true, rollbackAvailable: false, binaryPath: '/usr/bin/dae',
  version: 'dae version unstable-20261215.r1631.b', managed: { source: 'kdae', ref: 'b', label: 'b', platform: 'x86_64_v2_sse' }, ...patch,
})
const lists = (...versions: UpstreamVersion[]) => ({ kdae: { versions } })
const missing = status({ ready: false, present: false, serviceActive: false, managed: undefined })
const job = (patch: Partial<InstallJob> = {}): InstallJob => ({ phase: 'downloading', source: 'kdae', ref: 'a', label: 'a', ...patch })
const days = (count: number) => new Date(Date.now() + count * 864e5 - 1000).toISOString()
const labels = (rows: ReturnType<typeof versionRows>) => rows.map((row) => row.version.label).join(' ')
const tags = (...args: Parameters<typeof versionRows>) => versionRows(...args).map((row) => row.tags.map((tag) => tag.text + (tag.tone ? `/${tag.tone}` : '')).join(' '))

describe('有没有新版本', () => {
  it('和正在用的那个来源比，预发布的和不能装的不算', () => {
    expect(hasUpdate(status(), lists(version('a'), version('b')))).toBe(true)
    expect(hasUpdate(status(), lists(version('x', { prerelease: true }), version('y', { installable: false }), version('b')))).toBe(false)
  })

  it('装着更新的预发布版时，更旧的正式版不算更新', () => {
    expect(hasUpdate(status(), lists(version('b', { prerelease: true }), version('a')))).toBe(false)
  })

  it('装的已经不在列表里，就是旧的', () => {
    expect(hasUpdate(status(), lists(version('a')))).toBe(true)
  })

  it('装的是什么或者最新是哪个不清楚时不下结论', () => {
    const list = lists(version('a'), version('b'))
    expect(hasUpdate(status({ managed: undefined }), list)).toBeUndefined()
    expect(hasUpdate(status({ drifted: true }), list)).toBeUndefined()
    expect(hasUpdate(status(), {})).toBeUndefined()
    expect(hasUpdate(status(), { kdae: { versions: [version('a')], error: '读不到' } })).toBeUndefined()
    expect(hasUpdate(status(), { official: { versions: [version('v2', { source: 'official' })] } })).toBeUndefined()
  })
})

describe('页头', () => {
  const text = (...args: Parameters<typeof versionFacts>) => versionFacts(...args).map((fact) => fact.value).join(' · ')

  it('按装的方式说来源和版本', () => {
    expect(text(status(), lists(version('a'), version('b')))).toBe('运行中 · b · kdae · x86_64_v2_sse · 有新版本')
    expect(text(status({ serviceActive: false }), lists(version('b')))).toBe('没有运行 · b · kdae · x86_64_v2_sse · 已是最新')
    expect(text(status({ managed: undefined, version: 'dae version v2.1.1' }), {})).toBe('运行中 · v2.1.1 · 不是由面板安装 · x86_64')
    expect(text(status({ drifted: true }), lists(version('a')))).toBe('运行中 · r1631 · 不是由面板安装 · x86_64_v2_sse')
    expect(text(missing, lists(version('a')))).toBe('未安装 · x86_64')
  })
})

describe('列表', () => {
  it('顺序不变，默认留前 6 个、正在用的、已下载的和任务所在的', () => {
    const list = lists(...['1', '2', '3', '4', '5', '6', '7'].map((label) => version(label)), version('b'), version('8', { cached: true }), version('9'), version('a'))
    expect(labels(versionRows(status(), list, 'kdae', undefined, false))).toBe('1 2 3 4 5 6 b 8')
    expect(labels(versionRows(status(), list, 'kdae', job(), false))).toBe('1 2 3 4 5 6 b 8 a')
    expect(labels(versionRows(status(), list, 'kdae'))).toBe('1 2 3 4 5 6 7 b 8 9 a')
  })

  it('任务的版本不在列表里就补一行，别的来源不补', () => {
    expect(labels(versionRows(status(), lists(version('b')), 'kdae', job()))).toBe('a b')
    expect(labels(versionRows(status(), lists(version('b')), 'kdae', job({ source: 'official' })))).toBe('b')
    expect(labels(versionRows(status(), lists(version('b')), 'kdae', job({ phase: 'done' })))).toBe('b')
  })

  it('标签', () => {
    const list = lists(version('a', { expiresAt: days(90) }), version('b', { cached: true }), version('c', { cached: true, expiresAt: days(9) }), version('d', { installable: false }), version('e', { prerelease: true }))
    expect(tags(status(), list, 'kdae')).toEqual(['最新/warn', '使用中/ok', '已下载 9 天后过期/warn', '已过期/err', '预发布/warn'])
    expect(tags(missing, lists(version('a')), 'kdae')).toEqual(['最新'])
    expect(tags(status(), { kdae: { versions: [version('c', { cached: true })], error: '读不到' } }, 'kdae')).toEqual(['已下载'])
  })

  it('按钮：更新、切换或者安装，只有一个主按钮', () => {
    const actions = (...args: Parameters<typeof versionRows>) => versionRows(...args).map((row) => `${row.action ?? '-'}${row.primary ? '*' : ''}${row.deletable ? '删' : ''}`).join(' ')
    const list = lists(version('x', { prerelease: true }), version('a'), version('b', { cached: true }), version('c', { cached: true }), version('d', { installable: false }))
    expect(actions(status(), list, 'kdae')).toBe('切换 更新* - 切换删 -')
    expect(actions(status({ managed: { source: 'official', ref: 'v2' } }), list, 'kdae')).toBe('切换 切换 切换删 切换删 -')
    expect(actions(missing, list, 'kdae')).toBe('安装 安装* 安装删 安装删 -')
    // 正在用的来源有新版本，不等于别的来源那一行也是「更新」。
    expect(actions(status(), { ...list, official: { versions: [version('v2', { source: 'official' })] } }, 'official')).toBe('切换')
    // 读不到上游时只剩本机的，也要有一个主按钮。
    expect(actions(missing, { kdae: { versions: [version('c', { cached: true }), version('b', { cached: true })], error: '读不到' } }, 'kdae')).toBe('安装*删 安装删')
  })

  it('只在本机的写大小', () => {
    expect(versionRows(status(), lists(version('b', { cachedOnly: true, cachedBytes: 35337011 })), 'kdae')[0].text).toBe('保存在本机，33.7 MiB')
  })
})

describe('页头下面的提示', () => {
  const provision = { possible: true, installed: false, binaryPath: '', configPath: '', unitPath: '' }
  const limited = { versions: [], error: '限流', limited: true }
  const first = (...args: Parameters<typeof versionNotice>) => versionNotice(...args)?.lines[0]

  it('回退和卸载最要紧，其次是没装、dae 有问题，最后才是列表', () => {
    const drifted = status({ drifted: true, warnings: ['提醒'] })
    expect(first(missing, provision, { phase: 'failed', label: '卸载 dae', error: '停不下来' }, limited)).toBe('卸载失败：停不下来')
    expect(first(drifted, undefined, { phase: 'applying', label: '回滚' }, limited)).toBe('正在回退…')
    expect(first(missing, provision, undefined, limited)).toContain('还没有安装 dae')
    expect(versionNotice(missing, { ...provision, possible: false, blockers: ['没有 systemd', '不可写'] })?.lines).toEqual(['没有 systemd', '不可写'])
    expect(versionNotice(drifted, undefined, undefined, limited)?.lines).toEqual(['/usr/bin/dae 被面板以外的程序替换过，现在的版本以 dae 自己报的为准。', '提醒'])
    expect(versionNotice(status(), undefined, { phase: 'done' }, { versions: [] })).toBeUndefined()
  })

  it('任务进行中不把中途的状态当故障', () => {
    expect(versionNotice(status({ drifted: true, problem: '坏了', warnings: ['提醒'] }), undefined, job())).toBeUndefined()
  })

  it('已经填了 Token 就不再劝人填', () => {
    expect(versionNotice(status(), undefined, undefined, limited)?.action).toBe('填写 Token')
    expect(versionNotice(status(), undefined, undefined, limited, true)?.action).toBeUndefined()
    expect(versionNotice(status(), undefined, undefined, { versions: [], error: '超时' })?.action).toBe('重试')
  })
})
