<script setup lang="ts">
import { computed, ref } from 'vue'
import EditForm from './EditForm.vue'
import { checkUpstreamName, checkUpstreamURL } from '../../utils/dns'

const props = defineProps<{
  title: string
  /** 新加的时候两样都是空的。 */
  name: string
  url: string
  others: readonly string[]
  /** 规则里用到它的地方有几处。 */
  uses: number
}>()
const emit = defineEmits<{ done: [name: string, url: string]; close: []; remove: [] }>()

const name = ref(props.name)
const url = ref(props.url)
const errors = ref({ name: '', url: '' })
const dirty = computed(() => name.value !== props.name || url.value !== props.url)
defineExpose({ dirty })

const menu = computed(() => [{ value: 'delete', label: '删除', danger: true, disabled: props.uses > 0, description: props.uses ? `还有 ${props.uses} 处在用` : undefined }])

function submit(): void {
  if (props.url && !dirty.value) return emit('close')
  errors.value = { name: checkUpstreamName(name.value, props.others), url: checkUpstreamURL(url.value) }
  if (!errors.value.name && !errors.value.url) emit('done', name.value, url.value)
}
</script>

<template>
  <EditForm :title="title" :menu="props.url ? menu : undefined" menu-label="上游操作" @done="submit" @close="emit('close')" @action="emit('remove')">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model.trim="name" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.name) || undefined"></span>
      </label>
      <p v-if="errors.name" class="ui-field-error" role="alert">没有写进配置：{{ errors.name }}</p>
      <label class="cf-form__field">
        <span>地址</span>
        <span class="ui-input"><input v-model.trim="url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.url) || undefined"></span>
      </label>
      <p v-if="errors.url" class="ui-field-error" role="alert">没有写进配置：{{ errors.url }}</p>
      <p class="ed-hint">例如 udp://198.51.100.1:53、https://dns.example/dns-query。支持 udp、tcp、tcp+udp、tls、quic、https、h3。</p>
    </section>
  </EditForm>
</template>
