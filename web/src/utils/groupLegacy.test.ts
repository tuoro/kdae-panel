import { describe, expect, it } from 'vitest'
import { includeNodesInGroups } from './groupLegacy'

describe('旧导入页的节点入组过渡', () => {
  it('把导入节点并入已有节点过滤，同时保留其他分组与条件', () => {
    const text = [
      'group {', '  proxy {', '    policy: min_moving_avg', '    filter: name(old_node)', '    filter: subtag(my_sub)', '  }',
      '  direct_group {', '    policy: random', '  }', '}', '',
    ].join('\n')
    const next = includeNodesInGroups(text, ['proxy', 'direct_group'], ['new_node', 'old_node'])
    expect(next).toContain('filter: name(old_node, new_node)')
    expect(next).toContain('filter: subtag(my_sub)')
    expect(next.match(/direct_group \{[\s\S]*?\n  \}/)?.[0]).not.toContain('filter:')
  })

  it('复杂过滤保持原样，并追加独立的显式节点过滤', () => {
    const text = "group {\n  proxy {\n    policy: min\n    filter: name(regex: '^HK') && !name(keyword: '过期')\n  }\n}\n"
    const next = includeNodesInGroups(text, ['proxy'], ['hk_01'])
    expect(next).toContain("filter: name(regex: '^HK') && !name(keyword: '过期')")
    expect(next).toContain('filter: name(hk_01)')
  })

  it('跨行过滤分组保持逐字节不变，避免把新声明插进续行中间', () => {
    const text = "group {\n  proxy {\n    filter: subtag(a) &&\n      !name(keyword: '过期')\n  }\n}\n"
    expect(includeNodesInGroups(text, ['proxy'], ['hk_01'])).toBe(text)
  })
})
