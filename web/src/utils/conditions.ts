import type { ConditionKind } from './rules'
import { isIP } from './settings'

/** dae 用 Go 的正则。写错的能通过校验，到重载才失败，所以在这里拦；Go 独有的写法先换成浏览器认识的再查。 */
export function checkRegex(pattern: string, lookaround = false): string {
  if (!lookaround && /\(\?<?[=!]/.test(pattern)) return '正则里不能用前后查找'
  if (/\\[1-9]/.test(pattern)) return '正则里不能用反向引用'
  try {
    new RegExp(pattern.replace(/\(\?P</g, '(?<').replace(/\(\?[imsU-]+([:)])/g, (_, end) => end === ':' ? '(?:' : ''))
    return ''
  } catch {
    return '正则写法不对'
  }
}

function checkDomain(value: string, prefixes: readonly string[]): string {
  const [, prefix = '', text] = /^(?:([^:]*):)?(.*)$/.exec(value)!
  if (prefix && !prefixes.includes(prefix)) return `没有 ${prefix}: 这种写法`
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

/** 分流规则和 DNS 规则都能按域名、按地址匹配，只是函数名和能用的前缀不一样。 */
export function domainKind(name: string, extra: readonly string[] = []): ConditionKind {
  const prefixes = ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext', ...extra]
  return {
    name, label: '域名', prefixes, check: (value) => checkDomain(value, prefixes),
    hint: '每行一个。直接写域名会连子域名一起匹配，也可以用 geosite:、full:、keyword:、regex:。',
  }
}

export const addressKind = (name: string, label: string): ConditionKind =>
  ({ name, label, hint: '每行一个 IP 或网段，也可以用 geoip:，例如 geoip:cn。', prefixes: ['geoip', 'ext'], check: checkAddress })
