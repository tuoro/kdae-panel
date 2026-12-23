import { describe, expect, it } from 'vitest'
import type { DaeSubscription, ManagedSubscription, SubscriptionNodeSource } from '../types/api'
import { BAD_NAME, readSection, type Entry } from './daeconf'
import {
  AGENTS,
  checkSubscription,
  managedDefinitions,
  readSubscription,
  saveSubscription,
  sourceText,
  subscriptionState,
  type SubscriptionForm,
} from './subscription'

const URL_MAIN = 'https://feed.example.net/api/v1/subscribe?token=secret'
const LOCAL_MAIN = 'file://managed.d/main-0123456789abcdef.sub'

function form(overrides: Partial<SubscriptionForm> = {}): SubscriptionForm {
  return { name: 'main_sub', url: URL_MAIN, agent: '', cache: false, ...overrides }
}

function entry(tag: string | null, value: string): Entry {
  return { tag, value, editable: true, lineStart: 0, lineEnd: 0 }
}

function managed(overrides: Partial<ManagedSubscription> = {}): ManagedSubscription {
  return {
    tag: 'main_sub', url: URL_MAIN, userAgent: 'Clash Verge', localUrl: LOCAL_MAIN, ...overrides,
  }
}

describe('AGENTS', () => {
  it('列表里有 Clash Verge，且每个选项的 User-Agent 都是非空且不重复的稳定值', () => {
    expect(AGENTS.some((agent) => agent.label === 'Clash Verge')).toBe(true)
    expect(AGENTS.length).toBeGreaterThan(0)
    for (const agent of AGENTS) {
      expect(agent.label).not.toBe('')
      expect(agent.value).not.toBe('')
    }
    expect(new Set(AGENTS.map((agent) => agent.value)).size).toBe(AGENTS.length)
  })
})

describe('readSubscription', () => {
  it('按 localUrl 认出面板下载的订阅：用原地址和 UA，缓存为真，名称来自配置的 tag', () => {
    const item = managed({ tag: 'other_tag' })
    expect(readSubscription(entry('main_sub', item.localUrl), [item])).toEqual({
      name: 'main_sub', url: URL_MAIN, agent: 'Clash Verge', cache: true,
    })
  })

  it('用户自己写的 https-file:// 拆成 https 并打开缓存', () => {
    expect(readSubscription(entry('main_sub', 'https-file://feed.example.net/sub?token=secret'), []))
      .toEqual({ name: 'main_sub', url: 'https://feed.example.net/sub?token=secret', agent: '', cache: true })
  })

  it('普通 http/https/file 地址原样读出，不缓存也不用面板的 UA', () => {
    for (const value of ['https://feed.example.net/sub', 'http://198.51.100.9:8080/sub', 'file://my.sub']) {
      expect(readSubscription(entry('main_sub', value), [])).toEqual({
        name: 'main_sub', url: value, agent: '', cache: false,
      })
    }
  })

  it('没有 tag 的条目名称是空串；读不懂的地址原样交给 checkSubscription 报错', () => {
    expect(readSubscription(entry(null, 'ftp://feed.example.net/sub'), [])).toEqual({
      name: '', url: 'ftp://feed.example.net/sub', agent: '', cache: false,
    })
    expect(readSubscription(entry(null, '不是链接'), []).url).toBe('不是链接')
  })
})

describe('checkSubscription', () => {
  it('合法的 http、https、file 相对地址和 https-file 都能过', () => {
    for (const url of [URL_MAIN, 'http://198.51.100.9:8080/sub', 'file://my.sub', 'https-file://feed.example.net/sub']) {
      expect(checkSubscription(form({ url }), [])).toEqual({ name: '', url: '', agent: '' })
    }
  })

  it('无名称的旧订阅可以继续无名，但要缓存或面板下载就得有名称', () => {
    expect(checkSubscription(form({ name: '' }), []).name).toBe('')
    expect(checkSubscription(form({ name: '', cache: true }), []).name).not.toBe('')
    expect(checkSubscription(form({ name: '', agent: AGENTS[0].value }), []).name).not.toBe('')
  })

  it('名称沿用 tag 规则（direct 可以用），重名用订阅的提示', () => {
    expect(checkSubscription(form({ name: 'bad name' }), []).name).toContain(BAD_NAME)
    expect(checkSubscription(form({ name: 'direct' }), []).name).toBe('')
    expect(checkSubscription(form(), ['main_sub']).name).toBe('已经有「main_sub」这个订阅')
  })

  it('file 地址必须和配置在一起：绝对路径或 .. 路径段都不行', () => {
    for (const url of ['file:///etc/passwd', 'file://../my.sub', 'file://dir/../my.sub']) {
      expect(checkSubscription(form({ url }), []).url).toBe('要和配置文件放在一起，写成 file://my.sub')
    }
  })

  it('空地址、别的协议、不完整地址都报错', () => {
    for (const url of ['', 'ftp://feed.example.net/sub', 'https://', 'feed.example.net/sub']) {
      expect(checkSubscription(form({ url }), []).url).not.toBe('')
    }
  })

  it('地址不能同时有单双引号、以反斜杠结尾或换行', () => {
    for (const url of ["https://feed.example.net/a'b\"c", 'https://feed.example.net/sub\\', 'https://feed.example.net/a\nb']) {
      expect(checkSubscription(form({ url }), []).url).not.toBe('')
    }
  })

  it('UA 不能只有空白、不能换行、不能超过 256 个字；空 UA 表示 dae 下载', () => {
    expect(checkSubscription(form({ agent: '' }), []).agent).toBe('')
    expect(checkSubscription(form({ agent: '   ' }), []).agent).toBe('UA 不能空')
    expect(checkSubscription(form({ agent: 'a\nb' }), []).agent).toBe('UA 不能换行')
    expect(checkSubscription(form({ agent: 'a'.repeat(256) }), []).agent).toBe('')
    expect(checkSubscription(form({ agent: 'a'.repeat(257) }), []).agent).toBe('UA 不能超过 256 个字')
  })
})

describe('sourceText', () => {
  it('远程订阅只显示主机名，不泄露端口、路径、查询串和密钥', () => {
    expect(sourceText('https://feed.example.net:8443/api/v1/sub?token=secret#x')).toBe('feed.example.net')
    expect(sourceText('https-file://feed.example.net/path?token=secret')).toBe('feed.example.net')
    expect(sourceText('https://user:%E5%AF%86%E7%A0%81@feed.example.net/sub')).toBe('feed.example.net')
  })

  it('本机文件只显示文件名（含面板托管的 localUrl）', () => {
    expect(sourceText('file://my.sub')).toBe('本机文件 my.sub')
    expect(sourceText(LOCAL_MAIN)).toBe('本机文件 main-0123456789abcdef.sub')
    expect(sourceText('file://dir/extra/my.sub')).toBe('本机文件 my.sub')
    expect(sourceText('file://my%20sub.sub')).toBe('本机文件 my sub.sub')
  })

  it('解析不了的地址原样返回，不抛异常', () => {
    expect(sourceText('不是链接')).toBe('不是链接')
    expect(sourceText('')).toBe('')
  })
})

describe('saveSubscription', () => {
  it('无 old 时追加到 subscription 段，保留原有注释和 CRLF', () => {
    const text = "# 顶部\r\n\r\nsubscription {\r\n  # 已有注释\r\n  old: 'https://feed.example.net/old'\r\n}\r\n"
    const saved = saveSubscription(text, form({ name: 'new_sub', url: 'https://feed.example.net/new' }))
    expect(saved).toContain("# 已有注释\r\n")
    expect(saved).toContain("  new_sub: 'https://feed.example.net/new'\r\n")
    expect(saved.replaceAll('\r\n', '')).not.toContain('\n')
    expect(readSection(saved, 'subscription').entries.map((item) => item.tag)).toEqual(['old', 'new_sub'])
  })

  it('缓存订阅写成 https-file://，普通订阅保留原地址；无名称时写裸引号地址', () => {
    const cached = saveSubscription('subscription {\n}\n', form({ name: 'main_sub', cache: true }))
    expect(cached).toContain("main_sub: 'https-file://feed.example.net/api/v1/subscribe?token=secret'")
    const plain = saveSubscription('subscription {\n}\n', form({ name: 'main_sub' }))
    expect(plain).toContain(`main_sub: '${URL_MAIN}'`)
    const anonymous = saveSubscription('subscription {\n}\n', form({ name: '' }))
    expect(anonymous).toContain(`  '${URL_MAIN}'`)
    expect(readSection(anonymous, 'subscription').entries[0].tag).toBeNull()
  })

  it('面板下载好的 localUrl 优先于表单地址；有 UA 但没给 localUrl 时写回表单地址', () => {
    const downloaded = saveSubscription('subscription {\n}\n', form({ agent: 'Clash Verge' }), LOCAL_MAIN)
    expect(downloaded).toContain(`main_sub: '${LOCAL_MAIN}'`)
    const notDownloaded = saveSubscription('subscription {\n}\n', form({ agent: 'Clash Verge' }))
    expect(notDownloaded).toContain(`main_sub: '${URL_MAIN}'`)
  })

  it('替换旧行时保留行尾注释，改名连订阅引用一起改，CRLF 一个都不少', () => {
    const text = [
      'subscription {',
      "  old_name: 'https://feed.example.net/old' # 留着这条注释",
      '}',
      '',
      'group {',
      '  proxy {',
      '    policy: random',
      '    filter: subtag(old_name)',
      '  }',
      '}',
      '',
    ].join('\r\n')
    const old = readSection(text, 'subscription').entries[0]
    const saved = saveSubscription(text, form({ name: 'new_name', url: 'https://feed.example.net/new' }), undefined, old)
    expect(saved).toContain("  new_name: 'https://feed.example.net/new' # 留着这条注释\r\n")
    expect(saved).toContain('filter: subtag(new_name)')
    expect(saved).not.toContain('old_name')
    expect(saved.replaceAll('\r\n', '')).not.toContain('\n')
  })

  it('名称没变时不动引用；无名称追加后不会改名引用', () => {
    const text = "subscription {\n  main_sub: 'https://feed.example.net/old'\n}\ngroup {\n  proxy {\n    policy: random\n    filter: subtag(main_sub)\n  }\n}\n"
    const old = readSection(text, 'subscription').entries[0]
    const saved = saveSubscription(text, form({ url: 'https://feed.example.net/new' }), undefined, old)
    expect(saved).toContain('filter: subtag(main_sub)')
    expect(saved).toContain("  main_sub: 'https://feed.example.net/new'")
  })

  it('含空格、# 和中文的地址用引号包好，读回来还是原值', () => {
    const url = 'https://feed.example.net/sub?name=中文 01&x=#frag'
    const saved = saveSubscription('subscription {\n}\n', form({ url }))
    expect(readSection(saved, 'subscription').entries[0].value).toBe(url)
  })
})

const LIVE_AT = Date.UTC(2026, 7, 1, 2, 0, 0) / 1000
const live = (overrides: Partial<DaeSubscription> = {}): DaeSubscription => ({
  tag: 'main_sub', nodes: 3, updatedAt: LIVE_AT, error: '', ...overrides,
})
const cache = (overrides: Partial<SubscriptionNodeSource> = {}): SubscriptionNodeSource => ({
  tag: 'main_sub',
  nodes: [{ name: 'a', matches: 1 }, { name: 'b', matches: 1 }],
  cachedAt: '2026-07-01T01:00:00Z',
  ...overrides,
})

describe('subscriptionState', () => {
  const saved = entry('main_sub', URL_MAIN)

  it('没有条目或没有名称就什么都不显示', () => {
    const blank = { nodes: '', updated: '', problem: '', reason: '' }
    expect(subscriptionState({ entry: null, saved: true, live: null })).toEqual(blank)
    expect(subscriptionState({ entry: entry(null, URL_MAIN), saved: true, live: null })).toEqual(blank)
  })

  it('还没存盘的条目显示「保存后读取」，其他字段为空', () => {
    expect(subscriptionState({ entry: saved, saved: false, live: [live()] })).toEqual({
      nodes: '保存后读取', updated: '', problem: '', reason: '',
    })
  })

  it('接口读得到但没有这个 tag 时显示「重载后读取」', () => {
    expect(subscriptionState({ entry: saved, saved: true, live: [live({ tag: 'other' })] })).toEqual({
      nodes: '重载后读取', updated: '', problem: '', reason: '',
    })
    expect(subscriptionState({ entry: saved, saved: true, live: [live({ tag: 'other' })], cache: [cache()] })).toEqual({
      nodes: '重载后读取', updated: '', problem: '', reason: '',
    })
  })

  it('接口读不到且没有缓存就空着；有缓存才用缓存', () => {
    expect(subscriptionState({ entry: saved, saved: true, live: null })).toEqual({
      nodes: '', updated: '', problem: '', reason: '',
    })
    expect(subscriptionState({ entry: saved, saved: true, live: null, cache: [cache()] })).toEqual({
      nodes: '2 个节点', updated: '2026-07-01T01:00:00.000Z', problem: '', reason: '',
    })
    expect(subscriptionState({ entry: saved, saved: true, live: null, cache: [cache({ problem: '缓存损坏' })] }).problem)
      .toBe('缓存损坏')
  })

  it('接口读得到时用 live 的节点数、Unix 秒时间和清洗后的 error', () => {
    expect(subscriptionState({ entry: saved, saved: true, live: [live()] })).toEqual({
      nodes: '3 个节点',
      updated: new Date(LIVE_AT * 1000).toISOString(),
      problem: '',
      reason: '',
    })
    expect(subscriptionState({ entry: saved, saved: true, live: [live({ nodes: 2, error: '403 Forbidden' })] })).toEqual({
      nodes: '2 个节点',
      updated: new Date(LIVE_AT * 1000).toISOString(),
      problem: '没有更新成功，还在用之前的节点',
      reason: '403 Forbidden',
    })
    expect(subscriptionState({ entry: saved, saved: true, live: [live({ nodes: 0, error: 'timeout' })] })).toMatchObject({
      nodes: '0 个节点',
      problem: '没有下载成功，现在没有节点',
      reason: 'timeout',
    })
  })

  it('接口读得到但没给时间时不拿旧缓存的时间来充数', () => {
    expect(subscriptionState({ entry: saved, saved: true, live: [live({ updatedAt: null })], cache: [cache()] }).updated).toBe('')
  })

  it('面板下载的条目优先用 managed.updatedAt；没有 updatedAt 才退到 live', () => {
    const local = entry('main_sub', LOCAL_MAIN)
    expect(subscriptionState({
      entry: local,
      saved: true,
      live: [live()],
      managed: [managed({ updatedAt: '2026-08-02T03:00:00Z' })],
    }).updated).toBe('2026-08-02T03:00:00.000Z')
    expect(subscriptionState({ entry: local, saved: true, live: [live()], managed: [managed()] }).updated)
      .toBe(new Date(LIVE_AT * 1000).toISOString())
    expect(subscriptionState({
      entry: local, saved: true, live: null, cache: [cache()], managed: [managed({ updatedAt: '2026-08-02T03:00:00Z' })],
    }).updated).toBe('2026-08-02T03:00:00.000Z')
  })
})

describe('managedDefinitions', () => {
  const items: ManagedSubscription[] = [
    { tag: 'beta', url: 'https://feed.example.net/beta', userAgent: 'UA-B', localUrl: 'file://managed.d/beta' },
    { tag: 'alpha', url: 'https://feed.example.net/alpha', userAgent: 'UA-A', localUrl: 'file://managed.d/alpha' },
  ]

  it('按 subscription 节里的 tag 与 localUrl 过滤，并只返回后端定义字段', () => {
    const content = "subscription {\n  alpha: 'file://managed.d/alpha'\n  beta: 'file://managed.d/beta'\n}\n"
    expect(managedDefinitions(content, items)).toEqual([
      { tag: 'beta', url: 'https://feed.example.net/beta', userAgent: 'UA-B' },
      { tag: 'alpha', url: 'https://feed.example.net/alpha', userAgent: 'UA-A' },
    ])
    const withoutAlpha = "subscription {\n  beta: 'file://managed.d/beta'\n}\n"
    expect(managedDefinitions(withoutAlpha, items)).toEqual([
      { tag: 'beta', url: 'https://feed.example.net/beta', userAgent: 'UA-B' },
    ])
    expect(managedDefinitions('global {}\n', items)).toEqual([])
  })
})
