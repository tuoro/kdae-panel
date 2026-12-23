import { describe, expect, it } from 'vitest'
import type { DaeNode } from '../types/api'
import { describeUse, draftNodes, type NodeSources } from './useNodePage'

const live = (name: string, subscription = ''): DaeNode => ({ id: name, name, protocol: 'ss', subscription, tcp: { state: 'healthy', latencyMs: 20, at: 1 }, udp: null })
const link = (host: string, name = '') => `socks5://${host}:1080${name && `#${name}`}`
const config = (nodes: Record<string, string>, subscriptions: Record<string, string> = {}) => {
  const lines = (entries: Record<string, string>) => Object.entries(entries).map(([tag, value]) => `  ${tag.startsWith('_') ? '' : `${tag}: `}'${value}'\n`).join('')
  return `node {\n${lines(nodes)}}\nsubscription {\n${lines(subscriptions)}}\n`
}
const names = (sources: Partial<NodeSources> & { draft: string }) => {
  const { nodes, complete } = draftNodes({ saved: sources.draft, live: null, cache: [], ...sources })
  return [nodes.map(({ name, subscription, latency }) => [name, subscription, latency].filter(Boolean).join(' ')), complete]
}

describe('保存以后会有哪些节点', () => {
  const saved = config({ kept: link('a'), old: link('b'), bad: 'foo://x' }, { main: 'https://sub.example.com/1', gone: 'https://sub.example.com/2' })
  const nodes = [live('kept'), live('old'), live('香港', 'main'), live('日本', 'gone')]

  it('没有改过就是 dae 现在的那些，dae 不认的链接不算', () => {
    expect(names({ draft: saved, live: nodes })).toEqual([['kept 20 ms', 'old 20 ms', '香港 main 20 ms', '日本 gone 20 ms'], true])
  })

  it('去掉的节点和订阅不算，新写的算，换了链接的不带原来的延迟', () => {
    const draft = config({ old: link('c'), added: link('d'), broken: 'socks5://no-port' }, { main: 'https://sub.example.com/1' })
    expect(names({ draft, saved, live: nodes })).toEqual([['old', 'added', '香港 main 20 ms'], true])
  })

  it('新加的或者换了地址的订阅，不知道有什么节点', () => {
    const draft = config({}, { main: 'https://sub.example.com/new', gone: 'https://sub.example.com/2' })
    expect(names({ draft, saved, live: nodes })[1]).toBe(false)
  })

  it('读不到接口用订阅的缓存，没有缓存就是不知道', () => {
    const draft = config({ kept: link('a'), bad: 'foo://x' }, { main: 'https://sub.example.com/1' })
    const cache = [{ tag: 'main', cachedAt: '', nodes: [{ name: '香港', matches: 1 }] }, { tag: 'gone', cachedAt: '', nodes: [{ name: '日本', matches: 1 }] }]
    expect(names({ draft, saved, cache })).toEqual([['kept', '香港 main'], true])
    expect(names({ draft, saved, cache: cache.slice(1) })).toEqual([['kept'], false])
  })

  it('没有名称的用链接里的名字，也没有就是空的', () => {
    const draft = config({ _1: link('a', '%E9%A6%99%E6%B8%AF'), _2: link('b') })
    expect(names({ draft, live: [live('香港'), live('')] })).toEqual([['香港 20 ms', '20 ms'], true])
  })
})

describe('用在哪些分组', () => {
  const node = { name: '香港', subscription: 'main' }
  const group = (name: string, members: typeof node[] | null = [node]) => ({ name, members })
  const use = (...groups: ReturnType<typeof group>[]) => describeUse(groups, ({ subscription }) => subscription === 'main')

  it('三个以内都写出来，再多就写前两个和总数', () => {
    expect(use(group('proxy'), group('other', []), group('media'))).toBe('用在 proxy、media')
    expect(use(group('a'), group('b'), group('c'))).toBe('用在 a、b、c')
    expect(use(group('a'), group('b'), group('c'), group('d'))).toBe('用在 a、b 等 4 个分组')
  })

  it('有分组算不出成员，就不说没有用到', () => {
    expect(use(group('other', []))).toBe('没有用到')
    expect(use(group('other', []), group('regex', null))).toBe('')
    expect(use(group('proxy'), group('regex', null))).toBe('用在 proxy')
  })
})
