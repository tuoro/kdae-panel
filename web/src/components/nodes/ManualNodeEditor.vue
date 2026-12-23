<script setup lang="ts">
import { computed, ref } from 'vue'
import EditForm from '../config/EditForm.vue'
import type { Entry } from '../../utils/daeconf'
import { parseNodeLink } from '../../utils/nodelink'
import { checkNode } from '../../utils/nodelink'

const props = defineProps<{ title: string; entry: Entry; others: readonly string[]; uses: number }>()
const emit = defineEmits<{ done: [name: string, link: string]; close: []; remove: [] }>()

const original = props.entry
const originalName = original.tag ?? parseNodeLink(original.value)?.name ?? ''
const name = ref(original.tag ?? '')
const link = ref(original.value)
const linkName = computed(() => parseNodeLink(link.value)?.name ?? '')
const baseline = JSON.stringify({ name: name.value, link: link.value })
const dirty = computed(() => JSON.stringify({ name: name.value, link: link.value }) !== baseline)
defineExpose({ dirty })
const nameError = ref('')
const linkError = ref('')
const menu = computed(() => [{
  value: 'delete', label: '删除', danger: true, disabled: props.uses > 0,
  description: props.uses > 0 ? `还有 ${props.uses} 处在用` : undefined,
}])

function submit(): void {
  nameError.value = ''
  linkError.value = ''
  const problems = checkNode({ name: name.value, link: link.value }, props.others, {
    name: originalName, link: original.value, tag: original.tag,
  })
  nameError.value = problems.name
  linkError.value = problems.link
  if (problems.name || problems.link) return
  if (!dirty.value) { emit('close'); return }
  emit('done', name.value, link.value)
}
function action(value: string): void { if (value === 'delete') emit('remove') }
</script>

<template>
  <EditForm :title="title" :menu="menu" menu-label="节点操作" @done="submit" @close="emit('close')" @action="action">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model.trim="name" type="text" placeholder="可以留空" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(nameError) || undefined" @input="nameError = ''"></span>
      </label>
      <p v-if="!name && linkName" class="ed-hint">现在用的是链接里的「{{ linkName }}」。</p>
      <p v-if="nameError" class="ui-field-error" role="alert">没有写进配置：{{ nameError }}</p>
      <label class="cf-form__field">
        <span>分享链接</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="link" rows="4" aria-label="分享链接" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(linkError) || undefined" @input="linkError = ''" /></span>
      </label>
      <p v-if="linkError" class="ui-field-error" role="alert">没有写进配置：{{ linkError }}</p>
    </section>
  </EditForm>
</template>
