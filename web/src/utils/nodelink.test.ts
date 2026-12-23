import { describe, expect, it } from 'vitest'
import { readSection } from './daeconf'
import { allocateNodeTags, checkNode, importNodes, isNodeLink, nameNodes, nodeName, parseNodeLink, readNodeLinks } from './nodelink'

function base64(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

describe('parseNodeLink', () => {
  it('解析 vmess base64 JSON', () => {
    const payload = base64(JSON.stringify({ add: '1.2.3.4', port: '443', ps: '香港 01' }))
    expect(parseNodeLink(`vmess://${payload}`)).toEqual({
      protocol: 'vmess', name: '香港 01', host: '1.2.3.4', port: 443,
    })
  })

  it('解析 URL 形式的 vless/trojan/tuic/hysteria2', () => {
    expect(parseNodeLink('vless://uuid@example.com:8443?security=reality#节点%20A')).toEqual({
      protocol: 'vless', name: '节点 A', host: 'example.com', port: 8443,
    })
    expect(parseNodeLink('trojan://pass@host.io#T')).toEqual({
      protocol: 'trojan', name: 'T', host: 'host.io', port: null,
    })
    expect(parseNodeLink('hy2://auth@[2001:db8::1]:9443/?insecure=1#v6')).toEqual({
      protocol: 'hysteria2', name: 'v6', host: '2001:db8::1', port: 9443,
    })
    expect(parseNodeLink('tuic://uuid:pass@t.example:443#tuic')?.host).toBe('t.example')
  })

  it('解析两种 ss 形式', () => {
    expect(parseNodeLink('ss://YWVzOm1pbWk@5.6.7.8:8388#HK')).toEqual({
      protocol: 'ss', name: 'HK', host: '5.6.7.8', port: 8388,
    })
    const whole = btoa('aes-256-gcm:pass@9.9.9.9:443')
    expect(parseNodeLink(`ss://${whole}#SG`)).toEqual({
      protocol: 'ss', name: 'SG', host: '9.9.9.9', port: 443,
    })
  })

  it('解析 ssr 链接', () => {
    const inner = '8.8.4.4:8443:origin:aes-128-cfb:plain:' + base64('pwd') + '/?remarks=' + base64('日本')
    const info = parseNodeLink('ssr://' + base64(inner).replace(/\+/g, '-').replace(/\//g, '_'))
    expect(info).toEqual({ protocol: 'ssr', name: '日本', host: '8.8.4.4', port: 8443 })
  })

  it('非法输入不抛异常', () => {
    expect(parseNodeLink('not a link')).toBeNull()
    expect(parseNodeLink('vmess://%%%')).not.toBeNull()
    expect(parseNodeLink('unknown://a@b:1#x')?.protocol).toBe('unknown')
  })

  it('非整数或越界端口解析为 null,不会发到探测接口', () => {
    for (const port of ['443.5', '0', '70000', 'abc', '']) {
      const link = `vmess://${base64(JSON.stringify({ add: '1.2.3.4', port, ps: 'x' }))}`
      expect(parseNodeLink(link)?.port).toBeNull()
    }
    expect(parseNodeLink(`vmess://${base64(JSON.stringify({ add: '1.2.3.4', port: 443 }))}`)?.port).toBe(443)
  })
})

describe('allocateNodeTags', () => {
  it('从链接备注生成唯一且可由 dae 作为配置键的稳定标签', () => {
    expect(allocateNodeTags([
      'trojan://pass@example.com:443#dmit%20lax%20pro-dmitlaxpro',
      'vless://id@example.net:443#dmit%20lax%20pro-dmitlaxpro',
    ], ['dmit_lax_pro-dmitlaxpro'])).toEqual([
      'dmit_lax_pro-dmitlaxpro_2',
      'dmit_lax_pro-dmitlaxpro_3',
    ])
  })

  it('非 ASCII 备注回退到协议和主机，数字开头时补安全前缀', () => {
    expect(allocateNodeTags([
      'hysteria2://auth@hk.example.com:443#香港',
      'trojan://pass@example.com:443#123',
      'unknown://',
    ])).toEqual(['hysteria2_hk.example.com', 'node_123', 'unknown'])
  })
})

describe('dae 会不会把链接当成节点（在 kdae 上逐条试过）', () => {
  const id = '00000000-0000-4000-8000-000000000001'
  it.each([
    'socks5://198.51.100.1:1080', 'socks://198.51.100.1:1080', 'HTTP://198.51.100.1:80', 'http://198.51.100.1', 'https://not-a-node',
    'hy2://p@198.51.100.1:443', 'hysteria2://p@198.51.100.1', 'anytls://p@198.51.100.1', `vless://${id}@198.51.100.1`, `vless://${id}@[2001:db8::1]:443`,
    `tuic://${id}:p@198.51.100.1:443`, `juicity://${id}:p@198.51.100.1:443`, 'trojan://p@198.51.100.1:443', 'trojan-go://p@198.51.100.1:443',
    'naive+https://u:p@198.51.100.1:443', 'shadowtls://p@198.51.100.1:443', 'ss://YWVzLTEyOC1nY206cA==@198.51.100.1:8388',
    'socks5://198.51.100.1:1080 -> socks5://198.51.100.2:1080', ' socks5://198.51.100.1:1080',
  ])('认：%s', (link) => expect(isNodeLink(link)).toBe(true))
  it.each([
    '', '198.51.100.1:1080', 'foo://198.51.100.1:1080', 'socks5://', 'socks5://198.51.100.1', 'trojan://p@198.51.100.1', 'ss://garbage', 'vmess://!!!',
    'ss://YWVzLTEyOC1nY206cA==@198.51.100.1', 'naive://u:p@198.51.100.1:443', 'socks4://198.51.100.1:1080', 'hysteria://198.51.100.1:443', 'direct://',
    'ssh://a:b@198.51.100.1:22', 'wireguard://x@198.51.100.1:51820', 'snell://p@198.51.100.1:443', 'socks5://198.51.100.1:1080 -> foo://x',
  ])('不认：%s', (link) => expect(isNodeLink(link)).toBe(false))
})

describe('粘贴进来的', () => {
  const read = (lines: string[], existing: string[] = []) => readNodeLinks(lines.join('\n'), existing)
  const [a, b] = ['socks5://198.51.100.1:1080', 'socks5://198.51.100.2:1080#香港 01']

  it('空行也占行号，前后的空格去掉', () => {
    expect(read([` ${a} `, '', 'hello', b])).toEqual({ links: [a, b], repeated: 0, problems: ['第 3 行不是节点的分享链接'] })
  })
  it('配置里有的、这次粘贴了两遍的，只数个数', () => {
    expect(read([a, b, b, ''], [a])).toEqual({ links: [b], repeated: 2, problems: [] })
  })
  it('订阅地址不当成节点；写了端口、没有路径的才是 http 代理', () => {
    const web = ['https://feed.example.net', 'https://feed.example.net:8443/sub?token=x', 'http://feed.example.net/sub']
    const proxy = ['http://198.51.100.1:8080', 'https://user:pass@198.51.100.1:8443/', 'https://198.51.100.1:8443#香港']
    expect(read([...web, ...proxy])).toEqual({ links: proxy, repeated: 0, problems: ['第 1、2、3 行像是网址，订阅地址请到「订阅」里添加'] })
  })
  it('写不进配置的也不导入；行数多了只写有几行', () => {
    expect(read([`${a}#'"`, `${a}#x\\`]).problems).toEqual(['第 1、2 行不是节点的分享链接'])
    expect(read(['1', '2', '3', '4', '5', '6']).problems).toEqual(['有 6 行不是节点的分享链接'])
  })
})

describe('手动节点', () => {
  const old = { name: 'hk', link: 'socks5://198.51.100.1:1080' }

  it('名称：没改的不管，改了就按规则来', () => {
    expect(checkNode('hk', 'socks5://198.51.100.2:1080', [], old)).toEqual({ name: '', link: '' })
    expect(checkNode('', old.link, [], { ...old, name: '' }).name).toBe('')
    expect(checkNode('', old.link, [], old).name).not.toBe('')
    expect(checkNode('jp', old.link, ['jp'], old).name).toBe('已经有「jp」这个节点')
    expect(checkNode('direct', old.link, [], old).name).toBe('')
  })
  it('链接：没改就不检查', () => {
    expect(checkNode('hk2', 'foo://x', [], { ...old, link: 'foo://x' }).link).toBe('')
    expect(checkNode('hk', 'https://feed.example.net/sub', [], old).link).toBe('像是网址，订阅地址请到「订阅」里添加')
    for (const link of ['foo://x', '', "socks5://198.51.100.1:1080#'\""]) expect(checkNode('hk', link, [], old).link).toBe('不是节点的分享链接')
  })
  it('名称以配置里的为准，没写就用链接里的', () => {
    expect(nodeName({ tag: 'hk', value: `${old.link}#x` })).toBe('hk')
    expect(nodeName({ tag: null, value: `${old.link}#香港 01` })).toBe('香港 01')
    expect(nodeName({ tag: null, value: old.link })).toBe('')
  })
  it('导入：名称不重复，加进选中的分组', () => {
    const text = "node {\n  a: 'socks5://198.51.100.1:1080'\n}\ngroup {\n  proxy {\n    filter: name(a)\n    policy: min\n  }\n  media {\n    filter: subtag(s)\n    policy: min\n  }\n  all {\n    policy: min\n  }\n}\n"
    expect(importNodes(text, ['socks5://198.51.100.2:1080#a', 'socks5://198.51.100.3:1080#b'], ['proxy', 'media'])).toBe(text
      .replace("1080'\n", "1080'\n  a_2: 'socks5://198.51.100.2:1080#a'\n  b: 'socks5://198.51.100.3:1080#b'\n")
      .replace('name(a)', 'name(a, a_2, b)')
      .replace('filter: subtag(s)\n    policy: min', 'filter: subtag(s)\n    policy: min\n    filter: name(a_2, b)'))
  })
  it('导入：中文名称留着，分组里也写它；重名的才另外起名', () => {
    const text = "node {\n  a: 'socks5://198.51.100.1:1080'\n}\ngroup {\n  g {\n    filter: name(a)\n    policy: min\n  }\n}\n"
    const links = ['socks5://198.51.100.2:1080#香港 01', 'socks5://198.51.100.3:1080#%E9%A6%99%E6%B8%AF%2001', 'socks5://198.51.100.4:1080']
    const { entries } = readSection(importNodes(text, links, ['g']), 'node')
    expect(entries.map(({ tag }) => tag === null)).toEqual([false, true, false, false])
    expect(new Set(entries.map(nodeName)).size).toBe(4)
    expect(importNodes(text, links.slice(0, 1), ['g'])).toContain("filter: name(a, '香港 01')")
    // 名称里单双引号都有，写不进分组
    expect(importNodes(text, ['socks5://198.51.100.5:1080#%27%22'], ['g'])).toContain("filter: name(a, socks5_198.51.100.5)")
  })
  it('链式节点的名称和 dae 一样，是每段接起来的', () => {
    const name = (value: string) => nodeName({ tag: null, value })
    expect(name('socks5://198.51.100.1:1080#前面 -> socks5://198.51.100.2:1080#出口')).toBe('前面->出口')
    expect(name('socks5://198.51.100.1:1080 -> socks5://198.51.100.2:1080#出口')).toBe('->出口')
    expect(name('socks5://198.51.100.1:1080#前面 -> socks5://198.51.100.2:1080')).toBe('前面')
    expect(allocateNodeTags(['socks5://198.51.100.1:1080 -> socks5://198.51.100.2:1080'])).toEqual(['socks5_198.51.100.2'])
  })
  it('只给两处都没有名称的补上', () => {
    const text = "node {\n  a: 'socks5://198.51.100.1:1080'\n  'socks5://198.51.100.2:1080#香港 01'\n  'socks5://198.51.100.3:1080' # 家里\n  'socks5://198.51.100.3:1081'\n}\n"
    const named = nameNodes(text)
    expect(readSection(named, 'node').entries.filter(({ tag }) => tag)).toHaveLength(3)
    expect(named).toContain("  'socks5://198.51.100.2:1080#香港 01'\n")
    expect(named).toMatch(/\n {2}\S+: 'socks5:\/\/198\.51\.100\.3:1080' # 家里\n/)
    expect(nameNodes(named)).toBe(named)
  })
})
