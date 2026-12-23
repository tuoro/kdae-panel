import type { ConfigDiffLine } from '../types/api'

const MAX_EDIT_DISTANCE = 400
const CONTEXT_LINES = 3

function backtrack(
  trace: Int32Array[],
  oldLines: string[],
  newLines: string[],
  distance: number,
  offset: number,
  lineOffset: number,
): ConfigDiffLine[] {
  const edits: ConfigDiffLine[] = []
  let x = oldLines.length
  let y = newLines.length
  for (let d = distance; d > 0; d -= 1) {
    const previous = trace[d]
    const k = x - y
    const previousK = k === -d || (k !== d && previous[offset + k - 1] < previous[offset + k + 1]) ? k + 1 : k - 1
    const previousX = previous[offset + previousK]
    const previousY = previousX - previousK
    while (x > previousX && y > previousY) {
      edits.push({ kind: 'context', text: oldLines[x - 1], oldLine: lineOffset + x, newLine: lineOffset + y })
      x -= 1
      y -= 1
    }
    if (x === previousX) {
      edits.push({ kind: 'add', text: newLines[y - 1], newLine: lineOffset + y })
      y -= 1
    } else {
      edits.push({ kind: 'remove', text: oldLines[x - 1], oldLine: lineOffset + x })
      x -= 1
    }
  }
  while (x > 0 && y > 0) {
    edits.push({ kind: 'context', text: oldLines[x - 1], oldLine: lineOffset + x, newLine: lineOffset + y })
    x -= 1
    y -= 1
  }
  return edits.reverse()
}

function diffLines(oldLines: string[], newLines: string[], lineOffset: number): ConfigDiffLine[] | null {
  const n = oldLines.length
  const m = newLines.length
  if (n === 0 && m === 0) return []
  const maxDistance = Math.min(MAX_EDIT_DISTANCE, n + m)
  const offset = maxDistance + 1
  const v = new Int32Array(2 * maxDistance + 3)
  const trace: Int32Array[] = []
  for (let d = 0; d <= maxDistance; d += 1) {
    trace.push(v.slice())
    for (let k = -d; k <= d; k += 2) {
      if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1])) v[offset + k] = v[offset + k + 1]
      else v[offset + k] = v[offset + k - 1] + 1
      let x = v[offset + k]
      let y = x - k
      while (x < n && y < m && oldLines[x] === newLines[y]) {
        x += 1
        y += 1
      }
      v[offset + k] = x
      if (x >= n && y >= m) return backtrack(trace, oldLines, newLines, d, offset, lineOffset)
    }
  }
  return null
}

function collapse(lines: ConfigDiffLine[]): { lines: ConfigDiffLine[]; changes: number } {
  // 与后端 preview.diff 一样：每组连续未变行只保留首尾各 3 行，其余折成 skip；同循环数改动组。
  const collapsed: ConfigDiffLine[] = []
  let changes = 0
  let inChange = false
  for (let start = 0; start < lines.length;) {
    if (lines[start].kind !== 'context') {
      if (!inChange) changes += 1
      inChange = true
      collapsed.push(lines[start])
      start += 1
      continue
    }
    inChange = false
    let end = start
    while (end < lines.length && lines[end].kind === 'context') end += 1
    const count = end - start
    const keepHead = start === 0 ? 0 : CONTEXT_LINES
    const keepTail = end === lines.length ? 0 : CONTEXT_LINES
    if (count <= keepHead + keepTail) {
      collapsed.push(...lines.slice(start, end))
    } else {
      collapsed.push(...lines.slice(start, start + keepHead))
      collapsed.push({ kind: 'skip', text: '未变内容', skipCount: count - keepHead - keepTail })
      collapsed.push(...lines.slice(end - keepTail, end))
    }
    start = end
  }
  return { lines: collapsed, changes }
}

/**
 * 草稿相对磁盘原文的逐行差异。先去掉相同的首尾，再按行 Myers；
 * 编辑距离超过上限就返回 null，让调用方显示「已修改多处」。
 */
export function lineDiff(before: string, after: string): { lines: ConfigDiffLine[]; changes: number } | null {
  if (before === after) return { lines: [], changes: 0 }
  const oldLines = before.split('\n')
  const newLines = after.split('\n')
  const n = oldLines.length
  const m = newLines.length
  let prefix = 0
  while (prefix < n && prefix < m && oldLines[prefix] === newLines[prefix]) prefix += 1
  let suffix = 0
  while (suffix < n - prefix && suffix < m - prefix && oldLines[n - 1 - suffix] === newLines[m - 1 - suffix]) suffix += 1
  const edits = diffLines(oldLines.slice(prefix, n - suffix), newLines.slice(prefix, m - suffix), prefix)
  if (!edits) return null
  const lines: ConfigDiffLine[] = []
  for (let index = 0; index < prefix; index += 1) {
    lines.push({ kind: 'context', oldLine: index + 1, newLine: index + 1, text: oldLines[index] })
  }
  lines.push(...edits)
  for (let index = 0; index < suffix; index += 1) {
    const oldIndex = n - suffix + index
    const newIndex = m - suffix + index
    lines.push({ kind: 'context', oldLine: oldIndex + 1, newLine: newIndex + 1, text: oldLines[oldIndex] })
  }
  return collapse(lines)
}
