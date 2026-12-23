import { describe, expect, it } from 'vitest'
import { findProblem } from './configProblem'
import { defaultConfiguration } from './dns'

const UP = "  upstream {\n    ali: 'udp://198.51.100.1:53'\n  }"
const dns = (body: string) => `dns {\n${body}\n}\n`
const rule = (raw: string) => dns(`${UP}\n  routing {\n    request {\n      ${raw}\n      fallback: ali\n    }\n  }`)

describe('校验会放过、启动或重载才失败的写法', () => {
  it.each([
    ['分组重名', 'group {\n  a {\n  }\n  a {\n  }\n}\n', 4, '「a」这个分组写了两次'],
    ['分流规则的坏正则', "routing {\n  domain(geosite:cn) -> direct\n  dport(1) && domain(a, regex:'[') -> direct\n}\n", 3, '「regex:[」正则写法不对'],
    ['上游没有名称', dns("  upstream {\n    'udp://198.51.100.1'\n  }"), 3, 'DNS 上游「udp://198.51.100.1」前面要写名称'],
    ['上游的协议', dns("  upstream {\n    a: 'http://dns.example'\n  }"), 3, 'DNS 上游「a」没有 http:// 这种协议'],
    ['IP 版本偏好', dns('  ipversion_prefer: 5'), 2, 'IP 版本偏好只能是 0、4、6'],
    ['监听地址', dns("  bind: 'udp://127.0.0.1'"), 2, '监听地址格式应为 udp://127.0.0.1:5353'],
    ['节点查询的去向', rule('node(name_keyword: hk) -> asis'), 7, '「节点域名解析」的去向只能是上游'],
    ['节点查询和别的条件', rule('node(a) && qtype(a) -> ali'), 7, '不能和别的条件写在一条规则里'],
  ])('%s', (_, text, line, reason) => {
    expect(findProblem(text)).toMatchObject({ line })
    expect(findProblem(text)!.reason).toContain(reason)
  })

  it('有好几处时先说最前面的', () => {
    expect(findProblem(`${dns('  ipversion_prefer: 5')}group {\n  direct {\n  }\n}\n`)!.line).toBe(2)
    expect(findProblem(`group {\n  direct {\n  }\n}\n${dns('  ipversion_prefer: 5')}`)!.line).toBe(2)
  })
})

it.each([
  ['空的', ''],
  ['默认配置', defaultConfiguration()],
  ['dae 自己会拦的，和读不懂的', `${rule('qname(a.example) -> gone')}routing {\n  what(is) -> this\n  domain(a b\n}\n`],
  ['关键字里的括号不是正则', "routing {\n  domain(keyword:'ab(') -> direct\n}\n"],
  ['dae 自己会检查的设置', dns('  max_cache_size: -1')],
  ['能用的正则', "routing {\n  domain(regex:'(?i)^a', regex:'(?P<n>a){1,3}') -> direct\n}\n"],
  ['节点查询去上游', rule('node(name_keyword: hk) -> ali')],
  ['上游写在一行里读不出名字', dns("  upstream { a: 'udp://198.51.100.1' b: 'udp://198.51.100.2' }\n  routing {\n    request {\n      node(x) -> b\n      fallback: a\n    }\n  }")],
  ['重复或跨行的设置', dns('  ipversion_prefer: 5\n  ipversion_prefer: 4\n  bind:\n    127.0.0.1')],
  ['注释里的', dns("  # bind: x\n  upstream {\n    # a: 'http://x'\n  }")],
])('不误伤：%s', (_, text) => expect(findProblem(text)).toBeNull())
