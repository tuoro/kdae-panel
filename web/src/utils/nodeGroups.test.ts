import { describe, expect, it } from 'vitest'
import type { ConnectionsResponse, DaeGroup, DaeNode, DaeProbeResult } from '../types/api'
import {
  applyProbeResults,
  groupKindLabel,
  groupStatusParts,
  isRandomGroup,
  latencyText,
  mergeHealthNodes,
  nodesNoticeOptions,
  reconcileOrder,
  sortNodeIds,
  unavailableCount,
  visibleNodeIds,
} from './nodeGroups'
import type { NativeAPIPrompt } from '../composables/useNativeAPI'
import { apiNotice } from './apiNotice'

function node(id: string, name: string, tcp: DaeNode['tcp'] = null): DaeNode {
  return { id, name, protocol: 'shadowsocks', subscription: 'sub', tcp, udp: null }
}

function health(state: 'healthy' | 'unavailable', latencyMs: number | null, at: number | null) {
  return { state, latencyMs, at }
}

const healthy = (latencyMs: number, at: number) => health('healthy', latencyMs, at)
const unavailable = (at: number) => health('unavailable', null, at)

describe('测速只覆盖一次节点 tcp', () => {
  it('更晚的测速替换 tcp；旧测速、unknown、无 at 不覆盖', () => {
    const before = new Map([['n1', node('n1', '香港', healthy(50, 100))]])
    const results: DaeProbeResult[] = [
      { id: 'n1', state: 'healthy', latencyMs: 20, at: 101, error: '' },
    ]
    const after = applyProbeResults(before, results)
    expect(after.get('n1')?.tcp).toEqual(healthy(20, 101))
    expect(before.get('n1')?.tcp).toEqual(healthy(50, 100))
    expect(applyProbeResults(after, [{ id: 'n1', state: 'healthy', latencyMs: 99, at: 100, error: '' }])).toBe(after)
    expect(applyProbeResults(after, [{ id: 'n1', state: 'unknown', latencyMs: null, at: 999, error: '' }])).toBe(after)
    expect(applyProbeResults(after, [{ id: 'n1', state: 'healthy', latencyMs: 1, at: null, error: '' }])).toBe(after)
  })

  it('同一节点在其他组里也是同一条线路', () => {
    const before = new Map([
      ['n1', node('n1', 'A', healthy(50, 10))],
      ['n2', node('n2', 'B', null)],
    ])
    const after = applyProbeResults(before, [{ id: 'n1', state: 'healthy', latencyMs: 8, at: 50, error: '' }])
    expect(after.get('n1')?.tcp?.latencyMs).toBe(8)
    expect(after.get('n2')?.tcp).toBeNull()
  })

  it('健康轮询更晚才替换测速值，旧健康值不盖住测速值', () => {
    const probed = applyProbeResults(new Map([['n1', node('n1', 'A', healthy(50, 100))]]), [
      { id: 'n1', state: 'healthy', latencyMs: 20, at: 200, error: '' },
    ])
    const older = mergeHealthNodes(probed, [node('n1', 'A', healthy(40, 150))])
    expect(older.get('n1')?.tcp).toEqual(healthy(20, 200))
    const newer = mergeHealthNodes(older, [node('n1', 'A', healthy(30, 300))])
    expect(newer.get('n1')?.tcp).toEqual(healthy(30, 300))
  })
})

describe('TCP 口径与排序', () => {
  it('不可用只数 unavailable，未检测不算', () => {
    const nodes = [node('a', 'A', unavailable(1)), node('b', 'B', null), node('c', 'C', healthy(5, 1))]
    expect(unavailableCount(nodes)).toBe(1)
    expect(latencyText(nodes[1].tcp)).toBe('未检测')
    expect(latencyText(nodes[0].tcp)).toBe('不可用')
  })

  it('按延迟排序健康在前，未检测/不可用在后并按名称（数字自然序）', () => {
    const nodes = new Map<string, DaeNode>([
      ['u', node('u', '未检测')],
      ['b', node('b', '乙', healthy(30, 1))],
      ['a', node('a', '甲', healthy(10, 1))],
      ['x', node('x', '不可用', unavailable(1))],
      ['n', node('n', '健康正常', healthy(20, 1))],
    ])
    expect(sortNodeIds(['u', 'x', 'b', 'a', 'n'], nodes, 'latency')).toEqual(['a', 'n', 'b', 'x', 'u'])
  })

  it('按名称使用数字自然序：HK 2 在 HK 10 前', () => {
    const nodes = new Map<string, DaeNode>([
      ['ten', node('ten', 'HK 10')],
      ['two', node('two', 'HK 2')],
    ])
    expect(sortNodeIds(['ten', 'two'], nodes, 'name')).toEqual(['two', 'ten'])
  })
})

describe('分组摘要与顺序', () => {
  const group = (overrides: Partial<DaeGroup>): DaeGroup => ({
    id: 'g', name: '组', policy: 'select(0)', kind: 'select', tcp: 'a', udp: 'a', pinned: false, members: ['a', 'b'],
    ...overrides,
  })

  it('固定/随机标签与摘要', () => {
    expect(groupKindLabel(group({}))).toBe('手动选择')
    expect(groupKindLabel(group({ policy: 'min_moving_avg', kind: 'pin' }))).toBe('自动选择')
    expect(groupKindLabel(group({ policy: 'random', kind: 'pin' }))).toBe('随机')
    expect(groupKindLabel(group({ kind: 'pin', pinned: true }))).toBe('已固定')
    expect(groupKindLabel(group({ policy: 'fixed(0)', kind: 'none' }))).toBe('固定节点')
    expect(groupKindLabel({ policy: 'select', pinned: false })).toBe('手动选择')
  })

  it('随机未固定只保留随机说明和数量，不显示未选择节点', () => {
    const random = group({ policy: 'random', kind: 'pin', tcp: null, udp: null })
    expect(isRandomGroup(random)).toBe(true)
    expect(groupStatusParts(random, [node('a', 'A')])).toEqual(['每条连接随机用一个节点', '1 个节点'])
    expect(isRandomGroup({ ...random, pinned: true })).toBe(false)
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

describe('读不到节点接口时的那句话', () => {
  const connections = (enabled: boolean, supported: boolean, serviceRunning = true) =>
    ({ serviceRunning, source: 'log', nativeApi: { supported, enabled, reachable: false } }) as ConnectionsResponse
  const notice = (code: string, ...rest: [ConnectionsResponse | null | undefined, NativeAPIPrompt?]) => apiNotice({ code, message: '原因' }, rest[0], rest[1] ?? 'none', nodesNoticeOptions)

  it('没问题就没有', () => expect(apiNotice(null, undefined, 'none', nodesNoticeOptions)).toBeNull())

  it('这个版本没有接口：不给按钮', () => {
    const text = '当前 dae 不支持节点接口，无法查看延迟、切换和测速，但仍可编辑。'
    expect(notice('dae_api_unsupported', undefined)).toEqual({ text, reason: 'unsupported' })
    expect(notice('dae_api_disabled', connections(false, false))).toEqual({ text, reason: 'unsupported' })
  })

  it('没开启、开了没重启：给开启或重启的按钮，不说不支持', () => {
    expect(notice('dae_api_disabled', connections(false, true), 'offer')).toMatchObject({ text: expect.stringContaining('没有开启'), action: 'enable' })
    expect(notice('dae_api_unreachable', connections(true, false), 'restart')).toMatchObject({ text: expect.stringContaining('重启 dae'), action: 'enable' })
  })

  it('dae 没有运行：每 10 秒会自己再读，不给按钮', () => {
    expect(notice('dae_api_unreachable', connections(true, false, false), 'none')).toEqual({ text: expect.stringMatching(/^dae 没有运行，/), reason: 'stopped' })
  })

  it('还没问到 dae 的状态先说正在检查；问不到或者别的错写原因，给重试', () => {
    expect(notice('dae_api_disabled', undefined)?.text).toContain('正在检查')
    const failed = { text: '读取节点失败：原因', action: 'retry', reason: 'failed' }
    expect(notice('dae_api_unreachable', null)).toEqual(failed)
    expect(notice('dae_api_unreachable', connections(true, false))).toEqual(failed)
    expect(notice('dae_api_unauthorized', undefined)).toEqual(failed)
  })
})
