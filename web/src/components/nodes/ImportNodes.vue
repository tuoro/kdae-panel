<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Plus, X } from '@lucide/vue'
import { parseGroups, readSection } from '../../utils/daeconf'
import { readGroup } from '../../utils/group'
import { importNodes, readNodeLinks } from '../../utils/nodelink'
import UiChip from '../ui/UiChip.vue'
import UiMenu from '../ui/UiMenu.vue'
import UiSheet from '../ui/UiSheet.vue'

const props = defineProps<{ open: boolean; content: string }>()
const emit = defineEmits<{ close: []; done: [content: string] }>()

const text = ref('')
const groups = ref<string[]>([])

/** 没有条件的分组本来就包含全部节点；固定用第几个的，多了节点就会换成别的。 */
const available = computed(() => parseGroups(props.content).flatMap((group) => {
  const form = readGroup(group)
  return form?.filters.length && /^(?:min|random|select$)/.test(form.policy) ? group.name : []
}))
const rest = computed(() => available.value.filter((name) => !groups.value.includes(name)))
const found = computed(() => readNodeLinks(text.value, readSection(props.content, 'node').entries.map(({ value }) => value)))

watch(() => props.open, (open) => {
  if (!open) return
  text.value = ''
  groups.value = available.value.length === 1 ? available.value : available.value.filter((name) => name === 'proxy')
})
</script>

<template>
  <UiSheet :open="open" label="导入节点" @close="emit('close')">
    <form class="ed" @submit.prevent="emit('done', importNodes(content, found.links, groups))">
      <header class="ed-head">
        <h2>导入节点</h2>
        <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="emit('close')"><X :size="16" aria-hidden="true" /></button>
      </header>
      <section class="ed-part">
        <label class="cf-form__field">
          <span>分享链接，每行一个</span>
          <span class="ui-input ui-textarea ed-raw"><textarea v-model="text" rows="8" autocapitalize="off" spellcheck="false" :aria-invalid="found.problems.length > 0 || undefined" /></span>
        </label>
        <p v-for="problem in found.problems" :key="problem" class="ui-field-error" role="alert">{{ problem }}</p>
        <p v-if="found.repeated" class="ed-hint">有 {{ found.repeated }} 个重复的，不会再导入。</p>
      </section>
      <section v-if="available.length" class="ed-part">
        <span class="ui-lbl">同时加进这些分组</span>
        <div class="set-chips">
          <UiChip v-for="name in groups" :key="name" :label="name" remove-label="去掉" @remove="groups = groups.filter((item) => item !== name)" />
          <UiMenu
            v-if="rest.length" :items="rest.map((name) => ({ value: name, label: name }))" label="添加分组" align="start"
            trigger-class="ui-btn ui-btn--text ui-btn--sm" @select="groups = [...groups, $event]"
          ><Plus :size="14" aria-hidden="true" />添加</UiMenu>
        </div>
      </section>
      <footer class="ed-foot">
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--primary" type="submit" :disabled="!found.links.length">{{ found.links.length ? `导入 ${found.links.length} 个节点` : '导入' }}</button>
      </footer>
    </form>
  </UiSheet>
</template>
