import { isValidTag, parseGroups } from './daeconf'
import { addToGroup } from './group'

/** 旧的手动节点导入页还在用；新页面直接用 group.ts 的 addToGroup。第 3 轮删掉。 */
export function includeNodesInGroups(text: string, groupNames: string[], nodeTags: string[]): string {
  const selected = new Set(groupNames)
  const tags = [...new Set(nodeTags)].filter(isValidTag)
  if (selected.size === 0 || tags.length === 0) return text
  let next = text
  for (const groupName of selected) {
    const group = parseGroups(next).find((candidate) => candidate.name === groupName)
    if (group) next = addToGroup(next, group, tags)
  }
  return next
}
