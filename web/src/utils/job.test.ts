import { expect, it } from 'vitest'
import { splitError } from './job'

it('把后端的原因和 dae 的原话分开，拆不开就不拆', () => {
  expect(splitError('新版本拒绝当前配置，已中止安装：dae 校验未通过：unknown function: dscpx')).toEqual(['新版本拒绝当前配置，已中止安装', 'dae 校验未通过：unknown function: dscpx'])
  expect(splitError('读取备份的 dae: permission denied')).toEqual(['读取备份的 dae', 'permission denied'])
  expect(splitError('下载超时')).toEqual(['下载超时'])
  expect(splitError('读不到 https://example.com/a')).toEqual(['读不到 https://example.com/a'])
  expect(splitError()).toEqual(['未知原因'])
})
