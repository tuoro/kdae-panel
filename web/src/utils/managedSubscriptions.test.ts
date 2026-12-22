import { describe, expect, it } from 'vitest'
import type { ManagedSubscription } from '../types/api'
import { managedDefinitions } from './managedSubscriptions'

const items: ManagedSubscription[] = [
  { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B', localUrl: 'file://managed.d/beta' },
  { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A', localUrl: 'file://managed.d/alpha' },
]

describe('managedDefinitions', () => {
  it('按 subscription 节里的 tag 与 localUrl 过滤，并只返回后端定义字段', () => {
    const content = `subscription {\n  alpha: 'file://managed.d/alpha'\n  beta: 'file://managed.d/beta'\n}\n`
    expect(managedDefinitions(content, items)).toEqual([
      { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B' },
      { tag: 'alpha', url: 'https://alpha.example/sub', userAgent: 'UA-A' },
    ])
    const withoutAlpha = `subscription {\n  beta: 'file://managed.d/beta'\n}\n`
    expect(managedDefinitions(withoutAlpha, items)).toEqual([
      { tag: 'beta', url: 'https://beta.example/sub', userAgent: 'UA-B' },
    ])
    expect(managedDefinitions('global {}\n', items)).toEqual([])
  })
})
