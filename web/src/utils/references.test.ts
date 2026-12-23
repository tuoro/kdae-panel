import { describe, expect, it } from 'vitest'
import { readSection } from './daeconf'
import { findReferences, renameReferences, saveEntry, type Named } from './references'

const TEXT = `subscription {
  s1: 'https://sub.example.com/s1'
}
node {
  hk: 'socks5://198.51.100.1:1080#hk'
}
group {
  hk {
    policy: min # name(hk)
    filter: subtag( s1, 's1', regex: s1 ) && !name("hk", keyword: hk) &&
      name(hk) [add_latency: 5ms]
    filter: name(keyword) && foo(hk)
  }
}
dns {
  upstream {
    hk: 'udp://198.51.100.1:53'
  }
  routing {
    request {
      sub(tag: s1, tag_regex: s1) -> hk
      subnode(subtag: s1, name: hk) -> hk
      node(name: hk, name_keyword: hk) && !node(name:'hk') -> hk
      qname(suffix: hk) -> hk
      qname(must) -> must_hk
      fallback: hk
    }
    response {
      !upstream(hk) && qname(keyword: hk) -> hk
      fallback: accept
    }
  }
}
routing {
  domain(geosite: hk, hk)->hk # -> hk
  dscp(4) -> must_hk
  l4proto(udp) -> 'hk'
  dport(1) -> hk(must, mark: 0x1)
  dport(2) -> must_rules
  fallback:hk
}
`
const uses = (kind: Named, name: string, text = TEXT) => findReferences(text, kind, name).map(({ start }) => text.slice(0, start).split('\n').length)

describe('哪里用到了', () => {
  it('分组：去向、fallback、must_', () => expect(uses('group', 'hk')).toEqual([35, 36, 37, 38, 40]))
  it('订阅：不带前缀的 subtag、sub(tag:)、subnode(subtag:)', () => expect(uses('subscription', 's1')).toEqual([10, 10, 21, 22]))
  it('节点：不带前缀的 name、node(name:)、subnode(name:)', () => expect(uses('node', 'hk')).toEqual([10, 11, 22, 23, 23]))
  it('上游：去向、fallback、upstream()', () => expect(uses('upstream', 'hk')).toEqual([21, 22, 23, 24, 26, 29, 29]))
  it('名字和前缀、内置去向一样时不会认错', () => {
    expect(uses('node', 'keyword')).toEqual([12])
    expect(uses('group', 'rules')).toEqual([])
    expect(uses('group', 'must')).toEqual([])
  })
  it('按在原文里的先后', () => expect(uses('node', 'hk', 'dns {\n  routing {\n    request {\n      node(name: hk) -> a\n    }\n  }\n}\ngroup {\n  t {\n    filter: name(hk)\n  }\n}\n')).toEqual([4, 10]))
  it('没有这些块', () => expect(uses('node', 'hk', 'global {\n}\n')).toEqual([]))
})

it('改名只改用到的地方，别的一个字不动', () => {
  const lines = TEXT.split('\n')
  const changed = (kind: Named, name: string) => renameReferences(TEXT, kind, name, 'new').split('\n').flatMap((line, at) => line === lines[at] ? [] : line.trim())
  expect(changed('group', 'hk')).toEqual(['domain(geosite: hk, hk)->new # -> hk', 'dscp(4) -> must_new', 'l4proto(udp) -> new', 'dport(1) -> new(must, mark: 0x1)', 'fallback:new'])
  expect(changed('subscription', 's1')[0]).toBe('filter: subtag( new, new, regex: s1 ) && !name("hk", keyword: hk) &&')
  expect(changed('node', 'hk')[0]).toBe('filter: subtag( s1, \'s1\', regex: s1 ) && !name(new, keyword: hk) &&')
  expect(changed('upstream', 'hk').at(-1)).toBe('!upstream(new) && qname(keyword: hk) -> new')
})

describe('加一行、改一行', () => {
  const text = "node {\n  hk: 'socks5://198.51.100.1:1080' # 家里\n  'socks5://198.51.100.2:1080#香港 02'\n}\ngroup {\n  g {\n    filter: name(hk, '香港 02')\n    policy: min\n  }\n}\ndns {\n  routing {\n    request {\n      node(name: hk) -> a\n    }\n  }\n}\n"
  const [hk, unnamed] = readSection(text, 'node').entries

  it('改名连用到的地方一起改，注释和换行留着', () => {
    const renamed = text.replace("hk: '", "hk_1: '").replace('name(hk,', 'name(hk_1,').replace('name: hk', 'name: hk_1')
    expect(saveEntry(text, 'node', 'hk_1', hk.value, hk)).toBe(renamed)
    const crlf = text.replaceAll('\n', '\r\n')
    expect(saveEntry(crlf, 'node', 'hk_1', hk.value, readSection(crlf, 'node').entries[0])).toBe(renamed.replaceAll('\n', '\r\n'))
  })
  it('原来用的是链接里的名称，补上以后也一起改', () => {
    expect(saveEntry(text, 'node', 'hk_2', unnamed.value, unnamed, '香港 02')).toBe(text.replace("  'socks5", "  hk_2: 'socks5").replace("'香港 02')", 'hk_2)'))
  })
  it('名称可以空着；没有这一节就补上', () => {
    expect(saveEntry('', 'subscription', '', 'file://my.sub')).toBe("subscription {\n  'file://my.sub'\n}\n")
  })
})
