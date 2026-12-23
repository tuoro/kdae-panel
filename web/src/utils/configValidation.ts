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
  if (!match) return { reason: text.trim() }
  const reason = match[3].trim() || text.trim()
  return { line: Number(match[1]), reason }
}
