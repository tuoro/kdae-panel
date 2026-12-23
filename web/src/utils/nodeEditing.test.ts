import { describe, expect, it } from 'vitest'
import { parseGroups } from './daeconf'
import { checkRegex } from './conditions'
import { findProblem } from './configProblem'
import { explain } from './configValidation'
import { addToGroup, describeGroup, groupMembers, GROUP_KINDS, policyOptions, readGroup, saveGroup, type GroupForm } from './group'
import { findReferences, renameReferences } from './references'
import { readArguments } from './rules'

const CONFIG = `global {
  log_level: info
}

node {
  hk01: 'ss://198.51.100.1:443#hk01'
  jp01: 'ss://198.51.100.2:443#jp01'
  hk02: 'ss://198.51.100.3:443#hk02' # 备用
}

subscription {
  main_sub: 'https://sub.example.com/path?token=secret'
}

group {
  proxy { # 代理
    policy: min_moving_avg # 自动
    filter: subtag(main_sub) && name(keyword: '新加坡') # 条件
    filter: name(hk01, '日本 01') [add_latency: 5ms]
    tcp_check_url: 'http://198.51.100.9:80'
    check_interval: 1m
  }
  direct_ish {
    policy: fixed(0)
    filter: name('')
  }
}

routing {
  domain(geosite:cn) -> direct
  domain(example.com) -> proxy
  pname(foo) -> must_proxy
  fallback: proxy # 回退
}
`

const groups = () => parseGroups(CONFIG)
const form = (): GroupForm => ({ name: 'proxy', policy: 'min_moving_avg', filters: [
  { conditions: [{ name: 'subtag', not: false, values: ['main_sub'] }, { name: 'name_keyword', not: false, values: ['新加坡'] }], latency: '' },
  { conditions: [{ name: 'name', not: false, values: ['hk01', '日本 01'] }], latency: '5' },
] })

describe('读取函数参数', () => {
  it('拆函数、前缀、值、位置，支持引号、空串、逗号和否定', () => {
    const raw = `name(keyword: '新加坡 01', "a,b") && !subtag('x')`
    const args = readArguments(raw)
    expect(args?.map(({ fn, key, value }) => ({ fn, key, value }))).toEqual([
      { fn: 'name', key: 'keyword', value: '新加坡 01' },
      { fn: 'name', key: '', value: 'a,b' },
      { fn: 'subtag', key: '', value: 'x' },
    ])
    expect(raw.slice(args![0].start, args![0].end)).toBe("'新加坡 01'")
    expect(readArguments("name('')")).toEqual([{ fn: 'name', key: '', value: '', start: 5, end: 7 }])
  })
  it('认不出返回 null；空括号返回空参数', () => {
    expect(readArguments('name()')).toEqual([])
    expect(readArguments('name(a) subtag(b)')).toBeNull()
    expect(readArguments("name('a)")).toBeNull()
    expect(readArguments('name(hk 01)')).toBeNull()
    expect(readArguments('')).toBeNull()
  })
  it('分流规则和 DNS 仍用原来的正则检查', () => {
    expect(checkRegex('(?<=a)b')).not.toBe('')
    expect(checkRegex('(?<=a)b', true)).toBe('')
    expect(checkRegex('^(?!.*过期).*$', true)).toBe('')
    expect(checkRegex('(?i)^abc$', true)).toBe('')
    expect(checkRegex('[')).not.toBe('')
  })
})

describe('分组表单', () => {
  it('读出策略和条件；其他设置不动', () => {
    const group = groups()[0]
    expect(readGroup(group)).toEqual(form())
    expect(GROUP_KINDS.map((kind) => [kind.name, kind.fn, kind.pick ?? false, kind.whole ?? false])).toEqual([
      ['subtag', 'subtag', true, false], ['name', 'name', true, false],
      ['name_keyword', 'name', false, true], ['name_regex', 'name', false, true],
    ])
  })

  it('没改任何内容时整段原文一个字节都不变（含 CRLF、注释、设置）', () => {
    const crlf = CONFIG.replace(/\n/g, '\r\n')
    const group = parseGroups(crlf)[0]
    expect(saveGroup(crlf, readGroup(group)!, group)).toBe(crlf)
  })

  it('改一行时保留 CRLF 和其他行的注释', () => {
    const crlf = CONFIG.replace(/\n/g, '\r\n')
    const group = parseGroups(crlf)[0]
    const next = readGroup(group)!
    next.policy = 'random'
    const saved = saveGroup(crlf, next, group)
    expect(saved).toContain('    policy: random # 自动\r\n')
    expect(saved).toContain("    filter: name(hk01, '日本 01') [add_latency: 5ms]\r\n")
    expect(saved.replace(/\r\n/g, '')).not.toContain('\n')
  })

  it('只改变化的一行，行尾注释、其他条件和设置原样', () => {
    const next = form()
    next.filters[0].conditions[1].values = ['日本']
    next.filters[1].latency = '-500'
    const saved = saveGroup(CONFIG, next, groups()[0])
    expect(saved).toBe(CONFIG
      .replace("name(keyword: '新加坡') # 条件", "name(keyword: '日本') # 条件")
      .replace('[add_latency: 5ms]', '[add_latency: -500ms]'))
    expect(readGroup(parseGroups(saved)[0])).toEqual(next)
  })

  it('中文、空格、逗号、引号、# 和空串都能往返；特殊值加引号', () => {
    const next = form()
    next.filters[0].conditions = [{ name: 'name', not: true, values: ["O'Reilly, 01", 'a"b', '中文 # 名称', '普通 值'] }]
    next.filters[1] = { conditions: [{ name: 'name_regex', not: false, values: ['^(?!.*过期).*$'] }], latency: '0' }
    const saved = saveGroup(CONFIG, next, groups()[0])
    expect(saved).toContain('!name("O\'Reilly, 01"')
    expect(readGroup(parseGroups(saved)[0])?.filters[1]).toEqual(next.filters[1])
  })

  it('新建分组写到 group 块里，读回来一致', () => {
    const next = form()
    next.name = 'fresh'
    next.filters = [{ conditions: [{ name: 'subtag', not: false, values: ['main_sub'] }], latency: '5' }]
    const saved = saveGroup('group {\n}\n', next)
    expect(parseGroups(saved).map((group) => group.name)).toEqual(['fresh'])
    expect(readGroup(parseGroups(saved)[0])).toEqual(next)
  })

  it('删掉、添加条件行，保留原有行和缩进', () => {
    const next = form()
    next.filters = [next.filters[1], { conditions: [{ name: 'subtag', not: false, values: ['other'] }], latency: '' }]
    const saved = saveGroup(CONFIG, next, groups()[0])
    expect(saved).toContain("    tcp_check_url: 'http://198.51.100.9:80'\n")
    expect(saved).toContain("    filter: subtag(other)\n")
    expect(saved).not.toContain('新加坡')
    expect(readGroup(parseGroups(saved)[0])?.filters).toEqual(next.filters)
  })

  it('改名连同原文里的去向、must_、x(must) 和 fallback 一起改；注释和引号里的不动', () => {
    const next = form()
    next.name = 'renamed'
    const saved = saveGroup(CONFIG, next, groups()[0])
    expect(saved).toContain('domain(example.com) -> renamed')
    expect(saved).toContain('pname(foo) -> must_renamed')
    expect(saved).toContain('fallback: renamed # 回退')
    expect(saved).toContain("'https://sub.example.com/path?token=secret'")
    // 注释/域名字符串里的 proxy 不当作去向
    const tricky = 'routing {\n  domain(proxy) -> proxy\n  pname(x) -> proxy(must)\n  fallback: proxy\n  domain(x) -> direct # proxy\n}'
    expect(findReferences(tricky, 'group', 'proxy').length).toBe(3)
    expect(renameReferences(tricky, 'group', 'proxy', 'new')).toBe('routing {\n  domain(proxy) -> new\n  pname(x) -> new(must)\n  fallback: new\n  domain(x) -> direct # proxy\n}')
  })

  it('表单表达不了的走原文', () => {
    const raw = (body: string) => parseGroups(`group {\n  t {\n${body}\n  }\n}`)[0]
    expect(readGroup(raw("    policy: min\n    filter: subtag(regex: 'x')"))).toBeNull()
    expect(readGroup(raw("    policy: min\n    filter: name('')"))).toBeNull()
    expect(readGroup(raw("    policy: min\n    filter: name(foo: x)"))).toBeNull()
    expect(readGroup(raw('    policy: fixed'))).not.toBeNull()
    expect(readGroup(raw("    policy: min\n    filter: name(x) [weight: 5]"))).toBeNull()
    expect(readGroup(raw("    policy: min\n    filter: name(x) [add_latency: 200]"))).toBeNull()
  })

  it('没有 policy 或跨行条件不能用表单', () => {
    const raw = (body: string) => parseGroups(`group {\n  t {\n${body}\n  }\n}`)[0]
    expect(readGroup(raw('    filter: name(x)'))).toBeNull()
    expect(readGroup(raw('    policy: min\n    filter: name(x) &&\n      subtag(s)'))).toBeNull()
  })

  it('不改就原样留着的策略也在选项里，并且有正确显示', () => {
    const labels = (value: string) => policyOptions(value).find((option) => option.value === value)?.label
    expect(labels('select')).toBe('手动选择')
    expect(labels('fixed(0)')).toBe('固定节点')
    expect(labels('select(3)')).toBe('手动选择，从第 4 个开始')
    expect(labels('fixed(2)')).toBe('固定用第 3 个节点')
    expect(labels('whatever')).toBe('whatever')
    expect(policyOptions('select(0)').some((option) => option.value === 'select(0)')).toBe(false)
  })

  it('按条件算成员：或、且、取反、只算一次', () => {
    const nodes = [
      { name: 'hk01', subscription: 'main_sub' }, { name: 'hk02', subscription: 'main_sub' },
      { name: 'jp01', subscription: 'other' }, { name: 'manual', subscription: '' },
    ]
    expect(groupMembers([], nodes)?.map((node) => node.name)).toEqual(['hk01', 'hk02', 'jp01', 'manual'])
    expect(groupMembers([{ conditions: [{ name: 'subtag', not: false, values: ['main_sub'] }, { name: 'name_keyword', not: false, values: ['01'] }], latency: '' }], nodes)).toEqual([{ name: 'hk01', subscription: 'main_sub' }])
    expect(groupMembers([{ conditions: [{ name: 'name', not: true, values: ['jp01'] }], latency: '' }, { conditions: [{ name: 'subtag', not: false, values: [''] }], latency: '' }], nodes)?.map((node) => node.name)).toEqual(['hk01', 'hk02', 'manual'])
    expect(groupMembers([{ conditions: [{ name: 'name', not: false, values: [''] }], latency: '' }], nodes)).toEqual([])
    expect(groupMembers([{ conditions: [{ name: 'subtag', not: false, values: [''] }], latency: '' }], nodes)?.map((node) => node.name)).toEqual(['manual'])
    expect(groupMembers([{ conditions: [{ name: 'name_regex', not: false, values: ['^(?!.*过期)hk.*$', '(?i)^HK'] }], latency: '' }], nodes)?.map((node) => node.name)).toEqual(['hk01', 'hk02'])
    expect(groupMembers([{ conditions: [{ name: 'name_regex', not: false, values: ['(?<=x)y'] }], latency: '' }], nodes)).toEqual([])
  })

  it('浏览器不认识的正则算不出来返回 null', () => {
    expect(groupMembers([{ conditions: [{ name: 'name_regex', not: false, values: ['(?P<x>a)'] }], latency: '' }], [{ name: 'a', subscription: '' }])).toBeNull()
  })

  it('新导入节点加到已有的节点条件后面，没有就多一行', () => {
    const withNodes = addToGroup(CONFIG, 'proxy', ['hk02'])
    expect(withNodes).toContain("name(hk01, '日本 01', hk02) [add_latency: 5ms]")
    expect(withNodes).toContain("tcp_check_url: 'http://198.51.100.9:80'")
    const other = 'group {\n  t {\n    policy: min\n    filter: subtag(s)\n  }\n}\n'
    expect(addToGroup(other, 't', ['hk01', "O'Reilly"])).toContain('    filter: name(hk01, "O\'Reilly")')
    expect(addToGroup(other, 'missing', ['hk01'])).toBe(other)
  })

  it('列表描述和未知策略', () => {
    const group = groups()[0]
    expect(describeGroup(group)).toContain('订阅 main_sub，名称关键词 新加坡')
    expect(describeGroup(parseGroups('group {\n  t {\n    policy: min\n  }\n}')[0])).toBe('全部节点')
  })
})

describe('改名引用和分组检查', () => {
  it('订阅和节点改名覆盖 group filter 与 DNS 原文规则，带前缀的匹配不算', () => {
    const text = `group {
  t {
    policy: min
    filter: subtag(main_sub) && name(hk01) && !name(keyword: hk01)
  }
}
dns {
  routing {
    request {
      node(name: hk01) && sub(tag: main_sub) -> a
      subnode(subtag: main_sub, name: hk01) -> a
      qname(hk01) -> a
      fallback: a
    }
  }
}
`
    expect(findReferences(text, 'subscription', 'main_sub').length).toBe(3)
    expect(findReferences(text, 'node', 'hk01').length).toBe(3)
    expect(findReferences(text, 'node', 'keyword: hk01')).toEqual([])
    const sub = renameReferences(text, 'subscription', 'main_sub', 'new_sub')
    expect(sub).toContain('filter: subtag(new_sub) && name(hk01)')
    expect(sub).toContain('sub(tag: new_sub)')
    expect(sub).toContain('subnode(subtag: new_sub, name: hk01)')
    const node = renameReferences(text, 'node', 'hk01', 'hk99')
    expect(node).toContain('filter: subtag(main_sub) && name(hk99) && !name(keyword: hk01)')
    expect(node).toContain('node(name: hk99)')
    expect(node).toContain('subnode(subtag: main_sub, name: hk99)')
    expect(node).toContain('qname(hk01) -> a')
  })

  it('跨行条件和只能原文编辑的条件，改名也改到', () => {
    const text = `group {
  t {
    policy: min
    filter: subtag(main_sub) &&
      name(hk01) && name(foo: x)
  }
}
`
    expect(renameReferences(text, 'subscription', 'main_sub', 'other')).toContain('filter: subtag(other) &&')
    expect(renameReferences(text, 'node', 'hk01', 'hk02')).toContain('name(hk02) && name(foo: x)')
  })

  it('上游改名用同一处实现覆盖 DNS 去向、fallback 和 upstream 条件', () => {
    const text = "dns {\n  upstream {\n    a: 'udp://198.51.100.1'\n  }\n  routing {\n    request {\n      node(name: a) -> a(must)\n      fallback: a\n    }\n    response {\n      upstream(a) -> a\n      fallback: accept\n    }\n  }\n}\n"
    expect(findReferences(text, 'upstream', 'a').length).toBe(4)
    const renamed = renameReferences(text, 'upstream', 'a', 'b')
    expect(renamed).toContain('node(name: a) -> b(must)')
    expect(renamed).toContain('upstream(b) -> b')
    expect(renamed).toContain('fallback: b')
  })

  it('校验拦住重载才失败的策略、函数、前缀、正则、延迟和其他键', () => {
    const config = (group: string) => `group {\n  t {\n    policy: ${group}\n  }\n}\n`
    for (const value of ['fixed', 'select(a)', 'select(-1)', 'unknown', 'fixed(x)']) expect(findProblem(config(value)), value).not.toBeNull()
    for (const value of ['min', "'min'", 'min(1)', 'min_moving_avg', 'min_avg10', 'random', 'select', 'select(0)', 'select(3)', 'fixed(0)', 'fixed(9)', 'fixed(-1)']) expect(findProblem(config(value)), value).toBeNull()
    for (const filter of ["name(foo: x)", "subtag(keyword: x)", "foo(x)", "name(regex: '[')", 'name(x) [add_latency: 200]', 'name(x) [add_latency: abc]', 'name(x) [weight: 5]', "subtag(regex: '[')"]) {
      expect(findProblem(`group {\n  t {\n    policy: min\n    filter: ${filter}\n  }\n}\n`), filter).not.toBeNull()
    }
    for (const filter of ["name(regex: '^(?!.*过期).*$')", "name(regex: '(?i)^a')", "subtag(regex: '(?<=a)b')", "subtag('')", "name('')", 'name(hk01)[add_latency: 5ms]', "name(hk01) [add_latency: -500ms, add_latency: 2h]", 'name(x && y)']) {
      expect(findProblem(`group {\n  t {\n    policy: min\n    filter: ${filter}\n  }\n}\n`), filter).toBeNull()
    }
    // 读不懂的括号不误伤
    expect(findProblem('group {\n  t {\n    policy: min\n    filter: name(\n  }\n}')).toBeNull()
  })

  it('select(n) 只在成员能确定时检查下标；没有成员时不误伤', () => {
    const text = (policy: string, nodes: string) => `${nodes}group {\n  t {\n    policy: ${policy}\n    filter: name(hk)\n  }\n}\n`
    expect(findProblem(text('select(1)', "node {\n  hk: 'ss://198.51.100.1:1'\n}\n"))).not.toBeNull()
    expect(findProblem(text('select(0)', "node {\n  hk: 'ss://198.51.100.1:1'\n}\n"))).toBeNull()
    expect(findProblem(text('select(3)', ''))).toBeNull()
    expect(findProblem(text('select(9)', "node {\n  hk: 'ss://198.51.100.1:1'\n}\nsubscription {\n  s: 'https://sub.example.com/x'\n}\n"))).toBeNull()
  })

  it('dae 的原话翻成中文', () => {
    expect(explain('group "t": policy select(9) is out of range: the group has 6 members')).toBe('分组「t」要从第 10 个节点开始用，但它只有 6 个节点')
    expect(explain('refusing reload with 0 nodes: all subscription resolving failed')).toBe('订阅全都下载失败，又没有手动节点，dae 没有重载，还在用之前的配置')
  })
})
