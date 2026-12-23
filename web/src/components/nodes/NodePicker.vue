<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'
import UiSheet from '../ui/UiSheet.vue'
import { useMobileViewport } from '../../composables/useMobileViewport'
import type { PageNode } from '../../composables/useNodePage'

const props = defineProps<{ open: boolean; nodes: readonly PageNode[]; selected: readonly string[] }>()
const emit = defineEmits<{ close: []; done: [names: string[]] }>()

const phone = useMobileViewport(640)
const query = ref('')
const chosen = ref<string[]>([])
watch(() => props.open, (open) => {
  if (!open) return
  chosen.value = [...props.selected]
  query.value = ''
})

/** 按来源分段。没有名称的节点点不了名，不列；选过但现在没有的也要能去掉。 */
const sections = computed(() => {
  const known = new Set(props.nodes.map(({ name }) => name))
  const missing = props.selected.filter((name) => !known.has(name)).map((name) => ({ name, source: '现在没有这个节点', latency: '' }))
  const wanted = query.value.trim().toLowerCase()
  const found = [...missing, ...props.nodes.map(({ name, subscription, latency }) => ({ name, source: subscription ? `订阅 ${subscription}` : '手动节点', latency }))]
    .filter(({ name }) => name && name.toLowerCase().includes(wanted))
  return [...new Set(found.map(({ source }) => source))].map((source) => ({ source, nodes: found.filter((node) => node.source === source) }))
})
</script>

<template>
  <UiSheet :open="open" label="挑选节点" @close="emit('close')">
    <form class="ed" @submit.prevent="emit('done', chosen)">
      <header class="ed-head">
        <h2>挑选节点</h2>
        <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="emit('close')"><X :size="16" aria-hidden="true" /></button>
      </header>
      <div class="ed-part">
        <label class="ui-input"><Search :size="16" aria-hidden="true" /><input v-model="query" type="search" placeholder="搜索节点" aria-label="搜索节点" autocomplete="off" :autofocus="!phone" @keydown.enter.prevent></label>
        <div class="pk">
          <section v-for="{ source, nodes } in sections" :key="source">
            <h3>{{ source }}</h3>
            <label v-for="(node, index) in nodes" :key="index" class="ui-checkbox">
              <input v-model="chosen" type="checkbox" :value="node.name"><i aria-hidden="true" /><span>{{ node.name }}</span><small>{{ node.latency }}</small>
            </label>
          </section>
          <p v-if="!sections.length" class="ed-hint">没有找到匹配的节点</p>
        </div>
      </div>
      <footer class="ed-foot">
        <span class="pk-count">已选 {{ chosen.length }} 个</span>
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--secondary" type="submit">选好了</button>
      </footer>
    </form>
  </UiSheet>
</template>
