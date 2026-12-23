import { describe, expect, it } from 'vitest'
import { APIError } from '../api/client'
import type { GeoFile, GeoResidual, GeoSourceInfo, GeoStatus, InstallJob, ScheduleStatus } from '../types/api'
import { formatBytes, formatInterval, formatRecentTime } from './format'
import { geoFacts, geoFieldError, geoFileRows, geoNotice, geoSourceInput, geoSourceRows, geoSwitchConfirm } from './geo'

const source = (patch: Partial<GeoSourceInfo> = {}): GeoSourceInfo => ({ source: 'loyalsoldier', label: 'Loyalsoldier', repositories: ['Loyalsoldier/geoip'], note: '分类更细，每天发布', ...patch })
const status = (patch: Partial<GeoStatus> = {}): GeoStatus => ({
  sources: [source(), source({ source: 'v2fly', label: 'v2fly', repositories: ['v2fly/geoip'] })],
  defaultSource: 'loyalsoldier', targetDir: '/etc/dae', searchPath: ['/etc/dae'], files: [], updatable: true, serviceState: 'active', ...patch,
})
const managed = { source: 'loyalsoldier' as const, tag: '202612222214', updatedAt: '2026-12-22T04:00:00Z' }
const file = (patch: Partial<GeoFile> = {}): GeoFile => ({ name: 'geoip.dat', path: '/etc/dae/geoip.dat', present: true, size: 1024 * 1024, modTime: '2026-12-22T04:00:00Z', targetPath: '/etc/dae/geoip.dat', ...patch })
const job = (patch: Partial<InstallJob> = {}): InstallJob => ({ phase: 'downloading', source: 'loyalsoldier', ...patch })
const residual = (patch: Partial<GeoResidual> = {}): GeoResidual => ({
  path: '/etc/dae/geosite.dat.kdae-panel-previous', kind: 'rollback', size: 100, modTime: '2026-12-22T04:00:00Z',
  targetPath: '/etc/dae/geosite.dat', restorable: false, deletable: false, ...patch,
})
const schedule = (patch: Partial<ScheduleStatus> = {}): ScheduleStatus => ({ enabled: true, intervalMinutes: 1440, ...patch })

describe('页头', () => {
  it('更新过才有来源和版本，上次更新带一个只给手机看的「更新」尾巴', () => {
    const facts = geoFacts(status({ managed }), schedule())
    expect(facts.map((fact) => fact.label)).toEqual(['来源', '版本', '上次更新', '自动更新'])
    expect(facts[0].value).toBe('Loyalsoldier')
    expect(facts[1].value).toBe('202612222214')
    expect(facts[2].value).toBe(formatRecentTime(managed.updatedAt))
    expect(facts[2].tail).toBe('更新')
    expect(facts[3]).toMatchObject({ value: formatInterval(1440), tail: '自动更新' })
  })

  it('没有更新过不显示来源和版本，上次更新写「没有更新过」', () => {
    const facts = geoFacts(status())
    expect(facts.map((fact) => fact.label)).toEqual(['上次更新'])
    expect(facts[0].value).toBe('没有更新过')
    expect(facts[0].tail).toBeUndefined()
  })

  it('关掉自动更新就写「不自动更新」；读不到设置时不编一个状态', () => {
    const off = geoFacts(status(), schedule({ enabled: false })).find((fact) => fact.label === '自动更新')
    expect(off).toMatchObject({ label: '自动更新', value: '不自动更新' })
    expect(off?.tail).toBeUndefined()
    const unknown = geoFacts(status(), undefined).find((fact) => fact.label === '自动更新')
    expect(unknown).toBeUndefined()
  })

  it('来源被删掉时不用一个空值糊过去', () => {
    const facts = geoFacts(status({ managed: { ...managed, source: 'custom:0123456789abcdef' } }))
    expect(facts[0]).toMatchObject({ label: '来源', value: '已删除的来源' })
  })
})

describe('数据文件', () => {
  it('有文件写大小、时间和路径，没有的写「没有安装」并指出下次写到哪里', () => {
    const [present, missing] = geoFileRows([
      file(),
      file({ name: 'geosite.dat', present: false, path: undefined, size: undefined, modTime: undefined, targetPath: '/etc/dae/geosite.dat' }),
    ])
    expect(present).toMatchObject({ missing: false, size: formatBytes(1024 * 1024), time: formatRecentTime('2026-12-22T04:00:00Z'), path: '/etc/dae/geoip.dat', notes: [] })
    expect(missing).toMatchObject({ missing: true, size: '没有安装', time: '', path: '' })
    expect(missing.notes).toEqual(['下次会写到别的地方：/etc/dae/geosite.dat'])
  })

  it('写的位置不一样、有被遮住的同名文件，都用小字说出来', () => {
    const [row] = geoFileRows([file({ shadowed: ['/usr/share/dae/geoip.dat'], targetPath: '/var/lib/dae/geoip.dat' })])
    expect(row.notes).toHaveLength(2)
    expect(row.notes.join(' ')).toContain('/usr/share/dae/geoip.dat')
    expect(row.notes.join(' ')).toContain('/var/lib/dae/geoip.dat')
  })

  it('同一个位置又没有遮住的就不多说', () => {
    expect(geoFileRows([file()])[0].notes).toEqual([])
  })
})

describe('来源行', () => {
  it('正在用的那一行是「更新」，没用过时谁都不算使用中', () => {
    expect(geoSourceRows(status({ managed })).map((row) => row.using)).toEqual([true, false])
    expect(geoSourceRows(status()).map((row) => row.using)).toEqual([false, false])
  })

  it('任务只写在对应来源那一行，用更新或切换说这次操作', () => {
    const rows = geoSourceRows(status({ managed }), job({ source: 'v2fly' }))
    expect(rows[0].job).toBeUndefined()
    expect(rows[1].job?.source).toBe('v2fly')
    expect(rows[1].verb).toBe('切换')
    expect(geoSourceRows(status({ managed }), job())[0].verb).toBe('更新')
    expect(geoSourceRows(status(), job())[0].verb).toBe('切换')
  })

  it('结束的、别的来源的任务不留在行里', () => {
    expect(geoSourceRows(status(), job({ phase: 'done' })).every((row) => !row.job)).toBe(true)
    expect(geoSourceRows(status(), job({ source: 'gone' })).every((row) => !row.job)).toBe(true)
    expect(geoSourceRows(status({ managed }), job({ phase: 'failed' }))[0].job?.phase).toBe('failed')
  })

  it('下载和落盘说不同的话，dae 没运行时落盘要等启动', () => {
    expect(geoSourceRows(status(), job())[0].text).toBe('正在下载并校验')
    expect(geoSourceRows(status(), job({ phase: 'applying' }))[0].text).toBe('正在写入并重新加载 dae')
    expect(geoSourceRows(status({ serviceState: 'inactive' }), job({ phase: 'applying' }))[0].text).toBe('正在写入，dae 启动后生效')
  })
})

describe('页头下面的提示', () => {
  it('正在用的来源被删掉最要紧，压过残留和 problem', () => {
    const notice = geoNotice(status({ managed: { ...managed, source: 'custom:0123456789abcdef' }, residuals: [residual({ restorable: true })], problem: '坏了' }))
    expect(notice?.lines).toEqual(['正在用的来源已经被删掉，自动更新不会运行。在下面选一个来源切换。'])
    expect(notice?.action).toBeUndefined()
  })

  it('能恢复的残留用错误色，说哪个文件不见了，并记下要恢复哪一份', () => {
    const notice = geoNotice(status({ residuals: [residual({ restorable: true })] }))
    expect(notice).toMatchObject({ tone: 'err', action: '恢复', act: 'restore', path: '/etc/dae/geosite.dat.kdae-panel-previous' })
    expect(notice?.lines[0]).toContain('geosite.dat 不见了')
  })

  it('两个都缺就把名字一起说；恢复只处理第一份，重载后还能看到另一份', () => {
    const notice = geoNotice(status({ residuals: [
      residual({ restorable: true }),
      residual({ path: '/etc/dae/geoip.dat.kdae-panel-previous', targetPath: '/etc/dae/geoip.dat', restorable: true }),
    ] }))
    expect(notice?.lines[0]).toContain('geosite.dat、geoip.dat 不见了')
    expect(notice?.path).toBe('/etc/dae/geosite.dat.kdae-panel-previous')
  })

  it('能清理的残留说个数和总大小，并给清理按钮', () => {
    const notice = geoNotice(status({ residuals: [
      residual({ path: '/etc/dae/.kdae-panel-geo-a', kind: 'temporary', targetPath: undefined, size: 12 * 1024 * 1024, deletable: true }),
      residual({ path: '/etc/dae/.kdae-panel-geo-b', kind: 'temporary', targetPath: undefined, size: 10 * 1024 * 1024, deletable: true }),
    ] }))
    expect(notice?.action).toBe('清理')
    expect(notice?.act).toBe('cleanup')
    expect(notice?.lines[0]).toContain('2 个临时文件')
    expect(notice?.lines[0]).toContain(formatBytes(22 * 1024 * 1024))
  })

  it('可恢复的压过可清理的，只显示最重要的一条', () => {
    const notice = geoNotice(status({ residuals: [residual({ restorable: true }), residual({ path: '/etc/dae/.kdae-panel-geo-a', kind: 'temporary', deletable: true })] }))
    expect(notice?.act).toBe('restore')
  })

  it('两样都处理不了就把路径写出来，请人到主机上检查', () => {
    const notice = geoNotice(status({ residuals: [residual()] }))
    expect(notice?.action).toBeUndefined()
    expect(notice?.lines[0]).toContain('/etc/dae/geosite.dat.kdae-panel-previous')
    expect(notice?.lines[0]).toContain('主机上检查')
  })

  it('没有残留时说 problem，只有 warnings 用提醒色', () => {
    expect(geoNotice(status({ problem: '不可写', warnings: ['提醒'] }))).toMatchObject({ tone: 'err', lines: ['不可写', '提醒'] })
    expect(geoNotice(status({ warnings: ['提醒'] }))).toMatchObject({ lines: ['提醒'] })
    expect(geoNotice(status({ warnings: ['提醒'] }))?.tone).toBeUndefined()
    expect(geoNotice(status())).toBeUndefined()
  })

  it('任务进行中不把中途的 problem 和 warnings 当故障', () => {
    expect(geoNotice(status({ problem: '坏了', warnings: ['提醒'] }), job())).toBeUndefined()
  })
})

describe('切换确认', () => {
  it('dae 在跑：两段都说清代价和分类变化', () => {
    const request = geoSwitchConfirm(status(), 'v2fly')
    expect(request.title).toBe('切换到 v2fly')
    expect(request.confirmLabel).toBe('切换')
    expect(request.body).toHaveLength(2)
    expect(request.body[0]).toContain('已有连接不会断开')
    expect(request.body[1]).toContain('同名分类')
  })

  it('dae 没在跑：说明启动后生效，也检查不了用到的分类', () => {
    const request = geoSwitchConfirm(status({ serviceState: 'inactive' }), 'v2fly')
    expect(request.body[0]).toContain('dae 启动后生效')
    expect(request.body[1]).toContain('检查不了')
  })

  it('认不出来源时仍然用 source 当标题', () => {
    expect(geoSwitchConfirm(status(), 'custom:gone').title).toBe('切换到 custom:gone')
  })
})

describe('自定义来源的错误', () => {
  it('后端指出 field 就带回对应的框', () => {
    const error = new APIError(400, { error: { code: 'invalid_geo_source', message: '地址不是公网 HTTPS', details: { field: 'geoipUrl' } } })
    expect(geoFieldError(error)).toEqual({ field: 'geoipUrl', message: '地址不是公网 HTTPS' })
  })

  it('不认识的 field 和普通错误都不落到某个框下面', () => {
    expect(geoFieldError(new APIError(400, { error: { message: '满了', details: { field: 'nope' } } })).field).toBeUndefined()
    expect(geoFieldError(new Error('网断了'))).toEqual({ field: undefined, message: '网断了' })
  })

  it('编辑时把五个字段都带回来，新建为空', () => {
    const saved = { id: '0123456789abcdef', source: 'custom:0123456789abcdef' as const, label: '自建', geoipUrl: 'https://a.example.com/geoip.dat', geoipSha256Url: 'https://a.example.com/ip.sum', geositeUrl: 'https://a.example.com/geosite.dat', geositeSha256Url: 'https://a.example.com/site.sum' }
    expect(geoSourceInput(saved)).toEqual({ label: '自建', geoipUrl: saved.geoipUrl, geoipSha256Url: saved.geoipSha256Url, geositeUrl: saved.geositeUrl, geositeSha256Url: saved.geositeSha256Url })
    expect(geoSourceInput()).toEqual({ label: '', geoipUrl: '', geoipSha256Url: '', geositeUrl: '', geositeSha256Url: '' })
  })
})
