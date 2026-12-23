<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { postJSON } from '../../api/client'
import type { Entry } from '../../utils/daeconf'
import type { ManagedSubscription } from '../../types/api'
import { AGENTS, checkSubscription, readSubscription, type SubscriptionForm } from '../../utils/subscription'
import EditForm from '../config/EditForm.vue'
import UiSelect from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'

const props = defineProps<{
  title: string
  entry?: Entry | null
  managed: readonly ManagedSubscription[]
  others: readonly string[]
  managedError?: string
}>()
const emit = defineEmits<{ done: [form: SubscriptionForm, localUrl?: string, item?: ManagedSubscription]; close: []; remove: [] }>()

const empty = (): SubscriptionForm => ({ name: '', url: '', agent: '', cache: false })
const form = reactive<SubscriptionForm>(props.entry ? readSubscription(props.entry, props.managed) : empty())
const baseline = JSON.stringify({ ...form })
const dirty = computed(() => JSON.stringify({ ...form }) !== baseline)
defineExpose({ dirty })

type Method = '' | 'custom' | `agent:${string}`
const initialMethod = (): Method => !form.agent ? '' : AGENTS.some((agent) => agent.value === form.agent) ? `agent:${form.agent}` : 'custom'
const method = ref<Method>(initialMethod())
const customUA = ref(method.value === 'custom' ? form.agent : '')
const nameError = ref('')
const urlError = ref('')
const agentError = ref('')
const busy = ref('')
const menu = computed(() => props.entry ? [{ value: 'delete', label: '删除', danger: true }] : undefined)

const methods = computed(() => {
  const list = [{ value: '', label: 'dae 下载' }]
  if (!props.managedError) {
    list.push(...AGENTS.map((agent) => ({ value: `agent:${agent.value}`, label: `面板下载，UA 用 ${agent.label}` })))
    list.push({ value: 'custom', label: '面板下载，自定义 UA' })
  }
  return list
})

watch(customUA, (value) => { if (method.value === 'custom') form.agent = value })
function setMethod(next: string): void {
  method.value = next as Method
  if (next === '') form.agent = ''
  else if (next === 'custom') form.agent = customUA.value
  else form.agent = next.slice('agent:'.length)
  agentError.value = ''
}

let generation = 0
let controller: AbortController | null = null
function cancel(): void {
  generation += 1
  controller?.abort()
  controller = null
  busy.value = ''
  emit('close')
}
onBeforeUnmount(() => { generation += 1; controller?.abort() })
function action(value: string): void {
  if (value === 'remove') emit('remove')
  else if (value === 'delete') emit('remove')
}

async function submit(): Promise<void> {
  if (busy.value) return
  nameError.value = urlError.value = agentError.value = ''
  if (/^https-file:\/\//i.test(form.url.trim())) {
    form.url = form.url.trim().replace(/^https-file:\/\//i, 'https://')
    form.cache = true
  }
  const problems = checkSubscription(form, props.others)
  nameError.value = problems.name
  urlError.value = problems.url
  agentError.value = problems.agent
  if (!props.entry && form.name.trim() === '' && !nameError.value) nameError.value = '新加的订阅要有名称'
  if (nameError.value || urlError.value || agentError.value) return
  if (props.entry && !dirty.value) { emit('close'); return }
  if (form.agent === '') {
    emit('done', { ...form })
    return
  }
  const current = ++generation
  controller = new AbortController()
  busy.value = '下载中…'
  try {
    const item = await postJSON<ManagedSubscription>('/api/v1/subscriptions/managed/prepare', {
      tag: form.name, url: form.url, userAgent: form.agent,
    }, { signal: controller.signal })
    if (current !== generation) return
    emit('done', { ...form }, item.localUrl, item)
  } catch (caught) {
    if (current !== generation) return
    urlError.value = caught instanceof Error ? caught.message : '面板下载订阅失败'
  } finally {
    if (current === generation) busy.value = ''
  }
}
</script>

<template>
  <EditForm :title="title" :menu="menu" menu-label="订阅操作" :busy="busy" @done="submit" @close="cancel" @action="action">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model.trim="form.name" type="text" placeholder="例如 main_sub" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(nameError) || undefined" @input="nameError = ''"></span>
      </label>
      <p v-if="nameError" class="ui-field-error" role="alert">没有写进配置：{{ nameError }}</p>
      <label class="cf-form__field">
        <span>地址</span>
        <span class="ui-input ui-textarea"><textarea v-model="form.url" rows="3" aria-label="地址" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(urlError) || undefined" @input="urlError = ''" /></span>
      </label>
      <p v-if="urlError" class="ui-field-error" role="alert">没有写进配置：{{ urlError }}</p>
    </section>
    <section class="ed-part">
      <label class="cf-form__field">
        <span>下载方式</span>
        <UiSelect :model-value="method" :options="methods" label="下载方式" @update:model-value="setMethod" />
      </label>
      <p class="ed-hint">有的服务商按 UA 给内容。节点不全或者下载不了，换一个试试。</p>
      <template v-if="method === 'custom'">
        <label class="cf-form__field">
          <span>UA</span>
          <span class="ui-input"><input v-model="customUA" type="text" aria-label="UA" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(agentError) || undefined" @input="agentError = ''"></span>
        </label>
      </template>
      <p v-if="agentError" class="ui-field-error" role="alert">没有写进配置：{{ agentError }}</p>
      <div v-if="form.agent === ''" class="ui-setrows">
        <div class="ui-setrow ui-setrow--switch">
          <div class="ui-setrow__label"><span>缓存</span><small>下载失败时，用上次成功的内容。</small></div>
          <UiSwitch v-model="form.cache" label="缓存" />
        </div>
      </div>
    </section>
  </EditForm>
</template>
