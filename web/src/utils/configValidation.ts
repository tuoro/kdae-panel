const inRule = (where: string | undefined, text: string) => where ? `${where}写错了，${text}` : text

/** dae 的几种原话看不懂，换成中文。 */
const KNOWN: [RegExp, (...parts: string[]) => string][] = [
  [/^token recognition error at: '([^\x00-\x7f]+)/, (text) => `「${text}」不能直接写在这里。名称只能用英文，其他地方的中文要加引号`],
  [/(?:failed to parse '(.+)': )?outbound \(group\) "(.+?)" not found/, (rule, name) => inRule(rule && `${rule} 的去向`, `没有「${name}」这个分组`)],
  [/(?:failed to parse '(.+)': )?upstream "(.+?)" not found/, (rule, name) => inRule(rule && `${rule} `, `没有「${name}」这个上游`)],
  [/(?:failed to parse '(.+)': )?unknown DNS request type: (\S+)/, (rule, type) => inRule(rule && `${rule} `, `没有「${type}」这种查询类型`)],
  [/failed to parse '(.+)': addQName: unsupported key/, (rule) => `${rule} 写错了，域名前面要写 suffix:、full: 这样的前缀`],
  [/reload serve failed before becoming ready/, () => 'dae 重载后没有准备好，通常是 DNS 上游的域名解析不了，或者监听地址用不了'],
  [/group "(.+?)": policy select\((\d+)\) is out of range: the group has (\d+) members/, (name, wanted, members) => `分组「${name}」要从第 ${Number(wanted) + 1} 个节点开始用，但它只有 ${members} 个节点`],
  [/refusing reload with 0 nodes: all subscription resolving failed/, () => '订阅全都下载失败，又没有手动节点，dae 没有重载，还在用之前的配置'],
  [/bootstrap resolver returned no usable address for (?:\\?["'“「])?(\[[0-9a-fA-F:.]+\]|[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?)(?:\\?["'”」])?/, (host) => `查不到 ${host} 的地址`],
  [/subscription answered HTTP (\d{3})/, (status) => `服务商返回 ${status}`],
  [/subscription resolved to 0 nodes/, () => '下载到的内容里没有节点'],
]

/** 认不出的保留原话，只去掉后面的命令用法。 */
export function explain(reason: string): string {
  for (const [pattern, text] of KNOWN) {
    const match = pattern.exec(reason)
    if (match) return text(...match.slice(1))
  }
  return reason.split(/\s*\bUsage:/)[0]
}

export interface ParsedValidationError {
  reason: string
  /** 1-based line from dae's "line N:M"; omitted when dae gave no line. */
  line?: number
}

/**
 * dae 校验失败原因清理：去掉统一前缀、临时文件路径与 line N:M 标记，
 * 其余保留 dae 原话。line 从 1 起（列保持不展示）。
 */
export function parseDaeValidationError(raw: string): ParsedValidationError {
  let text = raw.trim()
  text = text.replace(/^dae\s+配置校验失败[:：]\s*/, '')
  text = text.replace(/failed to parse config file\s+[^\s:]+\.kdae-panel-\d+\.dae:\s*/g, '')
  text = text.replace(/[^\s:]*\.kdae-panel-\d+\.dae:\s*/g, '')
  const match = text.match(/\bline\s+(\d+):(\d+)\b\s*([\s\S]*)$/)
  if (!match) return { reason: explain(text.trim()) }
  const reason = explain(match[3].trim() || text.trim())
  return { line: Number(match[1]), reason }
}
