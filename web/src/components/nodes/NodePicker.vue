<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'
import UiSheet from '../ui/UiSheet.vue'
import type { NodeItem } from '../../utils/group'

const props = withDefaults(defineProps<{
  open: boolean
  nodes: readonly NodeItem[]
  selected: readonly string[]
  subscriptions?: readonly string[]
  latencies?: ReadonlyMap<string, string>
}>(), { subscriptions: () => [], latencies: undefined })
const emit = defineEmits<{ close: []; confirm: [names: string[]] }>()

const query = ref('')
const chosen = ref<string[]>([])
watch(() => props.open, (open) => {
  if (open) { chosen.value = [...new Set(props.selected)]; query.value = '' }
}, { immediate: true })

const keyOf = (node: NodeItem) => `${node.subscription}\u0000${node.name}`
const latency = (node: NodeItem) => props.latencies?.get(keyOf(node)) ?? '—'

const sections = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const match = (node: NodeItem) => !needle || node.name.toLowerCase().includes(needle)
  const groups: { tag: string; nodes: NodeItem[] }[] = []
  const add = (tag: string, items: NodeItem[]) => { if (items.length) groups.push({ tag, nodes: items }) }
  add('', props.nodes.filter((node) => node.subscription === '' && match(node)))
  const tags = [...new Set([...props.subscriptions, ...props.nodes.map((node) => node.subscription)])].filter(Boolean)
  for (const tag of tags) add(tag, props.nodes.filter((node) => node.subscription === tag && match(node)))
  return groups
})

const missing = computed(() => {
  const present = new Set(props.nodes.map((node) => node.name))
  return chosen.value.filter((name) => !present.has(name))
})

const count = computed(() => chosen.value.length)
function toggle(name: string): void {
  chosen.value = chosen.value.includes(name) ? chosen.value.filter((value) => value !== name) : [...chosen.value, name]
}
function confirm(): void {
  emit('confirm', [...chosen.value])
}
</script>

<template>
  <UiSheet :open="open" label="挑选节点" @close="emit('close')">
    <div class="pick-sheet">
      <header class="pick-head">
        <h2>挑选节点</h2>
        <button class="ui-icon-btn" type="button" aria-label="关闭" @click="emit('close')"><X :size="16" aria-hidden="true" /></button>
      </header>
      <div class="pick-body">
        <label class="ui-input pick-search">
          <Search :size="16" aria-hidden="true" />
          <input v-model="query" type="search" placeholder="搜索节点" aria-label="搜索节点" autocomplete="off" autofocus />
        </label>
        <div class="pk">
          <template v-for="section in sections" :key="section.tag || '__manual'">
            <p class="pk-h">{{ section.tag ? `订阅 ${section.tag}` : '手动节点' }}</p>
            <label v-for="node in section.nodes" :key="keyOf(node)" class="pk-row" :class="{ on: chosen.includes(node.name) }">
              <input type="checkbox" :checked="chosen.includes(node.name)" :aria-label="node.name" @change="toggle(node.name)">
              <span class="pk-name">{{ node.name || '没有名称' }}</span>
              <small>{{ latency(node) }}</small>
            </label>
          </template>
          <template v-if="missing.length">
            <p class="pk-h">现在找不到</p>
            <label v-for="name in missing" :key="`missing-${name}`" class="pk-row on pk-missing">
              <input type="checkbox" checked :aria-label="name" @change="toggle(name)">
              <span class="pk-name">{{ name }}<small>现在没有这个节点</small></span>
            </label>
          </template>
          <p v-if="!sections.length && !missing.length" class="nd-note">没有匹配的节点</p>
        </div>
      </div>
      <footer class="pick-foot">
        <span class="pick-count">已选 {{ count }} 个</span>
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--secondary" type="button" @click="confirm">选好了</button>
      </footer>
    </div>
  </UiSheet>
</template>
