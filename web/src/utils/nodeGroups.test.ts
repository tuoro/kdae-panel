import { describe, expect, it } from 'vitest'
import type { DaeGroup, DaeNode, DaeProbeResult } from '../types/api'
import {
  displayTcp,
  groupCurrent,
  groupKindLabel,
  latencyText,
  mergeProbeResults,
  reconcileOrder,
  sortNodeIds,
  unavailableCount,
  visibleNodeIds,
} from './nodeGroups'

function node(id: string, name: string, tcp: DaeNode['tcp'] = null): DaeNode {
  return { id, name, protocol: 'shadowsocks', subscription: 'sub', tcp, udp: null }
}

function health(state: 'healthy' | 'unavailable', latencyMs: number | null, at: number | null) {
  return { state, latencyMs, at }
}

const healthy = (latencyMs: number, at: number) => health('healthy', latencyMs, at)
const unavailable = (at: number) => health('unavailable', null, at)

describe('节点延迟显示', () => {
  it('测速结果严格更新时才覆盖健康值，同时刻保留健康值', () => {
    const n = node('n1', '香港', healthy(50, 100))
    const newer: DaeProbeResult = { id: 'n1', state: 'healthy', latencyMs: 20, at: 101, error: '' }
    expect(displayTcp(n, { n1: newer })).toMatchObject({ latencyMs: 20, source: 'probe', at: 101 })
    expect(displayTcp(n, { n1: { ...newer, at: 100 } })).toMatchObject({ latencyMs: 50, source: 'health' })
    expect(displayTcp(n, { n1: { ...newer, at: 99 } })).toMatchObject({ latencyMs: 50, source: 'health' })
  })

  it('迟到的旧测速不会覆盖更晚到达的测速结果', () => {
    const first = mergeProbeResults({}, [{ id: 'n1', state: 'healthy', latencyMs: 10, at: 10, error: '' }])
    const late = mergeProbeResults(first, [
      { id: 'n1', state: 'healthy', latencyMs: 99, at: 9, error: '' },
      { id: 'n2', state: 'unknown', latencyMs: null, at: 99, error: '' },
      { id: 'n3', state: 'healthy', latencyMs: null, at: null, error: '' },
    ])
    expect(late).toBe(first)
  })
})

describe('TCP 口径', () => {
  it('不可用只数 unavailable，未检测不算；无延迟的健康也不可排序', () => {
    const nodes = [
      node('a', 'A', unavailable(1)),
      node('b', 'B', null),
      node('c', 'C', healthy(5, 1)),
    ]
    expect(unavailableCount(nodes, {})).toBe(1)
    expect(latencyText(displayTcp(nodes[1], {}))).toBe('未检测')
    expect(latencyText(displayTcp(nodes[0], {}))).toBe('不可用')
  })

  it('按延迟排序时健康在前，未检测/不可用在后并按名称', () => {
    const nodes = new Map<string, DaeNode>([
      ['u', node('u', '未检测')],
      ['b', node('b', '乙', healthy(30, 1))],
      ['a', node('a', '甲', healthy(10, 1))],
      ['x', node('x', '不可用', unavailable(1))],
      ['n', node('n', '健康正常', healthy(20, 1))],
    ])
    expect(sortNodeIds(['u', 'x', 'b', 'a', 'n'], nodes, 'latency', {})).toEqual(['a', 'n', 'b', 'x', 'u'])
  })

  it('节点 id 跨组共用同一份测速结果', () => {
    const probe: DaeProbeResult = { id: 'shared', state: 'healthy', latencyMs: 8, at: 50, error: '' }
    const probes = { shared: probe }
    expect(displayTcp(node('shared', 'A', healthy(30, 10)), probes)).toMatchObject({ latencyMs: 8, source: 'probe' })
    expect(displayTcp(node('shared', 'B', null), probes)).toMatchObject({ latencyMs: 8, source: 'probe' })
  })
})

describe('分组与顺序', () => {
  const group = (overrides: Partial<DaeGroup>): DaeGroup => ({
    id: 'g', name: '组', policy: 'select(0)', kind: 'select', tcp: 'a', udp: 'a', pinned: false, members: ['a', 'b'],
    ...overrides,
  })

  it('固定/随机标签与摘要', () => {
    expect(groupKindLabel(group({}))).toBe('手动选择')
    expect(groupKindLabel(group({ policy: 'min_moving_avg', kind: 'pin' }))).toBe('自动选择')
    expect(groupKindLabel(group({ policy: 'random', kind: 'pin' }))).toBe('随机')
    expect(groupKindLabel(group({ kind: 'pin', pinned: true }))).toBe('已固定')
    expect(groupKindLabel(group({ kind: 'none' }))).toBe('固定节点')
  })

  it('TCP/UDP 不同时写两段当前节点', () => {
    const nodes = new Map([['a', node('a', '节点 A')], ['b', node('b', '节点 B')]])
    expect(groupCurrent(group({ tcp: 'a', udp: 'b' }), nodes, {})).toMatchObject({
      different: true, tcpName: '节点 A', udpName: '节点 B',
    })
  })

  it('刷新时保留已有顺序、追加新节点、移除消失的节点', () => {
    expect(reconcileOrder(['b', 'a', 'gone'], ['new', 'a', 'b', 'c'])).toEqual(['b', 'a', 'new', 'c'])
  })

  it('可见节点只由名称过滤，不改变顺序', () => {
    const nodes = new Map([['a', node('a', '香港 01')], ['b', node('b', '日本 02')]])
    expect(visibleNodeIds(['b', 'a'], nodes, '香港')).toEqual(['a'])
    expect(visibleNodeIds(['b', 'a'], nodes, '')).toEqual(['b', 'a'])
  })
})
