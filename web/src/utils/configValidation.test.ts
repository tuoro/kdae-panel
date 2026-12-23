import { describe, expect, it } from 'vitest'
import { explain, parseDaeValidationError } from './configValidation'

describe('parseDaeValidationError', () => {
  it('语法错误去掉前缀、临时路径和 line 标记', () => {
    const raw = "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-3648730407.dae:\nline 35:15 token recognition error at: '='"
    expect(parseDaeValidationError(raw)).toEqual({ line: 35, reason: "token recognition error at: '='" })
  })
  it('EOF 错误给出最后一行', () => {
    const raw = "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-1.dae:\nline 44:0 no viable alternative at input '<EOF>'"
    expect(parseDaeValidationError(raw)).toEqual({ line: 44, reason: "no viable alternative at input '<EOF>'" })
  })
  it('分组名写错换成中文', () => {
    const missing = 'outbound (group) "nosuch" not found; please define it in section "group"'
    expect(parseDaeValidationError(`dae 配置校验失败: invalid routing rules: failed to parse 'dip(1.1.1.1)': ${missing}`)).toEqual({ reason: 'dip(1.1.1.1) 的去向写错了，没有「nosuch」这个分组' })
    expect(parseDaeValidationError(`dae 配置校验失败: invalid routing rules: ${missing}`)).toEqual({ reason: '没有「nosuch」这个分组' })
    expect(parseDaeValidationError("dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-1.dae:\nline 8:4 token recognition error at: '代'")).toEqual({ line: 8, reason: '「代」不能直接写在这里。名称只能用英文，其他地方的中文要加引号' })
  })
  it('未知函数和 duration 错误不被改写', () => {
    expect(parseDaeValidationError('dae 配置校验失败: unknown function: dipp')).toEqual({ reason: 'unknown function: dipp' })
    expect(parseDaeValidationError('value "abc" cannot be convert to time.Duration')).toEqual({ reason: 'value "abc" cannot be convert to time.Duration' })
  })
  it('DNS 的几种错误换成中文', () => {
    const missing = 'upstream "nosuch" not found; please define it in "dns.upstream"'
    expect(explain(`failed to parse 'upstream(nosuch)': ${missing}`)).toBe('upstream(nosuch) 写错了，没有「nosuch」这个上游')
    expect(explain(missing)).toBe('没有「nosuch」这个上游')
    expect(explain("failed to parse 'qtype(foo)': unknown DNS request type: foo")).toBe('qtype(foo) 写错了，没有「foo」这种查询类型')
    expect(explain("failed to parse 'qname(a.example)': addQName: unsupported key: ")).toBe('qname(a.example) 写错了，域名前面要写 suffix:、full: 这样的前缀')
  })
  it('重载失败去掉命令用法', () => {
    expect(explain('dae 重载失败: Error: reload failed: reload serve failed before becoming ready\nUsage:\n  dae reload [pid]')).toContain('没有准备好')
    expect(explain('dae 重载失败: Error: other\nUsage:\n  dae reload [pid]')).toBe('dae 重载失败: Error: other')
  })
  it('订阅下载错误换成中文', () => {
    expect(explain('bootstrap resolver returned no usable address for "feed.example.net"')).toBe('查不到 feed.example.net 的地址')
    expect(explain('Get "http://feed.example.net:8099/flaky?token=secret": bootstrap resolver returned no usable address for "feed.example.net"')).toBe('查不到 feed.example.net 的地址')
    expect(explain('bootstrap resolver returned no usable address for feed.example.net.')).toBe('查不到 feed.example.net 的地址')
    expect(explain('bootstrap resolver returned no usable address for "sub.feed.example.net"')).toBe('查不到 sub.feed.example.net 的地址')
    expect(explain('subscription answered HTTP 403')).toBe('服务商返回 403')
    expect(explain('subscription answered HTTP 504')).toBe('服务商返回 504')
    expect(explain('subscription resolved to 0 nodes')).toBe('下载到的内容里没有节点')
  })
})
