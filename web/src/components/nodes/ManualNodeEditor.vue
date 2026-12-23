<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Entry } from '../../utils/daeconf'
import { checkNode, parseNodeLink } from '../../utils/nodelink'
import EditForm from '../config/EditForm.vue'

const props = defineProps<{
  title: string
  entry: Entry
  others: readonly string[]
  /** 分组和 DNS 规则里用到它的地方有几处。 */
  uses: number
}>()
const emit = defineEmits<{ done: [name: string, link: string]; close: []; remove: [] }>()

const old = { name: props.entry.tag ?? '', link: props.entry.value }
const name = ref(old.name)
const link = ref(old.link)
const errors = ref({ name: '', link: '' })
const dirty = computed(() => name.value !== old.name || link.value !== old.link)
defineExpose({ dirty })

const linkName = computed(() => parseNodeLink(link.value)?.name)
const menu = computed(() => [{ value: 'delete', label: '删除', danger: true, disabled: props.uses > 0, description: props.uses ? `还有 ${props.uses} 处在用` : undefined }])

function submit(): void {
  if (!dirty.value) return emit('close')
  errors.value = checkNode(name.value, link.value, props.others, old)
  if (!errors.value.name && !errors.value.link) emit('done', name.value, link.value)
}
</script>

<template>
  <EditForm :title="title" :menu="menu" menu-label="节点操作" @done="submit" @close="emit('close')" @action="emit('remove')">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model.trim="name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.name) || undefined"></span>
      </label>
      <p v-if="errors.name" class="ui-field-error" role="alert">{{ errors.name }}</p>
      <p v-else-if="!name && linkName" class="ed-hint">现在用的是链接里的「{{ linkName }}」。</p>
      <label class="cf-form__field">
        <span>分享链接</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model.trim="link" rows="4" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.link) || undefined" /></span>
      </label>
      <p v-if="errors.link" class="ui-field-error" role="alert">{{ errors.link }}</p>
    </section>
  </EditForm>
</template>
