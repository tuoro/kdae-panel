import type { UiFact } from '../components/ui/UiFacts.vue'
import type { DNSRecord } from '../types/api'
import { isAPINoticeProblem, type APIProblem } from './apiNotice'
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
    const value = `${Math.round((cached / records.length) * 100)}%`
    facts.push({ label: '缓存命中', value, lead: '缓存命中' })
  }
  const failedValue = count(records.filter(failed).length)
  facts.push({ label: '失败', value: failedValue, lead: '失败' })
  if (cacheEntries !== null) facts.push({ label: '缓存', value: count(cacheEntries), hideMobile: true })
  return facts
}

/** 读到过数据以后即使刷新失败，页头也保留；API 不可用或还没有任何数据时藏起来。 */
export function dnsLogHeaderVisible(
  records: readonly DNSRecord[],
  failure: APIProblem | null,
  loaded: boolean,
  loading: boolean,
): boolean {
  return !loading && loaded && !isAPINoticeProblem(failure) && (!failure || records.length > 0)
}
