import { describe, expect, it } from 'vitest'
import { BAD_NAME, parseGroups, readSection } from './daeconf'
import { readGroup } from './group'
import {
  allocateNodeTags,
  checkNode,
  importNodes,
  isNodeLink,
  nameNodes,
  parseNodeLink,
  readNodeLinks,
  saveNode,
} from './nodelink'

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


describe('readNodeLinks', () => {
  it('空行跳过，行号仍按空行算；有效链接去掉首尾空白', () => {
    const result = readNodeLinks('  socks5://198.51.100.1:1080  \n\nnot a link\n', [])
    expect(result.links).toEqual(['socks5://198.51.100.1:1080'])
    expect(result.problems).toEqual(['第 3 行不是节点的分享链接，不会导入。'])
  })

  it('三种问题按出现顺序合并行号，可同时存在', () => {
    const existing = ['  socks5://198.51.100.2:1080  ']
    const text = [
      'socks5://198.51.100.1:1080',
      'socks5://198.51.100.2:1080',
      'not a link',
      '',
      'https://feed.example.net/api/v1/subscribe?token=secret',
      'socks5://198.51.100.1:1080',
      'https://feed.example.net',
      'not a link either',
      "socks5://198.51.100.3:1080#a'b\"c",
      'socks5://198.51.100.4:1080#trail\\',
      'socks5://198.51.100.5:1080#fine',
    ].join('\n')
    const result = readNodeLinks(text, existing)
    expect(result.links).toEqual(['socks5://198.51.100.1:1080', 'socks5://198.51.100.5:1080#fine'])
    expect(result.problems).toEqual([
      '第 3、8、9、10 行不是节点的分享链接，不会导入。',
      '第 5、7 行像是网址。订阅地址请到「订阅」里添加。',
      '第 2、6 行已经有了，不会再导入。',
    ])
  })

  it('http(s) 订阅地址按「没写端口或主机后有路径」识别；带端口的 http 节点链接仍可导入', () => {
    const result = readNodeLinks([
      'https://feed.example.net',
      'https://feed.example.net:8443/path',
      'http://feed.example.net:8080',
      'https://feed.example.net:8443',
      'http://198.51.100.9:8080#node',
      'https://feed.example.net?token=x',
    ].join('\n'), [])
    expect(result.links).toEqual([
      'http://feed.example.net:8080',
      'https://feed.example.net:8443',
      'http://198.51.100.9:8080#node',
    ])
    expect(result.problems).toEqual(['第 1、2、6 行像是网址。订阅地址请到「订阅」里添加。'])
  })

  it('已有链接先 trim 再比较；粘贴内容里重复的只导入第一次', () => {
    const link = 'socks5://198.51.100.1:1080'
    expect(readNodeLinks(`${link}\n${link}`, [`  ${link}  `])).toEqual({
      links: [], problems: ['第 1、2 行已经有了，不会再导入。'],
    })
    expect(readNodeLinks(`${link}\n${link}`, [])).toEqual({
      links: [link], problems: ['第 2 行已经有了，不会再导入。'],
    })
  })

  it('空文本什么也没有', () => {
    expect(readNodeLinks('', [])).toEqual({ links: [], problems: [] })
  })
})

describe('checkNode', () => {
  const link = 'socks5://198.51.100.1:1080'

  it('新节点：合法的名称和链接通过；没有名称也可以空着', () => {
    expect(checkNode({ name: 'hk01', link }, [])).toEqual({ name: '', link: '' })
    expect(checkNode({ name: '', link }, [])).toEqual({ name: '', link: '' })
  })

  it('名称无效用 BAD_NAME；重名提示是「已经有…这个节点」；节点可以叫 direct', () => {
    expect(checkNode({ name: 'bad name', link }, []).name).toContain('节点名')
    expect(checkNode({ name: 'bad name', link }, []).name).toContain(BAD_NAME)
    expect(checkNode({ name: 'hk01', link }, ['hk01']).name).toBe('已经有「hk01」这个节点')
    expect(checkNode({ name: 'direct', link }, ['other']).name).toBe('')
  })

  it('链接 # 后的名字也算名称：与别的节点重名要拦住，中文名字不按 tag 规则拦', () => {
    const linkName = 'socks5://198.51.100.1:1080#香港01'
    expect(checkNode({ name: '', link: linkName }, ['香港01']).name).toBe('已经有「香港01」这个节点')
    expect(checkNode({ name: '', link: linkName }, ['other']).name).toBe('')
  })

  it('原来有名称的节点不能清空；链接里的名字也算有名称', () => {
    const oldNamed = { name: 'hk01', link, tag: 'hk01' }
    expect(checkNode({ name: '', link }, [], oldNamed).name).toBe('原来有名称的节点不能清空名称')
    const fromLink = 'socks5://198.51.100.1:1080#香港01'
    const oldFromLink = { name: '香港01', link: fromLink, tag: null, fromLink: '香港01' }
    expect(checkNode({ name: '', link: fromLink }, [], oldFromLink)).toEqual({ name: '', link: '' })
    expect(checkNode({ name: '', link }, [], oldFromLink).name).toBe('原来有名称的节点不能清空名称')
  })

  it('链接没改就不检查（只改名称时旧链接不合法也能保存）', () => {
    const old = { name: 'hk01', link: 'not a node', tag: 'hk01' }
    expect(checkNode({ name: 'hk02', link: 'not a node' }, [], old)).toEqual({ name: '', link: '' })
    expect(checkNode({ name: 'hk02', link }, [], old).link).toBe('')
    expect(checkNode({ name: 'hk02', link: 'not a node' }, []).link).not.toBe('')
  })

  it('新链接必须 isNodeLink；同时有单双引号、反斜杠结尾或换行都写不进配置', () => {
    expect(checkNode({ name: 'hk01', link: 'not a link' }, []).link).not.toBe('')
    expect(checkNode({ name: 'hk01', link }, []).link).toBe('')
    expect(checkNode({ name: 'hk01', link: "socks5://198.51.100.1:1080#a'b\"c" }, []).link).not.toBe('')
    expect(checkNode({ name: 'hk01', link: 'socks5://198.51.100.1:1080#trail\\' }, []).link).not.toBe('')
    expect(checkNode({ name: 'hk01', link: 'socks5://198.51.100.1:1080\nextra' }, []).link).not.toBe('')
  })
})

describe('saveNode', () => {
  const CONFIG = [
    'node {',
    "  hk01: 'socks5://198.51.100.1:1080' # 主节点",
    "  'socks5://198.51.100.2:1080#香港01'",
    '}',
    '',
    'group {',
    '  proxy {',
    '    policy: random',
    '    filter: name(hk01)',
    '  }',
    '}',
    '',
    'dns {',
    '  routing {',
    '    request {',
    '      example.net: node(name: hk01)',
    '    }',
    '  }',
    '}',
    '',
  ].join('\n')

  it('改名时替换该行、保留行尾注释，并把分组和 DNS 里的引用一起改', () => {
    const old = readSection(CONFIG, 'node').entries[0]
    const saved = saveNode(CONFIG, 'hk02', old.value, old)
    expect(saved).toContain("  hk02: 'socks5://198.51.100.1:1080' # 主节点\n")
    expect(saved).toContain('filter: name(hk02)')
    expect(saved).toContain('node(name: hk02)')
    expect(saved).not.toContain('hk01')
  })

  it('CRLF 的配置替换后全部仍是 CRLF', () => {
    const crlf = CONFIG.replaceAll('\n', '\r\n')
    const old = readSection(crlf, 'node').entries[0]
    const saved = saveNode(crlf, 'hk02', old.value, old)
    expect(saved).toContain("  hk02: 'socks5://198.51.100.1:1080' # 主节点\r\n")
    expect(saved.replaceAll('\r\n', '')).not.toContain('\n')
  })

  it('无 old 时追加到 node 段；没有名称时写裸引号链接', () => {
    const text = 'node {\n  # 注释\n}\n'
    const named = saveNode(text, 'new_node', 'socks5://198.51.100.3:1080')
    expect(named).toContain("# 注释\n  new_node: 'socks5://198.51.100.3:1080'\n")
    const anonymous = saveNode(text, '', 'socks5://198.51.100.4:1080')
    expect(readSection(anonymous, 'node').entries[0].tag).toBeNull()
    expect(readSection(anonymous, 'node').entries[0].value).toBe('socks5://198.51.100.4:1080')
  })

  it('旧条目的名字来自链接 # 时，改名也覆盖原文引用', () => {
    const text = "node {\n  'socks5://198.51.100.2:1080#香港01'\n}\ngroup {\n  proxy {\n    policy: random\n    filter: name(香港01)\n  }\n}\n"
    const old = readSection(text, 'node').entries[0]
    const saved = saveNode(text, 'hk_01', old.value, old)
    expect(saved).toContain("  hk_01: 'socks5://198.51.100.2:1080#香港01'")
    expect(saved).toContain('name(hk_01)')
    expect(saved).not.toContain('name(香港01)')
  })
})

describe('importNodes', () => {
  const CONFIG = [
    'node {',
    "  existing: 'socks5://198.51.100.1:1080'",
    '}',
    '',
    'group {',
    '  proxy {',
    '    policy: min_moving_avg',
    '    filter: subtag(main_sub)',
    '  }',
    '  auto {',
    '    policy: random',
    '  }',
    '  fixed {',
    '    policy: fixed(0)',
    '  }',
    '}',
    '',
  ].join('\n')

  it('去重后按稳定标签写入 node 段，并把这些标签加进指定分组', () => {
    const first = 'hysteria2://auth@hk.example.com:443#香港节点'
    const second = 'trojan://p@198.51.100.4:443#jp01'
    const tags = allocateNodeTags([first, second], ['existing'])
    const saved = importNodes(CONFIG, [first, second, first, 'socks5://198.51.100.1:1080'], ['proxy'])
    expect(saved.match(new RegExp(first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))).toHaveLength(1)
    expect(saved).toContain(`  ${tags[0]}: '${first}'`)
    expect(saved).toContain(`  ${tags[1]}: '${second}'`)
    expect(readSection(saved, 'node').entries.map((item) => item.tag)).toEqual(['existing', tags[0], tags[1]])

    const group = readGroup(parseGroups(saved).find((item) => item.name === 'proxy')!)!
    const values = group.filters.flatMap((filter) => filter.conditions.flatMap((condition) => condition.values))
    expect(values).toContain(tags[0])
    expect(values).toContain(tags[1])
    expect(saved).toContain('subtag(main_sub)')
  })

  it('不改没有选中的分组；CRLF 与注释原样保留', () => {
    const crlf = CONFIG.replaceAll('\n', '\r\n')
    const link = 'socks5://198.51.100.7:1080#node7'
    const saved = importNodes(crlf, [link], [])
    expect(saved).toContain("  node7: 'socks5://198.51.100.7:1080#node7'\r\n")
    expect(saved).toContain('  policy: random\r\n')
    expect(saved).toContain('  policy: fixed(0)\r\n')
    expect(saved.replaceAll('\r\n', '')).not.toContain('\n')
  })
})

describe('nameNodes', () => {
  const CONFIG = [
    'node {',
    "  named: 'socks5://198.51.100.1:1080'",
    "  'socks5://198.51.100.2:1080#香港01'",
    "  'socks5://198.51.100.3:1080'",
    "  'socks5://198.51.100.4:1080' # 无名",
    '}',
    '',
  ].join('\n')

  it('只给既没有 tag、链接 # 后也没有名字的节点补名称', () => {
    const saved = nameNodes(CONFIG)
    expect(saved).toContain("  socks5_198.51.100.3: 'socks5://198.51.100.3:1080'\n")
    expect(saved).toContain("  socks5_198.51.100.4: 'socks5://198.51.100.4:1080' # 无名\n")
    expect(saved).toContain("  'socks5://198.51.100.2:1080#香港01'\n")
    expect(saved.indexOf('香港01:')).toBe(-1)
    expect(readSection(saved, 'node').entries).toHaveLength(4)
  })

  it('CRLF 保留，且再跑一次没有变化', () => {
    const crlf = CONFIG.replaceAll('\n', '\r\n')
    const once = nameNodes(crlf)
    expect(once.replaceAll('\r\n', '')).not.toContain('\n')
    expect(nameNodes(once)).toBe(once)
  })
})
