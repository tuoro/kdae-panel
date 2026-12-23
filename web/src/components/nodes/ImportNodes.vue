<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import UiSheet from '../ui/UiSheet.vue'
import { readSection } from '../../utils/daeconf'
import { parseGroups } from '../../utils/daeconf'
import { readGroup } from '../../utils/group'
import { importNodes, readNodeLinks } from '../../utils/nodelink'

const props = defineProps<{ open: boolean; content: string }>()
const emit = defineEmits<{ close: []; done: [text: string] }>()
const text = ref('')
const chosen = ref<string[]>([])

const eligible = computed(() => parseGroups(props.content).flatMap((group) => {
  const form = readGroup(group)
  if (!form || form.filters.length === 0) return []
  if (!/^(?:min|min_avg10|min_moving_avg|random)(?:\(|$)/.test(form.policy)) return []
  return [group.name]
}))
const existing = computed(() => readSection(props.content, 'node').entries.map((entry) => entry.value))
const parsed = computed(() => readNodeLinks(text.value, existing.value))

watch(() => props.open, (open) => {
  if (!open) return
  text.value = ''
  chosen.value = eligible.value.includes('proxy') ? ['proxy'] : eligible.value.length === 1 ? [eligible.value[0]] : []
})

function toggle(name: string): void {
  chosen.value = chosen.value.includes(name) ? chosen.value.filter((value) => value !== name) : [...chosen.value, name]
}
function submit(): void {
  if (!parsed.value.links.length) return
  emit('done', importNodes(props.content, parsed.value.links, chosen.value))
}
</script>

<template>
  <UiSheet :open="open" label="导入节点" @close="emit('close')">
    <form class="ed" @submit.prevent="submit">
      <header class="ed-head">
        <h2>导入节点</h2>
        <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="emit('close')"><X :size="16" aria-hidden="true" /></button>
      </header>
      <div class="ed-part">
        <label class="cf-form__field">
          <span>分享链接，每行一个</span>
          <span class="ui-input ui-textarea ed-raw"><textarea v-model="text" rows="6" aria-label="分享链接，每行一个" placeholder="vless://…&#10;hysteria2://…" autocapitalize="off" spellcheck="false"></textarea></span>
        </label>
        <p v-for="problem in parsed.problems" :key="problem" class="ui-field-error" role="alert">{{ problem }}</p>
        <template v-if="eligible.length">
          <span class="ui-lbl">同时加进这些分组</span>
          <div class="import-groups">
            <button v-for="name in eligible" :key="name" class="ui-chip import-chip" :class="{ on: chosen.includes(name) }" type="button" :aria-pressed="chosen.includes(name)" @click="toggle(name)">{{ name }}</button>
          </div>
        </template>
      </div>
      <footer class="ed-foot">
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--primary" type="submit" :disabled="!parsed.links.length">导入 {{ parsed.links.length }} 个节点</button>
      </footer>
    </form>
  </UiSheet>
</template>
