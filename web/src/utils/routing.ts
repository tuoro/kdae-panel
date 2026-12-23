import type { UiSelectOption } from '../components/ui/UiSelect.vue'
import { parseRoutingRules } from './daeconf'
import { isIP } from './global'
import { formatRule, parseOutbound, type ConditionKind, type Outbound } from './rules'

const DOMAIN_PREFIXES = ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext', 'domain', 'contains']

/** dae 用 Go 的正则。写错的能通过校验，到重载才失败，所以在这里拦；Go 独有的写法先换成浏览器认识的再查。 */
function checkRegex(pattern: string): string {
  if (/\(\?<?[=!]|\\[1-9]/.test(pattern)) return '正则里不能用前后查找和反向引用'
  try {
    new RegExp(pattern.replace(/\(\?P</g, '(?<').replace(/\(\?[imsU-]+([:)])/g, (_, end) => end === ':' ? '(?:' : ''))
    return ''
  } catch {
    return '正则写法不对'
  }
}

function checkDomain(value: string): string {
  const [, prefix = '', text] = /^(?:([^:]*):)?(.*)$/.exec(value)!
  if (prefix && !DOMAIN_PREFIXES.includes(prefix)) return `没有 ${prefix}: 这种写法`
  if (!text) return '冒号后面要写内容'
  if (prefix === 'regex') return checkRegex(text)
  if (text.includes('*')) return '不用写通配符，直接写域名就会连子域名一起匹配'
  return /[\s/:]/.test(text) ? '域名里不能有空格、斜杠和冒号' : ''
}

function checkAddress(value: string): string {
  if (/^(?:geoip|ext):./.test(value)) return ''
  const [, ip, bits] = /^([^/]*)(?:\/(\d+))?$/.exec(value) ?? []
  return ip && isIP(ip) && Number(bits ?? 0) <= (ip.includes(':') ? 128 : 32) ? '' : '要写成 198.51.100.7、198.51.100.0/24 或 geoip:cn 这样'
}

function checkPort(value: string): string {
  const [, low, high = low] = /^(\d+)(?:-(\d+))?$/.exec(value) ?? []
  return low && Number(low) <= Number(high) && Number(high) <= 65535 ? '' : '要写成 443 或 8000-9000 这样，最大 65535，前面的不能比后面的大'
}

export const checkMAC = (value: string) => /^[\da-f]{2}(?::[\da-f]{2}){5}$/i.test(value) ? '' : '要写成 02:42:ac:11:00:02 这样'
const checkDSCP = (value: string) => /^(?:0x[\da-f]+|\d+)$/i.test(value) && Number(value) <= 63 ? '' : '要填 0 到 63 的整数'

export const ROUTING_KINDS: readonly ConditionKind[] = [
  { name: 'domain', label: '域名', hint: '每行一个。直接写域名会连子域名一起匹配，也可以用 geosite:、full:、keyword:、regex:。', prefixes: DOMAIN_PREFIXES, check: checkDomain },
  { name: 'dip', alias: 'ip', label: '目标地址', hint: '每行一个 IP 或网段，也可以用 geoip:，例如 geoip:cn。', prefixes: ['geoip', 'ext'], check: checkAddress },
  { name: 'dport', alias: 'port', label: '目标端口', hint: '每行一个端口或范围，例如 443、8000-9000。', check: checkPort },
  { name: 'sip', label: '来源地址', hint: '每行一个 IP 或网段。', prefixes: ['geoip', 'ext'], check: checkAddress },
  { name: 'sport', label: '来源端口', hint: '每行一个端口或范围。', check: checkPort },
  { name: 'mac', label: '来源设备', hint: '每行一个 MAC 地址，例如 02:42:ac:11:00:02。', check: checkMAC },
  { name: 'pname', label: '进程', hint: '每行一个进程名，只对这台机器自己的程序有效。' },
  { name: 'l4proto', label: '协议', options: [{ value: 'tcp', label: 'TCP' }, { value: 'udp', label: 'UDP' }] },
  { name: 'ipversion', label: 'IP 版本', options: [{ value: '4', label: 'IPv4' }, { value: '6', label: 'IPv6' }] },
  { name: 'dscp', label: 'DSCP', hint: '每行一个 0 到 63 的数。', check: checkDSCP },
]

const DIRECT: UiSelectOption = { value: 'direct', label: '直连' }
const BLOCK: UiSelectOption = { value: 'block', label: '拒绝' }
/** 不是真的去向：不接管这些连接的 DNS，其余的交给下面的规则。只能用在规则里，不能用在 fallback。 */
export const PASS_ON: UiSelectOption = { value: 'must_rules', label: '继续往下匹配' }

export const outboundLabel = (name: string) => [DIRECT, BLOCK, PASS_ON].find((option) => option.value === name)?.label ?? name

export function outboundNotes({ must, mark }: Outbound): string[] {
  return [must ? '不接管 DNS' : '', mark && `标记 ${mark}`].filter(Boolean)
}

/** 去向的选项；现在用着的分组如果已经不在了，也要列出来。 */
export function outboundOptions(groups: readonly string[], current?: string): UiSelectOption[] {
  const missing = current && outboundLabel(current) === current && !groups.includes(current)
  return [DIRECT, BLOCK, ...groups.map((name) => ({ value: name, label: name })), ...(missing ? [{ value: current, label: `${current}（没有这个分组）` }] : [])]
}

/** 都不符合时的去向：没写是直连，写了几个就是最后一个生效。 */
export function readFallback(text: string): Outbound {
  const rule = parseRoutingRules(text).findLast((item) => item.isFallback)
  const plain = { name: rule?.outbound ?? 'direct', must: false, mark: '' }
  return parseOutbound(plain.name) ?? plain
}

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
