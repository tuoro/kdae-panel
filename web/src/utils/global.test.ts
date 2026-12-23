import { describe, expect, it } from 'vitest'
import { GLOBAL_FIELDS, readGlobal, setGlobal, timeText } from './global'
import { readDefaults } from './settings'

const problem = (key: string, value: string) => GLOBAL_FIELDS.get(key)!.check!(value)
const valueOf = (text: string, key: string) => readGlobal(text).items.get(key)?.value

describe('格式检查', () => {
  it.each([
    ['tproxy_port', ['0', '65535'], ['65536', '-1', '1.5', 'abc']],
    ['so_mark_from_dae', ['0', '0x800', '4294967295'], ['4294967296', '-1']],
    ['bpf_conn_state_map_size', ['1', '262144'], ['0', '4294967296']],
    ['check_interval', ['30s', '1m30s', '1.5h'], ['0', '0s', '-5s', '30', 'soon', '2x']],
    ['check_tolerance', ['0', '500ms'], ['-5ms', '.']],
    ['sni_learning_ttl', ['30s', '1h'], ['29s', '1h1s', '0', 'abc']],
    ['tls_fragment_length', ['50-100', '100-100'], ['100-50', '50-', '50 - 100', '50']],
    ['tcp_check_url', ['http://198.51.100.1:8080/check,198.51.100.2,2001:db8::1', 'https://check.test'], ['198.51.100.1', 'ftp://check.test', 'http://check.test, 198.51.100.1', 'http://check.test,abc', 'http://check.test,', "http://check.test/'"]],
    ['udp_check_dns', ['dns.test:53,198.51.100.1', '[2001:db8::1]:53,2001:db8::1'], ['dns.test', 'dns.test:99999', 'dns.test:53,abc', '2001:db8::1:53']],
    ['bootstrap_resolver', ['198.51.100.1:53', '[2001:db8::1]:53'], ['dns.test:53', '198.51.100.1', '2001:db8::1:53', '198.51.100.256:53', '198.51.100.1:0']],
    ['bandwidth_max_tx', ['0', '25000000', '200 mbps', '1g', '512kb', '800 bps'], ['1.5 gbps', '200 x', '1 bb', '-1', 'fast']],
    ['utls_imitate', ['chrome_auto'], ['chrome auto', "'chrome'"]],
  ])('%s', (key, good, bad) => {
    expect(good.filter((value) => problem(key, value))).toEqual([])
    expect(bad.filter((value) => !problem(key, value))).toEqual([])
  })

  it('代码里的默认值都能通过自己的检查', () => {
    expect([...GLOBAL_FIELDS.values()].filter((field) => field.defaultValue && field.check?.(field.defaultValue))).toEqual([])
  })
})

it('时长转中文，认不出的原样返回', () => {
  expect(['60s', '1m30s', '500ms', '1h', '0', 'soon'].map(timeText)).toEqual(['60 秒', '1 分钟 30 秒', '500 毫秒', '1 小时', '0', 'soon'])
})

it('从 outline 读出认识的设置和默认值，结构不完整时返回 null', () => {
  const outline = (structure: object[]) => ({ version: 'v', leaves: [], structure })
  const defaults = readDefaults(outline([{ mapping: 'global', structure: [{ mapping: 'log_level', defaultValue: 'warn' }, { mapping: 'lan_interface' }] }]), 'global')
  expect([...defaults!]).toEqual([['log_level', 'warn'], ['lan_interface', undefined]])
  expect(readDefaults(outline([{}]), 'global')).toBeNull()
})

describe('读', () => {
  it('开关认得 yes、1 这类写法，认不出的锁住', () => {
    const text = 'global {\n  check_dns_tcp: yes\n  allow_insecure: 0\n  mptcp: maybe\n}\n'
    expect(['check_dns_tcp', 'allow_insecure', 'mptcp', 'tls_fragment'].map((key) => valueOf(text, key))).toEqual(['true', 'false', null, undefined])
  })

  it('重复和跨行的写法锁住，并给出所在的行', () => {
    const { items } = readGlobal('global {\n  log_level: info\n  log_level: warn\n  check_interval:\n    30s\n}\n')
    expect(items.get('log_level')).toEqual({ value: null, line: 2 })
    expect(items.get('check_interval')).toEqual({ value: null, line: 5 })
  })

  it('不认识的键和读不懂的行按行号列出来', () => {
    const { others } = readGlobal('global {\n  what is this\n  # 注释\n  future_key: 1\n  log_level: info\n}\n')
    expect(others).toEqual([{ name: '第 2 行', line: 2 }, { name: 'future_key', line: 4 }])
  })
})

describe('写', () => {
  it('加、改、去掉一项，缩进、注释和换行不变', () => {
    const text = 'global {\r\n\ttproxy_port: 12345 # 注释\r\n}\r\n'
    const added = setGlobal(text, 'log_level', 'debug')
    expect(added).toBe('global {\r\n\ttproxy_port: 12345 # 注释\r\n\tlog_level: debug\r\n}\r\n')
    expect(setGlobal(added, 'tproxy_port', '23456')).toContain('\ttproxy_port: 23456 # 注释\r\n')
    expect(setGlobal(added, 'log_level', null)).toBe(text)
    expect(setGlobal(text, 'log_level', null)).toBe(text)
  })

  it('只有需要时才加引号', () => {
    const line = (key: string, value: string) => setGlobal('global {\n}\n', key, value).split('\n')[1]?.trim()
    expect(line('dial_mode', 'domain++')).toBe('dial_mode: domain++')
    expect(line('lan_interface', 'eth0,eth1')).toBe("lan_interface: 'eth0,eth1'")
    expect(line('bandwidth_max_tx', '200 mbps')).toBe("bandwidth_max_tx: '200 mbps'")
  })

  it('重复和跨行的写法直接报错，不假装写成功', () => {
    expect(() => setGlobal('global {\n  log_level: info\n  log_level: warn\n}\n', 'log_level', 'debug')).toThrow('log_level')
    expect(() => setGlobal('global {\n  log_level:\n  info\n}\n', 'log_level', 'debug')).toThrow('log_level')
  })
})
