import { computed, reactive, type Ref } from 'vue'
import { addRoutingRule, copyRule, moveRule, parseRoutingRules, removeLine, replaceRule, setFallback } from '../utils/daeconf'
import { describeConditions, formatOutbound, readFallback, readForm, type RuleSet } from '../utils/rules'
import { injectConfigDraft } from './useConfigDraft'
import type { Editing } from './useEditing'
import { useMobileViewport } from './useMobileViewport'

/** 一个块里的规则：列表、正在改的那条和对它的操作。 */
export function useRules(set: Readonly<Ref<RuleSet>>, editing: Editing) {
  const phone = useMobileViewport(640)
  const { content, document } = injectConfigDraft()
  const saved = computed(() => document.value?.content ?? '')
  const savedRules = computed(() => new Set(parseRoutingRules(saved.value, set.value.path).map(({ start, end }) => saved.value.slice(start, end))))

  const rows = computed(() => parseRoutingRules(content.value, set.value.path).filter((rule) => !rule.isFallback).map((rule, index) => {
    const raw = content.value.slice(rule.start, rule.end)
    const form = readForm(rule, raw, set.value)
    return { index, rule, raw, outbound: form?.outbound, conditions: describeConditions(form?.conditions ?? [], set.value.kinds), changed: !savedRules.value.has(raw) }
  }))
  const fallback = computed(() => readFallback(content.value, set.value))
  const fallbackChanged = computed(() => formatOutbound(fallback.value) !== formatOutbound(readFallback(saved.value, set.value)))

  const keyOf = (index: number | 'new') => `${set.value.path} ${index}`
  const row = computed(() => rows.value.find(({ index }) => keyOf(index) === editing.key.value))
  const adding = computed(() => editing.key.value === keyOf('new'))
  /** 给 RuleEditor 的属性；没在改这个块里的规则就是空的。 */
  const editor = computed(() => row.value || adding.value ? {
    set: set.value, text: row.value?.raw ?? '', title: row.value ? `第 ${row.value.index + 1} 条${set.value.noun}` : `添加${set.value.noun}`,
    first: row.value?.index === 0, last: row.value?.index === rows.value.length - 1,
  } : null)

  function done(text: string): void {
    const { path, fallback: name, fallbackRequired } = set.value
    const added = adding.value
    content.value = row.value ? replaceRule(content.value, row.value.rule, text) : addRoutingRule(content.value, text, path, fallbackRequired ? name : '')
    // 新加的留着，方便接着挪位置；手机上面板会挡住列表，先收起来
    editing.key.value = added && !phone.value ? keyOf(rows.value.length - 1) : ''
  }

  function act(action: string): void {
    const { rule, index } = row.value!
    if (action === 'delete') {
      content.value = removeLine(content.value, rule.lineStart, rule.lineEnd)
      editing.key.value = ''
    } else if (action === 'copy') {
      content.value = copyRule(content.value, rule)
      editing.key.value = keyOf(index + 1)
    } else {
      const to = { up: index - 1, down: index + 1, first: 0 }[action] ?? rows.value.length - 1
      content.value = moveRule(content.value, rule, rows.value[to].rule)
      editing.key.value = keyOf(to)
    }
  }

  const setRest = (name: string) => { content.value = setFallback(content.value, formatOutbound({ ...fallback.value, name }), set.value.path) }

  return reactive({ set, rows, fallback, fallbackChanged, row, adding, editor, edit: (index: number | 'new') => editing.edit(keyOf(index)), done, act, setRest })
}

export type Rules = ReturnType<typeof useRules>
