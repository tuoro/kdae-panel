import { describe, expect, it } from 'vitest'
import {
  formatDurationZh,
  GLOBAL_FIELD_BY_KEY,
  GLOBAL_FIELD_GROUPS,
  GLOBAL_LEGACY_FIELDS,
  globalFieldDefault,
  joinInterfaceValues,
  readGlobalCapabilities,
  readGlobalState,
  resolveInterfaceSelection,
  setGlobalValue,
  splitInterfaceValue,
  type GlobalField,
} from './global'

function check(key: string, value: string): string {
  return GLOBAL_FIELD_BY_KEY.get(key)?.check?.(value) ?? ''
}

describe('global 设置项和默认值', () => {
  it('包含五组字段和旧键，文案来自确认表', () => {
    expect(GLOBAL_FIELD_GROUPS.map((group) => group.label)).toEqual(['网络接口', '节点检查', '连接与 TLS', '日志与端口', '识别与学习'])
    expect(GLOBAL_FIELD_BY_KEY.get('lan_interface')?.description).toBe('接管从这里进来的其他设备。')
    expect(GLOBAL_FIELD_BY_KEY.get('check_dns_tcp')?.label).toBe('同时检查 TCP 的 DNS')
    expect(GLOBAL_FIELD_BY_KEY.get('auto_sniff_punt')?.label).toBe('设备白名单补识别')
    expect(GLOBAL_FIELD_BY_KEY.get('sni_learning_ttl')?.description).toBe('30 秒到 1 小时。')
    expect(GLOBAL_FIELD_BY_KEY.get('enable_local_tcp_fast_redirect')).toBeUndefined()
    expect(GLOBAL_LEGACY_FIELDS[0]).toMatchObject({ key: 'enable_local_tcp_fast_redirect', description: '已经不起作用，可以去掉' })
  })

  it('默认值以当前 dae outline 为准，读不到才用代码里的', () => {
    const field = GLOBAL_FIELD_BY_KEY.get('bpf_conn_state_map_size') as GlobalField
    expect(field.defaultValue).toBe('65536')
    const caps = readGlobalCapabilities({
      version: 'v-test', leaves: [], structure: [{
        name: 'Global', mapping: 'global', structure: [
          { mapping: 'bpf_conn_state_map_size', defaultValue: '262144' },
          { mapping: 'check_dns_tcp', defaultValue: 'false' },
        ],
      }],
    })
    expect(globalFieldDefault(field, caps)).toBe('262144')
    expect(globalFieldDefault(GLOBAL_FIELD_BY_KEY.get('check_dns_tcp')!, caps)).toBe('false')
    expect(globalFieldDefault(field, null)).toBe('65536')
    expect(readGlobalCapabilities({ version: 'old', leaves: [], structure: [{}] })).toBeNull()
  })

  it('时长转中文', () => {
    expect(formatDurationZh('1m30s')).toBe('1 分 30 秒')
    expect(formatDurationZh('60s')).toBe('60 秒')
    expect(formatDurationZh('30ms')).toBe('30 毫秒')
    expect(formatDurationZh('1h2m3s')).toBe('1 时 2 分 3 秒')
    expect(formatDurationZh('0')).toBe('0 毫秒')
  })
})

describe('global 格式检查', () => {
  it.each([
    ['tproxy_port', '0', '65535', '65536', '-1'],
    ['pprof_port', '443', '0', 'abc', '70000'],
    ['so_mark_from_dae', '0', '4294967295', '4294967296', '-1'],
    ['bpf_conn_state_map_size', '1', '262144', '0', '-5'],
  ])('端口/标记/容量 %s', (key, ok1, ok2, bad1, bad2) => {
    expect(check(key, ok1)).toBe('')
    expect(check(key, ok2)).toBe('')
    expect(check(key, bad1)).not.toBe('')
    expect(check(key, bad2)).not.toBe('')
  })

  it.each([
    ['check_interval', '30s', '1m30s', '0', 'soon'],
    ['check_tolerance', '0', '500ms', 'soon', '2x'],
    ['sniffing_timeout', '30ms', '1s', '-', '10m1x'],
    ['udphop_interval', '30s', '2m', 'abc', '30'],
  ])('时长 %s', (key, ok1, ok2, bad1, bad2) => {
    expect(check(key, ok1)).toBe('')
    expect(check(key, ok2)).toBe('')
    expect(check(key, bad1)).not.toBe('')
    expect(check(key, bad2)).not.toBe('')
  })

  it('sni_learning_ttl 必须在 30s 到 1h 之间', () => {
    expect(check('sni_learning_ttl', '30s')).toBe('')
    expect(check('sni_learning_ttl', '1h')).toBe('')
    expect(check('sni_learning_ttl', '29s')).not.toBe('')
    expect(check('sni_learning_ttl', '1h1s')).not.toBe('')
    expect(check('sni_learning_ttl', 'abc')).not.toBe('')
  })

  it.each(['tls_fragment_length', 'tls_fragment_interval'])('TLS 分片范围 %s', (key) => {
    expect(check(key, '50-100')).toBe('')
    expect(check(key, '100-100')).toBe('')
    expect(check(key, '100-50')).not.toBe('')
    expect(check(key, '50-')).not.toBe('')
    expect(check(key, '十-二十')).not.toBe('')
  })

  it('TCP 检查地址与 UDP 检查地址', () => {
    expect(check('tcp_check_url', 'http://198.51.100.10:8080/check,198.51.100.11')).toBe('')
    expect(check('tcp_check_url', 'https://check.test/')).toBe('')
    expect(check('tcp_check_url', 'ftp://198.51.100.10/')).not.toBe('')
    expect(check('tcp_check_url', '198.51.100.10')).not.toBe('')
    expect(check('tcp_check_url', 'http://198.51.100.10/,not-an-ip')).not.toBe('')
    expect(check('tcp_check_url', 'http://bad host/')).not.toBe('')
    expect(check('udp_check_dns', 'resolver.test:53,198.51.100.11')).toBe('')
    expect(check('udp_check_dns', '[2001:db8::53]:53,2001:db8::54')).toBe('')
    expect(check('udp_check_dns', 'resolver.test')).not.toBe('')
    expect(check('udp_check_dns', 'resolver.test:99999')).not.toBe('')
    expect(check('udp_check_dns', 'resolver.test:53,bad')).not.toBe('')
  })

  it.each(['bootstrap_resolver', 'fallback_resolver'])('解析器 %s 需要 IP:端口', (key) => {
    expect(check(key, '198.51.100.53:53')).toBe('')
    expect(check(key, '[2001:db8::53]:53')).toBe('')
    expect(check(key, 'resolver.test:53')).not.toBe('')
    expect(check(key, '198.51.100.53')).not.toBe('')
    expect(check(key, '2001:db8::53:53')).not.toBe('')
    expect(check(key, '198.51.100.53:70000')).not.toBe('')
  })

  it.each(['bandwidth_max_tx', 'bandwidth_max_rx'])('带宽 %s', (key) => {
    expect(check(key, '0')).toBe('')
    expect(check(key, '200 mbps')).toBe('')
    expect(check(key, '1 gbps')).toBe('')
    expect(check(key, '512kb')).toBe('')
    expect(check(key, '2tbps')).toBe('')
    expect(check(key, 'fast')).not.toBe('')
    expect(check(key, '200 x')).not.toBe('')
    expect(check(key, '-1')).not.toBe('')
    expect(check(key, '200 mbps extra')).not.toBe('')
  })

  it('选项、开关与旧键不参与文本检查', () => {
    expect(check('log_level', 'anything')).toBe('')
    expect(check('enable_local_tcp_fast_redirect', 'anything')).toBe('')
  })
})

describe('global 读写草稿', () => {
  it('开关读取认得 yes/1/on，写回只写 true/false', () => {
    const state = readGlobalState('global {\n  check_dns_tcp: yes\n  allow_insecure: 0\n  tls_fragment: off\n}\n')
    expect(state.values.check_dns_tcp).toBe('true')
    expect(state.values.allow_insecure).toBe('false')
    expect(state.values.tls_fragment).toBe('false')
    expect(setGlobalValue('global {\n}\n', 'check_dns_tcp', 'yes', { original: null, defaultValue: 'false' })).toBe('global {\n  check_dns_tcp: true\n}\n')
    expect(setGlobalValue('global {\n}\n', 'allow_insecure', 'off', { original: null, defaultValue: 'true' })).toBe('global {\n  allow_insecure: false\n}\n')
  })

  it('不认识的开关值标为歧义，不覆盖原文', () => {
    const text = 'global {\n  check_dns_tcp: maybe\n}\n'
    const state = readGlobalState(text)
    expect(state.invalidKeys.has('check_dns_tcp')).toBe(true)
    expect(setGlobalValue(text, 'check_dns_tcp', 'no', { original: null, defaultValue: 'true' })).toBe(text)
  })

  it('setGlobalValue 新增、修改、删除', () => {
    const empty = 'global {\n}\n'
    const added = setGlobalValue(empty, 'log_level', 'debug', { original: null, defaultValue: 'info' })
    expect(added).toBe('global {\n  log_level: debug\n}\n')
    const changed = setGlobalValue(added, 'log_level', 'warn', { original: null, defaultValue: 'info' })
    expect(changed).toBe('global {\n  log_level: warn\n}\n')
    expect(setGlobalValue(changed, 'log_level', null, { original: null, defaultValue: 'info' })).toBe(empty)
  })

  it('改回默认且磁盘原来没写时去掉声明，磁盘原来写了则保留', () => {
    const empty = 'global {\n}\n'
    const added = setGlobalValue(empty, 'dial_mode', 'ip', { original: null, defaultValue: 'domain' })
    expect(added).toContain('dial_mode: ip')
    expect(setGlobalValue(added, 'dial_mode', 'domain', { original: null, defaultValue: 'domain' })).toBe(empty)
    const explicit = 'global {\n  dial_mode: domain\n}\n'
    expect(setGlobalValue(explicit, 'dial_mode', 'domain', { original: 'domain', defaultValue: 'domain' })).toBe(explicit)
    expect(setGlobalValue(empty, 'allow_insecure', 'false', { original: null, defaultValue: 'false' })).toBe(empty)
  })

  it('重复声明和跨行写法不动原文', () => {
    const duplicate = 'global {\n  log_level: info\n  log_level: debug\n}\n'
    expect(setGlobalValue(duplicate, 'log_level', 'warn', { original: null, defaultValue: 'info' })).toBe(duplicate)
    const multiline = 'global {\n  log_level:\n  info\n}\n'
    expect(setGlobalValue(multiline, 'log_level', 'warn', { original: null, defaultValue: 'info' })).toBe(multiline)
  })

  it('改写保留注释和 CRLF', () => {
    const text = 'global {\r\n  tproxy_port: 12345 # 保留注释\r\n}\r\n'
    expect(setGlobalValue(text, 'tproxy_port', '23456', { original: '12345', defaultValue: '12345' })).toBe('global {\r\n  tproxy_port: 23456 # 保留注释\r\n}\r\n')
  })

  it('接口值拆分/拼接，WAN 与自动识别互斥', () => {
    expect(splitInterfaceValue('eth0, eth1,eth0')).toEqual(['eth0', 'eth1'])
    expect(joinInterfaceValues(['eth0', 'eth1,eth2', 'eth0'])).toBe('eth0,eth1,eth2')
    expect(joinInterfaceValues([])).toBeNull()
    expect(resolveInterfaceSelection('wan_interface', 'auto', 'eth0')).toBe('eth0')
    expect(resolveInterfaceSelection('wan_interface', 'eth0,eth1', 'auto')).toBe('auto')
    expect(resolveInterfaceSelection('wan_interface', 'eth0,eth1', 'eth2')).toBe('eth0,eth1,eth2')
    expect(resolveInterfaceSelection('lan_interface', 'eth0', 'eth1')).toBe('eth0,eth1')
    expect(resolveInterfaceSelection('lan_interface', null, 'eth0')).toBe('eth0')
  })

  it('读出不认识的键、读不懂的行和特殊行号', () => {
    const text = 'global {\n  log_level: info\n  log_level: warn\n  auto_config_firewall_rule: true\n  garbage line\n}\n'
    const state = readGlobalState(text)
    expect(state.duplicateKeys.has('log_level')).toBe(true)
    expect(state.entryLines.log_level).toBe(2)
    expect(state.unknownKeys.map((item) => item.key)).toContain('auto_config_firewall_rule')
    expect(state.unknownKeys.find((item) => item.key === 'auto_config_firewall_rule')?.line).toBe(4)
    expect(state.unparsedLines).toBeGreaterThan(0)
  })
})
