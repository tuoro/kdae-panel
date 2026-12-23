import { BARE_VALUE, hostOf, integer, isIP, isURL, readSettings, setSetting, toggle, type Check, type SettingField, type Settings } from './settings'

export interface GlobalGroup {
  key: string
  label: string
  description: string
  fields: SettingField[]
}

const UINT32 = 4_294_967_295
const TIME_UNITS: Record<string, { ms: number; label: string }> = {
  ns: { ms: 1e-6, label: '纳秒' },
  us: { ms: 1e-3, label: '微秒' },
  µs: { ms: 1e-3, label: '微秒' },
  ms: { ms: 1, label: '毫秒' },
  s: { ms: 1000, label: '秒' },
  m: { ms: 60_000, label: '分钟' },
  h: { ms: 3_600_000, label: '小时' },
}

/** Go 的时长写法拆成一段段；写错返回空数组。 */
function timeParts(value: string): { amount: string; unit: { ms: number; label: string } }[] {
  if (!/^(?:\d+(?:\.\d+)?(?:ns|us|µs|ms|s|m|h))+$/.test(value)) return []
  return [...value.matchAll(/([\d.]+)(\D+)/g)].map(([, amount, unit]) => ({ amount, unit: TIME_UNITS[unit] }))
}

/** `1m30s` → `1 分钟 30 秒`；认不出的原样返回。 */
export function timeText(value: string): string {
  return timeParts(value).map(({ amount, unit }) => `${amount} ${unit.label}`).join(' ') || value
}

const time = (min = 0, max = Infinity, range = ''): Check => (value) => {
  const parts = timeParts(value)
  if (!parts.length && value !== '0') return '格式应为 30s、500ms、1m30s'
  const ms = parts.reduce((sum, { amount, unit }) => sum + Number(amount) * unit.ms, 0)
  return ms < min || ms > max ? range : ''
}

const range: Check = (value) => {
  const [, low, high] = /^(\d+)-(\d+)$/.exec(value) ?? []
  return low && Number(low) <= Number(high) ? '' : '格式应为 50-100，前面的不能比后面的大'
}

const bandwidth: Check = (value) =>
  /^\d+\s*(?:[kmgt]?b(?:ps)?|[kmgt])?$/i.test(value) ? '' : '格式应为 200 mbps、1 gbps，数字要是整数'

const tcpTarget: Check = (value) => {
  const [url, ...ips] = value.split(',')
  return /^https?:\/\/[^\s'"]+$/i.test(url) && isURL(url) && ips.every(isIP)
    ? '' : '第一项要以 http:// 或 https:// 开头，后面只能跟 IP，不加空格'
}

const udpTarget: Check = (value) => {
  const [server, ...ips] = value.split(',')
  return hostOf(server) && ips.every(isIP) ? '' : '第一项格式应为 dns.google:53，后面只能跟 IP，不加空格'
}

const resolver: Check = (value) => isIP(hostOf(value)) ? '' : '格式应为 8.8.8.8:53，IPv6 要带方括号'

const bare: Check = (value) => BARE_VALUE.test(value) ? '' : '只能用字母、数字和下划线'

const choice = (key: string, label: string, description: string, values: string[], defaultValue = values[0]): SettingField =>
  ({ key, label, description, kind: 'select', defaultValue, options: values.map((value) => ({ value })) })

export const GLOBAL_GROUPS: GlobalGroup[] = [
  {
    key: 'interface',
    label: '网络接口',
    description: 'dae 接管哪些接口上的流量',
    fields: [
      { key: 'lan_interface', label: '局域网接口', description: '接管局域网里其他设备的流量。', kind: 'interface' },
      { key: 'wan_interface', label: '广域网接口', description: '接管本机的流量。', kind: 'interface' },
      toggle('auto_config_kernel_parameter', '自动配置内核参数', '自动打开转发等需要的内核参数。'),
    ],
  },
  {
    key: 'check',
    label: '健康检查',
    description: '检测节点是否可用、延迟多少',
    fields: [
      { key: 'check_interval', label: '检查间隔', description: '多久检查一次所有节点。', kind: 'short', defaultValue: '30s', check: time(1e-6, Infinity, '要大于 0') },
      { key: 'check_tolerance', label: '切换容差', description: '新节点至少快这么多才换过去，避免来回跳。', kind: 'short', defaultValue: '0', check: time() },
      { key: 'tcp_check_url', label: 'TCP 检查地址', description: '第一项是网址，后面可以跟它的 IP，用逗号隔开。', kind: 'text', defaultValue: 'http://cp.cloudflare.com,1.1.1.1,2606:4700:4700::1111', check: tcpTarget },
      choice('tcp_check_http_method', 'TCP 检查的 HTTP 方法', '请求检查地址时用的方法。', ['HEAD', 'GET']),
      { key: 'udp_check_dns', label: 'UDP 检查地址', description: '第一项是 DNS 服务器和端口，后面可以跟它的 IP。', kind: 'text', defaultValue: 'dns.google:53,8.8.8.8,2001:4860:4860::8888', check: udpTarget },
      toggle('check_dns_tcp', '检查 TCP DNS', '结果只写进日志，不影响选节点。关闭可以少两次探测。', true),
      { key: 'bootstrap_resolver', label: '引导 DNS', description: 'dae 自己的 DNS 还没准备好时，用它解析节点域名。', kind: 'text', placeholder: '默认用内置的', check: resolver },
      { key: 'fallback_resolver', label: '备用 DNS', description: '系统的 DNS 用不了时，改用它。', kind: 'text', defaultValue: '8.8.8.8:53', check: resolver },
    ],
  },
  {
    key: 'tls',
    label: '连接与 TLS',
    description: 'dae 怎么连接节点',
    fields: [
      {
        key: 'dial_mode', label: '拨号模式', description: '用 DNS 解析的 IP 还是嗅探到的域名去连接。', kind: 'select', defaultValue: 'domain',
        options: [
          { value: 'ip', description: '用 DNS 解析的 IP 连接，不嗅探域名。' },
          { value: 'domain', description: '用嗅探到的域名连接，会先验证域名是否真实。' },
          { value: 'domain+', description: '用嗅探到的域名连接，不验证。' },
          { value: 'domain++', description: '用嗅探到的域名连接，不验证，并按域名重新分流，更费 CPU。' },
        ],
      },
      toggle('allow_insecure', '跳过证书验证', '不验证节点的 TLS 证书，确有需要再开。'),
      choice('tls_implementation', 'TLS 实现', 'utls 可以模拟浏览器指纹，tls 是标准实现。', ['tls', 'utls']),
      { key: 'utls_imitate', label: 'uTLS 指纹', description: 'TLS 实现选 utls 时生效。', kind: 'short', defaultValue: 'chrome_auto', check: bare },
      toggle('tls_fragment', 'TLS 分片', '把 ClientHello 分成几片发送，应对按域名拦截。'),
      { key: 'tls_fragment_length', label: '分片长度', description: '在这个范围里随机取，单位是字节。', kind: 'short', defaultValue: '50-100', check: range },
      { key: 'tls_fragment_interval', label: '分片间隔', description: '在这个范围里随机取，单位是毫秒。', kind: 'short', defaultValue: '10-20', check: range },
      toggle('mptcp', '多路径 TCP', '节点也支持时才生效。'),
      { key: 'bandwidth_max_tx', label: '上行带宽', description: '给 Hysteria2 这类协议参考，例如 200 mbps。', kind: 'short', defaultValue: '0', check: bandwidth },
      { key: 'bandwidth_max_rx', label: '下行带宽', description: '给 Hysteria2 这类协议参考，例如 1 gbps。', kind: 'short', defaultValue: '0', check: bandwidth },
      { key: 'udphop_interval', label: '端口跳跃间隔', description: '支持端口跳跃的节点多久换一次端口。', kind: 'short', defaultValue: '30s', check: time() },
      { ...toggle('enable_local_tcp_fast_redirect', '本机 TCP 快速重定向', '已经不起作用，可以去掉。'), deprecated: true },
    ],
  },
  {
    key: 'log',
    label: '日志与端口',
    description: '日志、内部端口和内存',
    fields: [
      choice('log_level', '日志级别', '越靠后越详细。', ['error', 'warn', 'info', 'debug', 'trace'], 'info'),
      { key: 'tproxy_port', label: '透明代理端口', description: 'dae 内部使用，不是 HTTP 或 SOCKS 代理端口。', kind: 'number', defaultValue: '12345', check: integer(0, 65535) },
      toggle('tproxy_port_protect', '保护透明代理端口', '只接受 dae 自己转过来的流量。', true),
      { key: 'so_mark_from_dae', label: '流量标记', description: 'dae 给自己发出的连接打的标记，一般不用改。', kind: 'short', placeholder: '默认自动选择', check: integer(0, UINT32) },
      { key: 'pprof_port', label: '性能分析端口', description: '0 表示关闭，排查问题时才用。', kind: 'number', defaultValue: '0', check: integer(0, 65535) },
      toggle('disable_waiting_network', '启动时不等待网络', '不等网络连通就去拉取订阅。'),
      toggle('disable_thp', '禁用透明大页', '内存占用明显偏高时可以试试。'),
      { key: 'bpf_conn_state_map_size', label: '连接表容量', description: '能同时记录多少条连接。调小省内存，重启 dae 后生效。', kind: 'number', defaultValue: '65536', check: integer(1, UINT32) },
    ],
  },
  {
    key: 'sniff',
    label: '嗅探',
    description: '从流量里嗅探域名，让域名规则生效',
    fields: [
      { key: 'sniffing_timeout', label: '嗅探超时', description: '网络延迟高时可以加到 100ms 以上。拨号模式是 ip 时不嗅探。', kind: 'short', defaultValue: '30ms', check: time() },
      toggle('auto_sniff_punt', '嗅探兜底', '设备自己用加密 DNS 时，按设备限定的域名规则也能生效。', true),
      toggle('sni_learning', 'SNI 学习', '缓存嗅探到的 IP 和域名的对应关系，后面的连接直接按域名分流。', true),
      { key: 'sni_learning_ttl', label: 'SNI 学习的缓存时间', description: '30 秒到 1 小时。', kind: 'short', defaultValue: '300s', check: time(30_000, 3_600_000, '要在 30s 到 1h 之间') },
      toggle('sni_learning_direct', 'SNI 学习用于直连和拒绝', '几个网站共用一个 IP 时可能误判，默认关闭。'),
    ],
  },
]

export const GLOBAL_FIELDS = new Map(GLOBAL_GROUPS.flatMap((group) => group.fields).map((field) => [field.key, field]))

export const readGlobal = (text: string): Settings => readSettings(text, 'global', GLOBAL_FIELDS)
export const setGlobal = (text: string, key: string, value: string | null) => setSetting(text, 'global', key, value)
