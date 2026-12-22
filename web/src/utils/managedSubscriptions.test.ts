import { describe, expect, it } from 'vitest'
import type { ManagedSubscription } from '../types/api'
import { managedDefinitions, managedForContent, managedSnapshot } from './managedSubscriptions'

const items: ManagedSubscription[] = [
  { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B', localUrl: 'file://managed.d/beta' },
  { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A', localUrl: 'file://managed.d/alpha' },
]

describe('managedSubscriptions', () => {
  it('定义按 tag 排序并只保留后端字段', () => {
    expect(managedDefinitions(items)).toEqual([
      { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A' },
      { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B' },
    ])
    expect(managedSnapshot(items)).toBe(managedSnapshot([...items].reverse()))
  })

  it('按 subscription 节里的 tag 与 localUrl 过滤，删掉原文条目后对应定义被排除', () => {
    const content = `subscription {\n  alpha: 'file://managed.d/alpha'\n  beta: 'file://managed.d/beta'\n}\n`
    expect(managedForContent(content, items).map((item) => item.tag)).toEqual(['beta', 'alpha'])
    const withoutAlpha = `subscription {\n  beta: 'file://managed.d/beta'\n}\n`
    expect(managedForContent(withoutAlpha, items).map((item) => item.tag)).toEqual(['beta'])
    expect(managedForContent('global {}\n', items)).toEqual([])
  })
})
