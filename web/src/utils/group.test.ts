import { describe, expect, it } from 'vitest'
import { findProblem } from './configProblem'
import { explain } from './configValidation'
import { parseGroups } from './daeconf'
import { addToGroup, describeGroup, groupMembers, groupSource, policyOptions, readGroup, saveGroup, singleGroup, writeGroup, type GroupForm } from './group'

const CONFIG = `routing {
    domain(suffix: a.example) -> proxy # proxy
    dscp(4) -> must_proxy
    l4proto(udp) -> proxy(must)
    fallback: proxy
}
node {
    hk01: 'socks5://198.51.100.1:1080'
}
group {
    proxy { # 主要
        policy: min_moving_avg # 自动
        filter: subtag(main_sub) && !name(keyword: '过期') # 一
        filter: name(hk01, '日本 01') [add_latency: 5ms] # 二
        filter: name(regex: '^(香港|日本), 0[1-3]$') # 三
        tcp_check_url: 'http://a.example/'
        check_interval: 1m
    }
    other {
        policy: select(0)
    }
}
`
const [proxy, other] = parseGroups(CONFIG)
const group = (body: string) => parseGroups(`group {\n  t {\n${body}\n  }\n}\n`)[0]
const filterOf = (filter: string) => readGroup(group(`    policy: min\n    filter: ${filter}`))?.filters[0]
const edit = (change: (form: GroupForm) => void, text = CONFIG, old = proxy) => {
  const form = readGroup(old)!
  change(form)
  return saveGroup(text, writeGroup(groupSource(text, old), form), old)
}

describe('读分组', () => {
  it('条件、修正延迟、怎么选节点', () => {
    expect(readGroup(proxy)).toEqual({
      name: 'proxy', policy: 'min_moving_avg', filters: [
        { from: 0, latency: '', conditions: [{ name: 'subtag', not: false, values: ['main_sub'] }, { name: 'keyword', not: true, values: ['过期'] }] },
        { from: 1, latency: '5', conditions: [{ name: 'name', not: false, values: ['hk01', '日本 01'] }] },
        { from: 2, latency: '', conditions: [{ name: 'regex', not: false, values: ['^(香港|日本), 0[1-3]$'] }] },
      ],
    })
    expect(readGroup(other)).toEqual({ name: 'other', policy: 'select', filters: [] })
  })

  it.each([['5ms', '5'], ['-500ms', '-500'], ['0ms', '0'], ['1.5s', '1500']])('修正延迟 %s', (written, ms) => {
    expect(filterOf(`name(a) [add_latency: ${written}]`)?.latency).toBe(ms)
    expect(filterOf(`name(a)[add_latency:${written}]`)?.latency).toBe(ms)
  })

  it.each([
    "name('')", "subtag('')", 'subtag(regex: x)', 'name(a, keyword: b)', 'name(prefix: a)', 'foo(a)', "name(' a')",
    'name(a) [add_latency: 2h]', 'name(a) [add_latency: 5ms, add_latency: 6ms]', 'name(a) [weight: 5]', 'name(a) []', 'name(a) ||', 'name(a) &&\n      name(b)',
  ])('表单表达不了 %s', (filter) => expect(filterOf(filter)).toBeUndefined())

  it('没有 policy 或写了两个的只能改原文', () => {
    expect(readGroup(group('    filter: name(a)'))).toBeNull()
    expect(readGroup(group('    policy: min\n    policy: random'))).toBeNull()
  })

  it('原文要正好是一个分组', () => {
    expect(groupSource(CONFIG, other)).toBe('    other {\n        policy: select(0)\n    }')
    expect(groupSource('group { t { policy: min } }', parseGroups('group { t { policy: min } }')[0])).toBe('t { policy: min }')
    expect(singleGroup('# 说明\n  t {\n  policy: min\n} # 完')?.name).toBe('t')
    for (const source of ['', 't', 't {', 't {\n} x', 't {\n}\nu {\n}', 'x: 1\nt {\n}', 't {\n} } routing {']) expect(singleGroup(source)).toBeNull()
  })
})

describe('写分组', () => {
  it('没改就一个字不变，CRLF 也一样', () => {
    for (const text of [CONFIG, CONFIG.replaceAll('\n', '\r\n')]) {
      for (const old of parseGroups(text)) expect(edit(() => {}, text, old)).toBe(text)
    }
  })

  it('只动有变化的那一处', () => {
    expect(edit((form) => { form.policy = 'random' })).toBe(CONFIG.replace('policy: min_moving_avg', 'policy: random'))
    expect(edit((form) => { form.filters[0].conditions[1].values.push('测试, x') })).toBe(CONFIG.replace("keyword: '过期'", "keyword:'过期', keyword:'测试, x'"))
    expect(edit((form) => { form.filters[1].latency = '' })).toBe(CONFIG.replace(' [add_latency: 5ms]', ''))
    expect(edit((form) => { form.filters[1].latency = '-20' })).toBe(CONFIG.replace('5ms', '-20ms'))
  })

  it('去掉一行，别的行和它们的注释不动', () => {
    for (const [index, note] of ['一', '二', '三'].entries()) {
      expect(edit((form) => { form.filters.splice(index, 1) })).toBe(CONFIG.replace(new RegExp(`.*# ${note}\n`), ''))
    }
  })

  it('一次去掉几行', () => {
    expect(edit((form) => { form.filters = [form.filters[2]] })).toBe(CONFIG.replace(/.*# [一二]\n/g, ''))
  })

  it('加一行，缩进和换行跟着原来的', () => {
    const added = { conditions: [{ name: 'name', not: true, values: ['a b', "c'd"] }], latency: '200' }
    const line = `        filter: !name('a b', "c'd") [add_latency: 200ms]`
    expect(edit((form) => { form.filters.push(added) })).toBe(CONFIG.replace('check_interval: 1m\n', `check_interval: 1m\n${line}\n`))
    const crlf = CONFIG.replaceAll('\n', '\r\n')
    expect(edit((form) => { form.filters.push(added) }, crlf, parseGroups(crlf)[0])).toBe(crlf.replace('check_interval: 1m\r\n', `check_interval: 1m\r\n${line}\r\n`))
    const inline = 'group { t { policy: min } }\n'
    expect(readGroup(parseGroups(edit((form) => { form.filters.push(added) }, inline, parseGroups(inline)[0]))[0])?.filters).toEqual([{ ...added, from: 0 }])
  })

  it('改名连用到它的规则一起改', () => {
    expect(edit((form) => { form.name = 'main' })).toBe(CONFIG
      .replace('    proxy {', '    main {').replace('-> proxy #', '-> main #').replace('must_proxy', 'must_main').replace('proxy(must)', 'main(must)').replace('fallback: proxy', 'fallback: main'))
  })

  it('新分组，没有 group 块就补上', () => {
    const form: GroupForm = { name: 'new', policy: 'select', filters: [{ conditions: [{ name: 'subtag', not: false, values: ['s1', 's2'] }], latency: '' }] }
    expect(saveGroup('', writeGroup('', form))).toBe('group {\n  new {\n    policy: select\n    filter: subtag(s1, s2)\n  }\n}\n')
    expect(readGroup(parseGroups(saveGroup(CONFIG, writeGroup('', form)))[2])).toEqual({ ...form, filters: [{ ...form.filters[0], from: 0 }] })
  })

  it('加节点：接在只点名节点的一行后面，不然多一行', () => {
    const add = (filter: string) => {
      const text = `group {\n  t {\n    policy: min\n    filter: ${filter}\n  }\n}\n`
      return readGroup(parseGroups(addToGroup(text, parseGroups(text)[0], ['b', 'c']))[0])!.filters.map(({ conditions }) => conditions.map(({ values }) => values.join()).join('&'))
    }
    expect(add('name(a, b)')).toEqual(['a,b,c'])
    for (const filter of ['!name(a)', 'name(a) [add_latency: 5ms]', 'keyword(a)']) expect(add(filter.replace('keyword(', 'name(keyword: '))).toEqual(['a', 'b,c'])
    expect(add('subtag(s) && name(a)')).toEqual(['s&a', 'b,c'])
    expect(add('name(a) && subtag(s)')).toEqual(['a&s', 'b,c'])
    expect(addToGroup(CONFIG, other, ['b'])).toBe(CONFIG)
  })
})

describe('显示', () => {
  it('列表里的条件', () => {
    expect(describeGroup(other)).toBe('全部节点')
    expect(describeGroup(proxy)).toBe('订阅 main_sub，名称关键词不是 过期，或者 节点 hk01、日本 01，或者 名称正则 ^(香港|日本), 0[1-3]$')
    expect(describeGroup(group("    filter: subtag('')"))).toBe("subtag('')")
    expect(describeGroup(group('    filter: subtag(a)\n      && name(b)'))).toBe('subtag(a) …')
  })

  it('怎么选节点：没有的写法原样留在选项里', () => {
    const label = (value: string) => policyOptions(value).find((option) => option.value === value)?.label
    expect(policyOptions('select')).toHaveLength(6)
    expect(['select', 'fixed(0)', 'select(3)', 'fixed(2)', 'fixed(-1)', 'whatever'].map(label)).toEqual(['手动选择', '固定节点', '手动选择，从第 4 个开始', '固定用第 3 个节点', 'fixed(-1)', 'whatever'])
  })
})

describe('算成员', () => {
  const nodes = [{ name: 'hk01', subscription: '' }, { name: '香港 01', subscription: 's1' }, { name: '过期 2026', subscription: 's1' }, { name: 'HK 日本', subscription: 's2' }]
  // 每一条都和 kdae 实际算出来的一样
  it.each([
    ['name(hk01)', 'hk01'], ["name(hk01, 'x y')", 'hk01'], ['name(nosuch)', ''], ['name(keyword: hk)', 'hk01'], ["name(keyword: '香港')", '香港 01'],
    ["name(regex: '^(?!.*过期).*$')", 'hk01,香港 01,HK 日本'], ["name(regex: '(?i)HK')", 'hk01,HK 日本'], ['subtag(s1)', '香港 01,过期 2026'], ['subtag(s1, s2)', '香港 01,过期 2026,HK 日本'],
    ['!subtag(s1)', 'hk01,HK 日本'], ["name(hk01) && !name(keyword: '1')", ''], ["subtag(s1) && name('香港 01')", '香港 01'],
  ])('%s', (filter, names) => expect(groupMembers([filterOf(filter)!], nodes)?.map(({ name }) => name).join()).toBe(names))

  it('几行符合一行就算，只算一次；没有条件是全部；算不出来是 null', () => {
    expect(groupMembers(['name(hk01)', "name(hk01, '香港 01')"].map((filter) => filterOf(filter)!), nodes)).toHaveLength(2)
    expect(groupMembers([], nodes)).toEqual(nodes)
    for (const pattern of ['(?>a)', '\\p{Han}', 'a(?i)b']) expect(groupMembers([filterOf(`name(regex: '${pattern}')`)!], nodes)).toBeNull()
  })
})

describe('校验会放过、重载才失败的写法', () => {
  const problem = (body: string, before = '') => findProblem(`${before}group {\n  t {\n${body}\n  }\n}\n`)
  it.each(['fixed', 'fixed(x)', 'select(a)', 'select(-1)', 'bogus'])('拦住 policy: %s', (policy) => expect(problem(`    policy: ${policy}`)).toMatchObject({ line: 3 }))
  it.each(['min', "'min'", 'min(1)', 'min(a)', 'min_avg10', 'min_moving_avg', 'random', 'select', 'select(1)', 'fixed(0)', 'fixed(9)', 'fixed(-1)', '\n      min'])('放行 policy: %s', (policy) => expect(problem(`    policy: ${policy}`)).toBeNull())
  it.each([
    'foo(x)', 'name(prefix: hk)', 'subtag(keyword: s)', "name(regex: '[')", "name(regex: 'a**')", "name(regex: '(?i)a{2,1}')", "name(regex: '(?P<n>hk)')", "subtag(regex: '(')", 'name(a) && bar(b)',
    'name(a) [add_latency: 200]', 'name(a) [add_latency: abc]', 'name(a) [add_latency: ms]', 'name(a) [weight: 5]', 'name(a) [weight: 5ms]',
  ])('拦住 filter: %s', (filter) => expect(problem(`    policy: min\n    filter: ${filter}`)).toMatchObject({ line: 4 }))
  it.each([
    "name('')", "subtag('')", "subtag(regex: '^s')", "name(regex: '^(?!.*过期).*$')", "name(regex: '(a)\\1')", "name(regex: '(?>a)')", "name(regex: '(?i)HK')", 'name(a, keyword: b)',
    'name(a)[add_latency: 5ms]', 'name(a) [add_latency: 5ms, add_latency: 6ms]', "name(regex: '\\p{Han}')", ...['5m', '1h30m', '.5s', '1.s', '+5ms', '0', '-0', '1us', "'5ms'"].map((value) => `name(a) [add_latency: ${value}]`), 'name(', 'name(a) &&\n      name(b)', '看不懂的',
  ])('放行 filter: %s', (filter) => expect(problem(`    policy: min\n    filter: ${filter}`)).toBeNull())

  it('select(n) 超出个数，只在全是手动节点时能判断', () => {
    const nodes = "node {\n  a: 'socks5://198.51.100.1:1'\n  b: 'socks5://198.51.100.2:1'\n}\n"
    expect(problem('    policy: select(2)', nodes)).toMatchObject({ line: 7, reason: '分组「t」要从第 3 个节点开始用，但它只有 2 个节点' })
    expect(problem('    policy: select(1)\n    filter: name(a)', nodes)).not.toBeNull()
    for (const [body, before] of [
      ['    policy: select(1)', nodes], ['    policy: select(3)\n    filter: name(nosuch)', nodes], ['    policy: select(9)', ''],
      ['    policy: select(9)', `${nodes}subscription {\n  s: 'https://sub.example.com/x'\n}\n`], ['    policy: select(9)', `${nodes}subscription {\n  s: 'https://sub.example.com/x' t: 'https://sub.example.com/y'\n}\n`],
      ['    policy: select(2)', nodes.replace("'\n}", "' c: 'socks5://198.51.100.3:1'\n}")],
    ]) expect(problem(body, before)).toBeNull()
  })

  it('dae 的原话换成中文', () => {
    expect(explain('Error: reload failed: group "t": policy select(9) is out of range: the group has 6 members')).toBe('分组「t」要从第 10 个节点开始用，但它只有 6 个节点')
    expect(explain('Error: reload failed: refusing reload with 0 nodes: all subscription resolving failed; keeping the current generation')).toBe('订阅全都下载失败，又没有手动节点，dae 没有重载，还在用之前的配置')
  })
})
