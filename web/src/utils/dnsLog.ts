import type { DNSRecord } from '../types/api'

function rejected(record: Pick<DNSRecord, 'status' | 'cached' | 'upstream' | 'answers'>): boolean {
  return record.status === 'NOERROR' && !record.cached && !record.upstream && record.answers.length === 0
}

/** 查询日志一行的「结果」和「来源」。 */
export function dnsResult(record: Pick<DNSRecord, 'type' | 'status' | 'cached' | 'upstream' | 'answers'>): { text: string; tone: '' | 'dim' | 'bad' } {
  switch (record.status) {
    case 'TIMEOUT':
      return { text: '上游没有回应', tone: 'bad' }
    case 'ERROR':
      return { text: '查询失败', tone: 'bad' }
    case 'SERVFAIL':
      return { text: '上游解析失败', tone: 'bad' }
    case 'REFUSED':
      return record.upstream
        ? { text: '上游拒绝回答', tone: 'bad' }
        : { text: '查询太多，dae 没有处理', tone: 'bad' }
    case 'NXDOMAIN':
      return { text: '域名不存在', tone: 'dim' }
    case 'NOERROR': {
      if (rejected(record)) return { text: '已拒绝', tone: 'dim' }
      const sameType = record.answers.filter((answer) => answer.type.toUpperCase() === record.type.toUpperCase())
      const answers = sameType.length ? sameType : record.answers
      if (!answers.length) return { text: '没有记录', tone: 'dim' }
      return {
        text: answers.length > 1 ? `${answers[0].data} 等 ${answers.length} 个` : answers[0].data,
        tone: '',
      }
    }
    default:
      return { text: record.status, tone: 'bad' }
  }
}

export function upstreamLabel(upstream: string, names: ReadonlyMap<string, string>): string {
  if (!upstream) return ''
  if (upstream === 'asis') return '原 DNS 服务器'
  const name = names.get(upstream)
  if (name) return name
  try {
    const host = new URL(upstream).hostname
    if (host) return host.replace(/^\[(.*)\]$/, '$1')
  } catch {
    // 不是完整 URL 就原样显示。
  }
  return upstream
}

export function dnsSource(record: Pick<DNSRecord, 'status' | 'cached' | 'upstream' | 'answers'>, names: ReadonlyMap<string, string>): string {
  if (record.cached) return '缓存'
  if (rejected(record)) return '规则'
  if (!record.upstream) return '—'
  return upstreamLabel(record.upstream, names)
}
