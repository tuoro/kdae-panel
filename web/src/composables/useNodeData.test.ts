import { describe, expect, it } from 'vitest'
import type { DaeNode } from '../types/api'
import { composeNodeItems } from './useNodeData'

const node = (id: string, name: string, subscription = ''): DaeNode => ({
  id, name, protocol: 'ss', subscription,
  tcp: { state: 'healthy', latencyMs: 20, at: 1 }, udp: null,
})
const link = (name: string, port = 443) => `ss://198.51.100.1:${port}#${name}`

describe('算成员用的节点', () => {
  const saved = `node {\n  old: '${link('old')}'\n  kept: '${link('kept')}'\n  gone: '${link('gone')}'\n}\n`
  it('接口读得到：去掉改了或删了的手动节点，保留订阅节点和没有改的手动节点', () => {
    const draft = `node {\n  old: '${link('old2')}'\n  kept: '${link('kept')}'\n  added: '${link('added')}'\n  broken: 'http://no-node'\n}\n`
    const result = composeNodeItems({
      apiAvailable: true, runtime: [node('n1', 'sub', 'main_sub'), node('n2', 'old'), node('n3', 'kept'), node('n4', 'gone')],
      draftContent: draft, savedContent: saved, cacheSources: [],
    })
    expect(result.map((item) => [item.name, item.subscription])).toEqual([
      ['sub', 'main_sub'], ['kept', ''], ['old', ''], ['added', ''],
    ])
    expect(result[0].latency).toBe('20 ms')
  })
  it('接口读得到：存盘里的坏链接不在接口里就不算；草稿新加的坏链接也不算', () => {
    const result = composeNodeItems({
      apiAvailable: true, runtime: [node('n1', 'sub', 'main_sub')],
      draftContent: `node {\n  broken: 'not-a-link'\n  noport: 'ss://198.51.100.1'\n  unknown: 'mystery://198.51.100.1:443#x'\n}\n`, savedContent: '', cacheSources: [],
    })
    expect(result.map((item) => item.name)).toEqual(['sub'])
  })
  it('接口读不到：草稿手动节点加订阅缓存，没有名称用链接 # 后的内容', () => {
    const draft = `node {\n  '${link('中文 节点')}'\n  tagged: '${link('ignored')}'\n}\nsubscription {\n  main_sub: 'https://sub.example.com/x'\n}\n`
    const result = composeNodeItems({
      apiAvailable: false, runtime: [node('n1', 'stale', 'main_sub')],
      draftContent: draft, savedContent: saved,
      cacheSources: [{ tag: 'main_sub', cachedAt: '', nodes: [{ name: '香港 01', matches: 1 }] }],
    })
    expect(result.map((item) => [item.name, item.subscription])).toEqual([
      ['中文 节点', ''], ['tagged', ''], ['香港 01', 'main_sub'],
    ])
  })
})
