import { addressKind, domainKind } from './conditions'
import { formatRule, type ConditionKind, type RuleSet, type Target } from './rules'

function checkPort(value: string): string {
  const [, low, high = low] = /^(\d+)(?:-(\d+))?$/.exec(value) ?? []
  return low && Number(low) <= Number(high) && Number(high) <= 65535 ? '' : '要写成 443 或 8000-9000 这样，最大 65535，前面的不能比后面的大'
}

export const checkMAC = (value: string) => /^[\da-f]{2}(?::[\da-f]{2}){5}$/i.test(value) ? '' : '要写成 02:42:ac:11:00:02 这样'
const checkDSCP = (value: string) => /^(?:0x[\da-f]+|\d+)$/i.test(value) && Number(value) <= 63 ? '' : '要填 0 到 63 的整数'

export const ROUTING_KINDS: readonly ConditionKind[] = [
  domainKind('domain', ['domain', 'contains']),
  { ...addressKind('dip', '目标地址'), alias: 'ip' },
  { name: 'dport', alias: 'port', label: '目标端口', hint: '每行一个端口或范围，例如 443、8000-9000。', check: checkPort },
  { ...addressKind('sip', '来源地址'), hint: '每行一个 IP 或网段。' },
  { name: 'sport', label: '来源端口', hint: '每行一个端口或范围。', check: checkPort },
  { name: 'mac', label: '来源设备', hint: '每行一个 MAC 地址，例如 02:42:ac:11:00:02。', check: checkMAC },
  { name: 'pname', label: '进程', hint: '每行一个进程名，只对这台机器自己的程序有效。' },
  { name: 'l4proto', label: '协议', options: [{ value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }] },
  { name: 'ipversion', label: 'IP 版本', options: [{ value: '4', label: 'IPv4' }, { value: '6', label: 'IPv6' }] },
  { name: 'dscp', label: 'DSCP', hint: '每行一个 0 到 63 的数。', check: checkDSCP },
]

const BUILTIN: Target[] = [{ value: 'direct', label: '直连' }, { value: 'block', label: '拒绝' }]
/** 不是真的去向：不接管这些连接的 DNS，其余的交给下面的规则。 */
const PASS_ON: Target = {
  value: 'must_rules', label: '继续往下匹配', ruleOnly: true, hint: '这里不定去向，只让符合的 DNS 查询不交给 dae 处理，再接着看下面的规则。',
}

export const routingRules = (groups: readonly string[]): RuleSet => ({
  path: 'routing', noun: '规则', rest: '其余流量', restNote: '上面一条都不符合的连接',
  kinds: ROUTING_KINDS, targets: [...BUILTIN, ...groups.map((name) => ({ value: name, label: name })), PASS_ON], targetNoun: '分组',
  fallback: 'direct', flags: true,
})

export interface RoutingTemplate {
  value: string
  label: string
  description: string
  /** 要选走代理的分组；要填设备。 */
  needs: ('group' | 'mac')[]
  rules: (group: string, macs: string[]) => string[]
}

export const ROUTING_TEMPLATES: readonly RoutingTemplate[] = [
  {
    value: 'bypass-cn', label: '绕过中国大陆', description: '中国的域名和地址直连，其余走代理', needs: ['group'],
    rules: (group) => ['dip(geoip:cn) -> direct', 'domain(geosite:cn) -> direct', `fallback: ${group}`],
  },
  {
    value: 'gfw', label: '只代理被屏蔽的网站', description: '只有 GFW 列表里的域名走代理，其余直连', needs: ['group'],
    rules: (group) => [`domain(geosite:gfw) -> ${group}`, 'fallback: direct'],
  },
  { value: 'proxy', label: '全部走代理', description: '只有局域网直连', needs: ['group'], rules: (group) => [`fallback: ${group}`] },
  { value: 'direct', label: '全部直连', description: '不走任何代理', needs: [], rules: () => ['fallback: direct'] },
  {
    value: 'device', label: '只代理指定设备', description: '填了 MAC 地址的设备走代理，其余直连', needs: ['group', 'mac'],
    rules: (name, macs) => [
      formatRule({ conditions: [{ name: 'mac', not: false, values: macs }], outbound: { name, must: false, mark: '' } }, ROUTING_KINDS), 'fallback: direct',
    ],
  },
  {
    value: 'back-cn', label: '回国', description: '中国的域名和地址走代理，其余直连', needs: ['group'],
    rules: (group) => [`dip(geoip:cn) -> ${group}`, `domain(geosite:cn) -> ${group}`, 'fallback: direct'],
  },
]

/** 本机的 DNS 程序和局域网在哪个模板里都直连。 */
export function buildRouting({ rules }: RoutingTemplate, group: string, macs: string[]): string {
  return ['pname(NetworkManager, systemd-resolved, dnsmasq) -> must_direct', 'dip(geoip:private) -> direct', ...rules(group, macs)]
    .map((line) => `  ${line}`).join('\n')
}
