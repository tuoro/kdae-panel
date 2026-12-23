import { describe, expect, it } from 'vitest'
import type { ManagedSubscription } from '../types/api'
import { checkSubscription, describeSubscription, joinCache, managedDefinitions, readSubscription, sourceText, splitCache, type SubscriptionForm } from './subscription'

const ENTRY = { editable: true, lineStart: 0, lineEnd: 0 }
const SOURCE: ManagedSubscription = { tag: 'main_sub', url: 'https://feed.example.net/sub?token=secret', userAgent: 'clash-verge', localUrl: 'file://managed.d/main_sub-0123.sub' }
const form = (change: Partial<SubscriptionForm> = {}): SubscriptionForm => ({ name: 'main_sub', url: 'https://feed.example.net/sub', agent: '', cache: false, ...change })

describe('读写', () => {
  it('https-file:// 是带缓存的 https，写回去还是原样', () => {
    for (const value of ['https-file://feed.example.net/sub', 'http-file://feed.example.net/sub', 'https://feed.example.net/sub', 'file://my.sub']) {
      expect(joinCache(splitCache(value))).toBe(value)
    }
    expect(readSubscription({ ...ENTRY, tag: 'a', value: 'https-file://feed.example.net/sub' })).toEqual(form({ name: 'a', cache: true }))
    expect(joinCache({ url: 'file://my.sub', cache: true })).toBe('file://my.sub')
  })
  it('面板下载的，显示服务商的地址', () => {
    expect(readSubscription({ ...ENTRY, tag: 'main_sub', value: SOURCE.localUrl }, SOURCE)).toEqual({ name: 'main_sub', url: SOURCE.url, agent: 'clash-verge', cache: true })
  })
})

describe('检查', () => {
  it.each(['https://feed.example.net', 'http://198.51.100.1:8080/sub?a=b#c', 'HTTPS://feed.example.net', 'file://my.sub', 'file://subs/my.sub'])('地址可以是 %s', (url) => {
    expect(checkSubscription(form({ url }), [])).toEqual({ name: '', url: '' })
  })
  it.each(['', 'feed.example.net', 'https://', 'ftp://feed.example.net', 'file://', 'file:///etc/my.sub', 'file://../my.sub', 'https://a.example/b c', `https://a.example/'"`])('地址不能是 %s', (url) => {
    expect(checkSubscription(form({ url }), []).url).not.toBe('')
  })
  it('名称', () => {
    expect(checkSubscription(form({ name: '香港' }), []).name).toMatch(/^名称只能用/)
    expect(checkSubscription(form(), ['main_sub']).name).toBe('已经有「main_sub」这个订阅')
    expect(checkSubscription(form({ name: '' }), []).name).not.toBe('')
  })
  it('原来就没有名称的可以留空，要缓存或者面板下载就得有', () => {
    const old = form({ name: '' })
    expect(checkSubscription(old, [], old).name).toBe('')
    expect(checkSubscription({ ...old, cache: true }, [], old).name).not.toBe('')
    expect(checkSubscription({ ...old, agent: 'FlClash' }, [], old).name).not.toBe('')
    expect(checkSubscription(form({ name: '' }), [], form()).name).not.toBe('')
  })
})

it('来源只写主机名，不写密钥', () => {
  for (const url of ['https://feed.example.net/secret?token=secret', 'https://user:secret@feed.example.net:8443', 'feed.example.net/secret']) expect(sourceText(url)).toBe('feed.example.net')
  expect(sourceText('http://[2001:db8::1]:8080/secret')).toBe('[2001:db8::1]')
  expect(sourceText('file://my.sub')).toBe('本机文件 my.sub')
})

it('列表里的状态', () => {
  const now = new Date().toISOString()
  expect(describeSubscription()).toEqual({ nodes: '', updated: '', problem: '', reason: '' })
  expect(describeSubscription({ nodes: 18, updatedAt: now, error: '' })).toMatchObject({ nodes: '18 个节点', updated: expect.stringMatching(/^今天 /), problem: '' })
  expect(describeSubscription({ nodes: 2, updatedAt: '', error: 'subscription answered HTTP 403' })).toEqual({ nodes: '2 个节点', updated: '', problem: '更新失败，仍在使用之前的节点', reason: '服务商返回 403' })
  expect(describeSubscription({ nodes: 0, updatedAt: '', error: 'subscription resolved to 0 nodes' })).toMatchObject({ problem: '下载失败，现在没有节点', reason: '下载到的内容里没有节点' })
  // 面板下载失败，dae 读的是旧文件，自己看不出来
  expect(describeSubscription({ nodes: 5, updatedAt: '', error: '' }, { ...SOURCE, updatedAt: now, lastError: '下载订阅失败' })).toMatchObject({ updated: expect.stringMatching(/^今天 /), problem: '更新失败，仍在使用之前的节点', reason: '下载订阅失败' })
})

it('只把配置里用到的交给面板', () => {
  const text = `subscription {\n  main_sub: '${SOURCE.localUrl}'\n  other: 'https://feed.example.net'\n}\n`
  expect(managedDefinitions(text, [{ ...SOURCE, lastError: 'x' }, { ...SOURCE, localUrl: 'file://managed.d/old.sub' }])).toEqual([{ tag: 'main_sub', url: SOURCE.url, userAgent: 'clash-verge' }])
})
