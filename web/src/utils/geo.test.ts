import { describe, expect, it } from 'vitest'
import { APIError } from '../api/client'
import type { GeoFile, GeoResidual, GeoSourceInfo, GeoStatus, InstallJob } from '../types/api'
import { formatBytes, formatRecentTime } from './format'
import { geoCurrentSource, geoFacts, geoFilePlaces, geoJobText, geoNotice, geoSourceError, geoSourceInput, geoSourceRows, geoSwitchConfirm } from './geo'

const source = (name: GeoSourceInfo['source']): GeoSourceInfo => ({ source: name, label: `${name} 的名字`, repositories: [], note: '' })
const status = (patch: Partial<GeoStatus> = {}): GeoStatus => ({
  sources: [source('loyalsoldier'), source('v2fly')], defaultSource: 'loyalsoldier', targetDir: '/etc/dae', searchPath: ['/etc/dae'], files: [], updatable: true, serviceState: 'active', ...patch,
})
const managed = { source: 'v2fly' as const, tag: '202612222214', updatedAt: '2026-12-22T04:00:00Z' }
const gone = { ...managed, source: 'custom:0123456789abcdef' as const }
const file = (patch: Partial<GeoFile> = {}): GeoFile => ({ name: 'geoip.dat', path: '/etc/dae/geoip.dat', present: true, size: 1, modTime: '', targetPath: '/etc/dae/geoip.dat', ...patch })
const job = (patch: Partial<InstallJob> = {}): InstallJob => ({ phase: 'downloading', source: 'loyalsoldier', ...patch })
const residual = (patch: Partial<GeoResidual> = {}): GeoResidual => ({
  path: '/etc/dae/geosite.dat.kdae-panel-previous', kind: 'rollback', size: 1024, modTime: '', targetPath: '/etc/dae/geosite.dat', restorable: false, deletable: false, ...patch,
})
const lost = residual({ restorable: true })
const temporary = residual({ path: '/etc/dae/.kdae-panel-geo-a', kind: 'temporary', targetPath: undefined, deletable: true })

describe('页头', () => {
  const values = (...args: Parameters<typeof geoFacts>) => geoFacts(...args).map((fact) => [fact.label, fact.value])
  it('更新过：来源、版本、上次更新、自动更新', () => {
    expect(values(status({ managed }), { enabled: true, intervalMinutes: 1440 }))
      .toEqual([['来源', 'v2fly 的名字'], ['版本', managed.tag], ['上次更新', formatRecentTime(managed.updatedAt)], ['自动更新', '每天']])
  })
  it('没更新过就没有来源和版本；自动更新还没读到就不写', () => {
    expect(values(status(), { enabled: false, intervalMinutes: 1440 })).toEqual([['上次更新', '没有更新过'], ['自动更新', '不自动更新']])
    expect(values(status())).toHaveLength(1)
  })
  it('来源被删了也不冒充别的来源', () => {
    expect(values(status({ managed: gone }))[0]).toEqual(['来源', '已删除'])
  })
})

it('立即更新用正在用的来源，没更新过用默认的，被删了就没有', () => {
  expect(geoCurrentSource(status({ managed }))).toBe('v2fly')
  expect(geoCurrentSource(status())).toBe('loyalsoldier')
  expect(geoCurrentSource(status({ managed: gone }))).toBeUndefined()
})

it('文件在哪里：缺少的写会放在哪里，没用到的副本也说出来', () => {
  expect(geoFilePlaces(file())).toEqual(['/etc/dae/geoip.dat'])
  expect(geoFilePlaces(file({ shadowed: ['/b/geoip.dat'] }))).toEqual(['/etc/dae/geoip.dat', '另有一份没有用到：/b/geoip.dat'])
  expect(geoFilePlaces(file({ present: false, path: undefined }))).toEqual(['更新后写到 /etc/dae/geoip.dat'])
})

describe('来源行', () => {
  it('只有正在用的那一个是使用中', () => {
    expect(geoSourceRows(status({ managed })).map((row) => row.using)).toEqual([false, true])
    expect(geoSourceRows(status()).map((row) => row.using)).toEqual([false, false])
  })
  it('进行中和失败的任务写在它那一行，做完的不写', () => {
    const shown = (phase: InstallJob['phase']) => geoSourceRows(status({ managed }), job({ phase })).map((row) => row.job?.phase)
    expect(shown('downloading')).toEqual(['downloading', undefined])
    expect(shown('applying')).toEqual(['applying', undefined])
    expect(shown('failed')).toEqual(['failed', undefined])
    expect(shown('done')).toEqual([undefined, undefined])
  })
  it('dae 没运行就不说重新加载', () => {
    expect(geoJobText(status(), job())).toBe('正在下载并校验')
    expect(geoJobText(status(), job({ phase: 'applying' }))).toContain('重新加载 dae')
    expect(geoJobText(status({ serviceState: 'inactive' }), job({ phase: 'applying' }))).not.toContain('dae')
  })
})

describe('页头下面的提示', () => {
  it('文件不见了最要紧，恢复的是说到的那一份', () => {
    const second = residual({ path: '/etc/dae/geoip.dat.kdae-panel-previous', targetPath: '/etc/dae/geoip.dat', restorable: true })
    const notice = geoNotice(status({ managed: gone, residuals: [temporary, lost, second], problem: '坏了' }), false)
    expect(notice).toMatchObject({ tone: 'err', action: '恢复', residual: { path: lost.path } })
    expect(notice?.lines).toHaveLength(1)
    expect(notice?.lines[0]).toContain('/etc/dae/geosite.dat 不见了')
  })
  it('来源被删了要换一个，没有按钮', () => {
    const notice = geoNotice(status({ managed: gone, residuals: [temporary], warnings: ['后端的长句子'] }), false)
    expect(notice?.lines).toHaveLength(1)
    expect(notice?.lines[0]).toContain('来源已经删掉了')
    expect(notice?.action).toBeUndefined()
  })
  it('用不到的文件说个数和总大小，清理不带路径', () => {
    const notice = geoNotice(status({ residuals: [temporary, residual({ deletable: true })], problem: '坏了' }), false)
    expect(notice).toMatchObject({ action: '清理', residual: {} })
    expect(notice?.residual?.path).toBeUndefined()
    expect(notice?.lines[0]).toContain(`2 个用不到的文件（${formatBytes(2048)}）`)
  })
  it('动不了的残留写出路径', () => {
    const notice = geoNotice(status({ residuals: [residual()], problem: '坏了' }), false)
    expect(notice?.lines[0]).toContain('/etc/dae/geosite.dat.kdae-panel-previous')
    expect(notice?.action).toBeUndefined()
  })
  it('更新不了用红色写原因，缺文件用提醒色', () => {
    const files = [file(), file({ name: 'geosite.dat', present: false })]
    expect(geoNotice(status({ problem: '不可写', files }), false)).toEqual({ tone: 'err', lines: ['不可写'] })
    expect(geoNotice(status({ files }), false)?.lines[0]).toContain('没有找到 geosite.dat，')
    expect(geoNotice(status({ files }), false)?.tone).toBeUndefined()
  })
  it('文件都在就没有提示，后端的提醒在文件那一行已经写了', () => {
    expect(geoNotice(status({ files: [file({ shadowed: ['/b/geoip.dat'] })], warnings: ['geoip.dat 同时存在于多个目录'] }), false)).toBeUndefined()
  })
  it('任务进行中，中途的残留和问题不是故障', () => {
    expect(geoNotice(status({ residuals: [temporary], problem: '坏了', warnings: ['提醒'] }), true)).toBeUndefined()
  })
})

it('切换前按 dae 有没有在运行说后果', () => {
  const [running, stopped] = [status(), status({ serviceState: 'inactive' })].map((each) => geoSwitchConfirm(each, 'v2fly'))
  expect(running.title).toBe('切换到 v2fly 的名字')
  expect(running.body[0]).toContain('已有连接不会断开')
  expect(running.body[1]).toContain('自动恢复现在的数据')
  expect(stopped.body[0]).toContain('dae 启动后生效')
  expect(stopped.body[1]).not.toContain('自动恢复')
})

describe('编辑来源', () => {
  it('后端说了是哪个框就放到那个框，没说就放在最下面', () => {
    expect(geoSourceError(new APIError(400, { error: { code: 'invalid_geo_source', message: '不是 HTTPS', details: { field: 'geoipUrl' } } }))).toEqual({ geoipUrl: '不是 HTTPS' })
    expect(geoSourceError(new APIError(409, { error: { code: 'x', message: '满了' } }))).toEqual({ other: '满了' })
    expect(geoSourceError(new Error('断网'))).toEqual({ other: '断网' })
  })
  it('只带要保存的五项，新建是空的', () => {
    const input = { label: '自建', geoipUrl: 'a', geoipSha256Url: 'b', geositeUrl: 'c', geositeSha256Url: 'd' }
    expect(geoSourceInput({ ...input, id: '1', source: 'custom:1' })).toEqual(input)
    expect(Object.values(geoSourceInput())).toEqual(['', '', '', '', ''])
  })
})
