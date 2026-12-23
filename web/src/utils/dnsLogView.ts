import type { UiFact } from '../components/ui/UiFacts.vue'
import type { DNSRecord } from '../types/api'
import { dnsResult, dnsSource } from './dnsLog'

export interface DNSLogFilter {
  q: string
  failed: boolean
}

/** 搜索页面上看到的文字，也搜没展开的应答地址；不分大小写。 */
export function dnsLogMatches(record: DNSRecord, q: string, names: ReadonlyMap<string, string>): boolean {
  const query = q.trim().toLowerCase()
  if (!query) return true
  return [
    record.name,
    record.client,
    dnsResult(record).text,
    dnsSource(record, names),
    ...record.answers.map((answer) => answer.data),
  ].some((text) => text.toLowerCase().includes(query))
}

function failed(record: DNSRecord): boolean {
  return dnsResult(record).tone === 'bad'
}

export function dnsLogFilter(records: readonly DNSRecord[], filter: DNSLogFilter, names: ReadonlyMap<string, string>): DNSRecord[] {
  return records.filter((record) => (!filter.failed || failed(record)) && dnsLogMatches(record, filter.q, names))
}

/** 页头事实；手机上只留缓存命中与失败。 */
export function dnsLogFacts(records: readonly DNSRecord[], cacheEntries: number | null): UiFact[] {
  const count = (value: number) => `${value.toLocaleString('en-US')} 条`
  const facts: UiFact[] = [{ label: '最近查询', value: count(records.length), hideMobile: true }]
  if (records.length) {
    const cached = records.filter((record) => record.cached).length
    facts.push({ label: '缓存命中', value: `${Math.round((cached / records.length) * 100)}%` })
  }
  facts.push({ label: '失败', value: count(records.filter(failed).length) })
  if (cacheEntries !== null) facts.push({ label: '缓存', value: count(cacheEntries), hideMobile: true })
  return facts
}

/** 列表一次只画前 limit 条，滚到底再加。 */
export function dnsLogPage(records: readonly DNSRecord[], limit: number): DNSRecord[] {
  return records.slice(0, limit)
}
