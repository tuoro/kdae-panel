<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, shallowRef } from 'vue'
import { postJSON } from '../../api/client'
import type { ManagedSubscription } from '../../types/api'
import type { Entry } from '../../utils/daeconf'
import { AGENTS, checkSubscription, joinCache, readSubscription, splitCache, type SubscriptionForm } from '../../utils/subscription'
import EditForm from '../config/EditForm.vue'
import UiSelect from '../ui/UiSelect.vue'
import UiSwitch from '../ui/UiSwitch.vue'

const props = defineProps<{
  title: string
  /** 新加的没有。 */
  entry?: Entry
  /** 面板下载的才有。 */
  source?: ManagedSubscription
  others: readonly string[]
  /** 分组和 DNS 规则里用到它的地方有几处。 */
  uses: number
  /** 读不到面板下载的订阅时，不能选面板下载。 */
  dae: boolean
}>()
const emit = defineEmits<{ done: [name: string, value: string, item?: ManagedSubscription]; close: []; remove: [] }>()

const CUSTOM = 'custom'
const METHODS = [
  { value: '', label: 'dae 下载' },
  ...AGENTS.map(({ value, label }) => ({ value, label: `面板下载，UA 用 ${label}` })),
  { value: CUSTOM, label: '面板下载，自定义 UA' },
]

const old = props.entry && readSubscription(props.entry, props.source)
const form = reactive<SubscriptionForm>({ ...(old ?? { name: '', url: '', agent: '', cache: true }) })
const method = ref(METHODS.some(({ value }) => value === form.agent) ? form.agent : CUSTOM)
const errors = ref({ name: '', url: '', agent: '' })
const original = JSON.stringify([form, method.value])
const dirty = computed(() => JSON.stringify([form, method.value]) !== original)

const request = shallowRef<AbortController>()
/** 不等下载结果了。 */
function abort(): void {
  request.value?.abort()
  request.value = undefined
}
onBeforeUnmount(abort)
defineExpose({ dirty, abort })

const menu = computed(() => [{ value: 'delete', label: '删除', danger: true, disabled: props.uses > 0, description: props.uses ? `还有 ${props.uses} 处在用` : undefined }])

function setMethod(next: string): void {
  method.value = next
  form.agent = next === CUSTOM ? '' : next
}

async function submit(): Promise<void> {
  if (props.entry && !dirty.value) return emit('close')
  form.url = form.url.trim()
  const pasted = splitCache(form.url)
  if (pasted.cache) Object.assign(form, pasted)
  errors.value = { ...checkSubscription(form, props.others, old), agent: method.value === CUSTOM && !form.agent ? 'UA 不能空' : '' }
  if (Object.values(errors.value).some(Boolean)) return
  if (!form.agent) return emit('done', form.name, joinCache(form))

  const { signal } = request.value = new AbortController()
  try {
    const item = await postJSON<ManagedSubscription>('/api/v1/subscriptions/managed/prepare', { tag: form.name, url: form.url, userAgent: form.agent }, { signal })
    if (!signal.aborted) emit('done', form.name, item.localUrl, item)
  } catch (caught) {
    if (signal.aborted) return
    errors.value.url = caught instanceof Error ? caught.message : '下载失败'
    request.value = undefined
  }
}
</script>

<template>
  <EditForm :title="title" :menu="entry ? menu : undefined" menu-label="订阅操作" :busy="request && '下载中…'" @done="submit" @close="emit('close')" @action="emit('remove')">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model.trim="form.name" type="text" placeholder="例如 main_sub" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.name) || undefined"></span>
      </label>
      <p v-if="errors.name" class="ui-field-error" role="alert">{{ errors.name }}</p>
      <label class="cf-form__field">
        <span>地址</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="form.url" rows="3" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.url) || undefined" /></span>
      </label>
      <p v-if="errors.url" class="ui-field-error" role="alert">{{ errors.url }}</p>
    </section>
    <section class="ed-part">
      <div class="cf-form__field">
        <span>下载方式</span>
        <UiSelect :model-value="method" :options="dae ? METHODS.slice(0, 1) : METHODS" label="下载方式" @update:model-value="setMethod" />
      </div>
      <template v-if="method === CUSTOM">
        <label class="cf-form__field">
          <span>UA</span>
          <span class="ui-input"><input v-model.trim="form.agent" type="text" maxlength="256" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.agent) || undefined"></span>
        </label>
        <p v-if="errors.agent" class="ui-field-error" role="alert">{{ errors.agent }}</p>
      </template>
      <p class="ed-hint">有的服务商按 UA 给内容。节点不全或者下载不了，换一个试试。</p>
      <div v-if="!method" class="ui-setrows">
        <div class="ui-setrow ui-setrow--switch">
          <div class="ui-setrow__label"><span>缓存</span><small>下载失败时，用上次成功的内容。</small></div>
          <UiSwitch v-model="form.cache" label="缓存" />
        </div>
      </div>
    </section>
  </EditForm>
</template>
