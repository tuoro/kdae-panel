import { describe, expect, it } from 'vitest'
import { parseDaeValidationError } from './configValidation'

describe('parseDaeValidationError', () => {
  it('语法错误去掉前缀、临时路径和 line 标记', () => {
    const raw = "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-3648730407.dae:\nline 35:15 token recognition error at: '='"
    expect(parseDaeValidationError(raw)).toEqual({ line: 35, reason: "token recognition error at: '='" })
  })
  it('EOF 错误给出最后一行', () => {
    const raw = "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-1.dae:\nline 44:0 no viable alternative at input '<EOF>'"
    expect(parseDaeValidationError(raw)).toEqual({ line: 44, reason: "no viable alternative at input '<EOF>'" })
  })
  it('没有行号的错误保留 dae 原话', () => {
    const raw = "dae 配置校验失败: invalid routing rules: failed to parse 'ip(1.1.1.1)': outbound (group) \"nosuch\" not found"
    expect(parseDaeValidationError(raw)).toEqual({ reason: 'invalid routing rules: failed to parse \'ip(1.1.1.1)\': outbound (group) "nosuch" not found' })
  })
  it('未知函数和 duration 错误不被改写', () => {
    expect(parseDaeValidationError('dae 配置校验失败: unknown function: dipp')).toEqual({ reason: 'unknown function: dipp' })
    expect(parseDaeValidationError('value "abc" cannot be convert to time.Duration')).toEqual({ reason: 'value "abc" cannot be convert to time.Duration' })
  })
})
