import { isIP } from './global'

export const DOMAIN_PREFIXES = ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext', 'domain', 'contains']
export const DNS_DOMAIN_PREFIXES = ['geosite', 'full', 'keyword', 'regex', 'suffix', 'ext']

export function checkRegex(pattern: string): string {
  if (/\(\?<?[=!]|\\[1-9]/.test(pattern)) return '正则里不能用前后查找和反向引用'
  try {
    new RegExp(pattern.replace(/\(\?P</g, '(?<').replace(/\(\?[imsU-]+([:)])/g, (_, end) => end === ':' ? '(?:' : ''))
    return ''
  } catch {
    return '正则写法不对'
  }
}

export function checkDomain(value: string, prefixes: readonly string[] = DOMAIN_PREFIXES): string {
  if (value.includes(':')) {
    const split = value.indexOf(':')
    const prefix = value.slice(0, split)
    const text = value.slice(split + 1).replace(/^(['"])(.*)\1$/, '$2')
    if (!prefixes.includes(prefix)) return `没有 ${prefix}: 这种写法`
    if (!text) return '冒号后面要写内容'
    if (prefix === 'regex') return checkRegex(text)
    return /[\s/]/.test(text) ? '域名里不能有空格和斜杠' : ''
  }
  if (/[\s/:]/.test(value)) return '域名里不能有空格、斜杠和冒号'
  if (value.includes('*')) return '不用写通配符，直接写域名就会连子域名一起匹配'
  return ''
}

export function checkAddress(value: string): string {
  if (/^(?:geoip|ext):./.test(value)) return ''
  const [, ip, bits] = /^([^/]*)(?:\/(\d+))?$/.exec(value) ?? []
  return ip && isIP(ip) && Number(bits ?? 0) <= (ip.includes(':') ? 128 : 32) ? '' : '要写成 198.51.100.7、198.51.100.0/24 或 geoip:cn 这样'
}

export function checkPort(value: string): string {
  const [, low, high = low] = /^(\d+)(?:-(\d+))?$/.exec(value) ?? []
  return low && Number(low) <= Number(high) && Number(high) <= 65535 ? '' : '要写成 443 或 8000-9000 这样，最大 65535，前面的不能比后面的大'
}

export const checkMAC = (value: string) => /^[\da-f]{2}(?::[\da-f]{2}){5}$/i.test(value) ? '' : '要写成 02:42:ac:11:00:02 这样'

export const checkDSCP = (value: string) => /^(?:0x[\da-f]+|\d+)$/i.test(value) && Number(value) <= 63 ? '' : '要填 0 到 63 的整数'
