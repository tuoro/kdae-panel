import { describe, expect, it } from 'vitest'
import { flattenOutline, outlineSections } from './configOutline'
import type { DaeOutline } from '../types/api'

// 从真实 outline 截取，覆盖实际出现的全部叶子类型和带下级的 config.*。
const outline: DaeOutline = {
  version: 'unstable-20261218.r1635.dd083d',
  leaves: [],
  structure: [
    {
      name: 'Global', mapping: 'global', type: 'config.Global', structure: [
        { name: 'TproxyPort', mapping: 'tproxy_port', type: 'uint16', defaultValue: '12345' },
        { name: 'SoMarkFromDae', mapping: 'so_mark_from_dae', type: 'uint32' },
        { name: 'LogLevel', mapping: 'log_level', type: 'string', defaultValue: 'info' },
        { name: 'Flag', mapping: 'udp_check_dns', type: 'int', defaultValue: '8' },
        { name: 'Auto', mapping: 'auto_config_kernel_parameter', type: 'bool', defaultValue: 'true' },
        { name: 'CheckInterval', mapping: 'check_interval', type: 'time.Duration', defaultValue: '30s' },
        { name: 'TcpCheckUrl', mapping: 'tcp_check_url', type: 'string', defaultValue: 'http://cp.cloudflare.com' },
        { name: 'Fallback', mapping: 'fallback', type: 'config.FunctionOrString' },
      ],
    },
    { name: 'Subscription', mapping: 'subscription', type: 'config.KeyableString', desc: 'Subscriptions defined here will be resolved as nodes.' },
    { name: 'Node', mapping: 'node', type: 'config.KeyableString', desc: 'Nodes defined here will be merged as a part of the global node pool.' },
    {
      name: 'Group', mapping: 'group', type: 'config.Group', structure: [
        { name: 'Name', mapping: '_', type: 'string' },
        { name: 'Filter', mapping: 'filter', type: '[]*config_parser.Function' },
        { name: 'FilterAnnotation', mapping: '_', type: '[]*config_parser.Param' },
        { name: 'Policy', mapping: 'policy', type: 'config.FunctionListOrString' },
      ],
    },
    {
      name: 'Routing', mapping: 'routing', type: 'config.Routing', structure: [
        { name: 'Rules', mapping: '_', type: 'config_parser.RoutingRule' },
        { name: 'Fallback', mapping: 'fallback', type: 'config.FunctionOrString', desc: 'fallback outbound' },
      ],
    },
    {
      name: 'Dns', mapping: 'dns', type: 'config.Dns', structure: [
        {
          name: 'Routing', mapping: 'routing', type: 'config.DnsRouting', structure: [
            {
              name: 'Request', mapping: 'request', type: 'config.DnsRequestRouting', structure: [
                { name: 'Rules', mapping: '_', type: 'config_parser.RoutingRule' },
                { name: 'Fallback', mapping: 'fallback', type: 'config.FunctionOrString' },
              ],
            },
            {
              name: 'Response', mapping: 'response', type: 'config.DnsResponseRouting', structure: [
                { name: 'Rules', mapping: '_', type: 'config_parser.RoutingRule' },
                { name: 'Fallback', mapping: 'fallback', type: 'config.FunctionOrString' },
              ],
            },
          ],
        },
        { name: 'OptimisticCache', mapping: 'optimistic_cache', type: 'bool', defaultValue: 'true' },
        { name: 'MaxCacheSize', mapping: 'max_cache_size', type: 'int', defaultValue: '65536' },
      ],
    },
    { name: 'Api', mapping: 'api', type: 'config.Api', structure: [{ name: 'Secret', mapping: 'secret', type: 'string' }] },
  ],
}

describe('configOutline', () => {
  it('没有下级的 node/subscription 各占一行，路径里不出现 _', () => {
    const rows = flattenOutline(outline)
    expect(rows.find((row) => row.path === 'node')).toMatchObject({ section: 'node', type: '键值映射', description: 'Nodes defined here will be merged as a part of the global node pool.' })
    expect(rows.find((row) => row.path === 'subscription')).toMatchObject({ section: 'subscription', type: '键值映射' })
    expect(rows.some((row) => row.path.split('.').includes('_'))).toBe(false)
    expect(rows.filter((row) => row.section === 'group').map((row) => row.path)).toEqual(['name', 'filter', 'filter_annotation', 'policy'])
  })
  it('按真实 outline 翻译类型并保留必填/可重复', () => {
    const rows = flattenOutline(outline)
    const type = (path: string) => rows.find((row) => row.path === path)?.type
    expect(type('tproxy_port')).toBe('数字')
    expect(type('so_mark_from_dae')).toBe('数字')
    expect(type('auto_config_kernel_parameter')).toBe('布尔')
    expect(type('check_interval')).toBe('时长')
    expect(type('filter')).toBe('函数列表')
    expect(type('filter_annotation')).toBe('参数列表')
    expect(type('policy')).toBe('函数列表或文字')
    expect(type('routing')).toBe('DNS 路由配置')
    expect(type('routing.request')).toBe('DNS 请求路由')
    expect(type('routing.response')).toBe('DNS 应答路由')
    expect(type('rules')).toBe('路由规则')
    expect(type('fallback')).toBe('函数或文字')
    expect(type('filter')).not.toContain('必填')
  })
  it('global 段用中文名称和说明，字段没有多余的 name/required/array', () => {
    const rows = flattenOutline(outline)
    const logLevel = rows.find((row) => row.path === 'log_level')
    expect(logLevel?.search).toContain('日志级别')
    expect(logLevel?.type).toBe('文字')
    expect(rows.find((row) => row.section === 'routing' && row.path === 'fallback')?.description).toBe('fallback outbound')
    expect(rows.every((row) => !('name' in row) && !('required' in row) && !('array' in row))).toBe(true)
  })
  it('段列表从拍平结果里取，包含全部顶层段', () => {
    expect(outlineSections(flattenOutline(outline))).toEqual([
      { value: 'global', label: 'global' },
      { value: 'subscription', label: 'subscription' },
      { value: 'node', label: 'node' },
      { value: 'group', label: 'group' },
      { value: 'routing', label: 'routing' },
      { value: 'dns', label: 'dns' },
      { value: 'api', label: 'api' },
    ])
  })
})
