/** 分组名写错时 dae 的两种原话看不懂，换成中文。 */
function explain(reason: string): string {
  const [, text] = /^token recognition error at: '([^\x00-\x7f]+)/.exec(reason) ?? []
  if (text) return `「${text}」不能直接写在这里。名称只能用英文，其他地方的中文要加引号`
  const [, rule, group] = /(?:failed to parse '(.+)': )?outbound \(group\) "(.+?)" not found/.exec(reason) ?? []
  if (group) return `${rule ? `${rule} 的去向写错了，` : ''}没有「${group}」这个分组`
  let result = reason.replace(/\s*Usage:[\s\S]*$/, '').trim()
  result = result.replace(/reload serve failed before becoming ready/g, 'dae 重载后没有准备好，通常是 DNS 上游的域名解析不了，或者监听地址用不了')
  result = result.replace(/upstream\s+["']([^"']+)["']\s+not found/g, '没有「$1」这个上游')
  result = result.replace(/unknown DNS request type:\s*(\S+)/g, '没有「$1」这种查询类型')
  return result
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
