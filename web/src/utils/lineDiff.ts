import type { ConfigDiffLine } from '../types/api'

const MAX_EDIT_DISTANCE = 400
const CONTEXT_LINES = 3
const MAX_DIFF_LINES = 4000

interface Edit {
  kind: 'equal' | 'remove' | 'add'
  text: string
  oldLine?: number
  newLine?: number
}

function backtrack(trace: Int32Array[], oldLines: string[], newLines: string[], distance: number, offset: number): Edit[] {
  const edits: Edit[] = []
  let x = oldLines.length
  let y = newLines.length
  for (let d = distance; d > 0; d -= 1) {
    const previous = trace[d]
    const k = x - y
    const previousK = k === -d || (k !== d && previous[offset + k - 1] < previous[offset + k + 1]) ? k + 1 : k - 1
    const previousX = previous[offset + previousK]
    const previousY = previousX - previousK
    while (x > previousX && y > previousY) {
      edits.push({ kind: 'equal', text: oldLines[x - 1], oldLine: x, newLine: y })
      x -= 1
      y -= 1
    }
    if (x === previousX) {
      edits.push({ kind: 'add', text: newLines[y - 1], newLine: y })
      y -= 1
    } else {
      edits.push({ kind: 'remove', text: oldLines[x - 1], oldLine: x })
      x -= 1
    }
  }
  while (x > 0 && y > 0) {
    edits.push({ kind: 'equal', text: oldLines[x - 1], oldLine: x, newLine: y })
    x -= 1
    y -= 1
  }
  return edits.reverse()
}

function diffLines(oldLines: string[], newLines: string[]): Edit[] | null {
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
      if (x >= n && y >= m) return backtrack(trace, oldLines, newLines, d, offset)
    }
  }
  return null
}

function toConfigDiffLines(edits: Edit[]): { lines: ConfigDiffLine[]; changes: number } {
  const numbered: ConfigDiffLine[] = edits.map((edit) => {
    if (edit.kind === 'equal') return { kind: 'context', oldLine: edit.oldLine, newLine: edit.newLine, text: edit.text }
    if (edit.kind === 'remove') return { kind: 'remove', oldLine: edit.oldLine, text: edit.text }
    return { kind: 'add', newLine: edit.newLine, text: edit.text }
  })
  let changes = 0
  let inChange = false
  for (const line of numbered) {
    if (line.kind === 'add' || line.kind === 'remove') {
      if (!inChange) changes += 1
      inChange = true
    } else {
      inChange = false
    }
  }
  // 与后端 preview.diff 一样：每组连续未变行只保留首尾各 3 行，其余折成 skip。
  const collapsed: ConfigDiffLine[] = []
  for (let start = 0; start < numbered.length;) {
    if (numbered[start].kind !== 'context') {
      collapsed.push(numbered[start])
      start += 1
      continue
    }
    let end = start
    while (end < numbered.length && numbered[end].kind === 'context') end += 1
    const count = end - start
    const keepHead = start === 0 ? 0 : CONTEXT_LINES
    const keepTail = end === numbered.length ? 0 : CONTEXT_LINES
    if (count <= keepHead + keepTail) {
      collapsed.push(...numbered.slice(start, end))
    } else {
      collapsed.push(...numbered.slice(start, start + keepHead))
      collapsed.push({ kind: 'skip', text: '未变内容', skipCount: count - keepHead - keepTail })
      collapsed.push(...numbered.slice(end - keepTail, end))
    }
    start = end
  }
  if (collapsed.length <= MAX_DIFF_LINES) return { lines: collapsed, changes }
  const head = MAX_DIFF_LINES / 2
  const tail = MAX_DIFF_LINES - head
  return {
    changes,
    lines: [
      ...collapsed.slice(0, head),
      { kind: 'skip', text: '差异过多，省略中间部分', skipCount: collapsed.length - MAX_DIFF_LINES },
      ...collapsed.slice(collapsed.length - tail),
    ],
  }
}

/**
 * 草稿相对磁盘原文的逐行差异。按行 Myers；编辑距离超过上限就返回 null，
 * 让调用方显示「已修改多处」，不构造不受控的差异表。
 */
export function lineDiff(before: string, after: string): { lines: ConfigDiffLine[]; changes: number } | null {
  if (before === after) return { lines: [], changes: 0 }
  const oldLines = before.split('\n')
  const newLines = after.split('\n')
  const edits = diffLines(oldLines, newLines)
  if (!edits) return null
  return toConfigDiffLines(edits)
}
