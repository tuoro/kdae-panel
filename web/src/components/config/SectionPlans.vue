<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ChevronDown } from '@lucide/vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSheet from '../ui/UiSheet.vue'
import { deleteJSON, getJSON, postJSON, putJSON } from '../../api/client'
import type { ConfigSectionKind, ConfigSectionVersion, ConfigSectionVersions } from '../../types/api'
import { injectConfigDraft } from '../../composables/useConfigDraft'
import { useConfirm } from '../../composables/useConfirm'
import { readSectionBody, setSectionBody } from '../../utils/daeconf'

const props = defineProps<{
  kind: ConfigSectionKind
  /** 换方案会替换掉什么，例如「3 条规则」。 */
  replaces: string
  /** 手机上收成「…」，页面自己的操作也放进来。 */
  phone: boolean
  extra?: readonly UiMenuItem[]
}>()
const emit = defineEmits<{ applied: []; extra: [value: string] }>()

const API = '/api/v1/config/section-versions'
const confirm = useConfirm()
const { content } = injectConfigDraft()
const body = computed(() => readSectionBody(content.value, props.kind))
const plans = ref<ConfigSectionVersion[]>([])
const usedID = ref('')
const error = ref('')
/** 起名框：空 id 是另存一个，不然就是改名。 */
const naming = ref<{ id: string; name: string } | null>(null)
const busy = ref(false)

// 内容一样的就是正在用的；改动以后还算刚才那个，直到换成别的
const same = computed(() => plans.value.find((plan) => plan.content === body.value))
watch(same, (plan) => { if (plan) usedID.value = plan.id })
const current = computed(() => same.value ?? plans.value.find((plan) => plan.id === usedID.value))
const changed = computed(() => Boolean(current.value) && !same.value)
const items = computed<UiMenuItem[]>(() => [
  ...(props.phone ? props.extra ?? [] : []),
  ...plans.value.map((plan) => ({ value: plan.id, label: props.phone ? `方案：${plan.name}` : plan.name, description: plan === current.value ? '正在用' : undefined })),
  { value: 'save', label: '另存为方案' },
  ...(current.value ? [
    ...(changed.value ? [{ value: 'update', label: `更新「${current.value.name}」` }] : []),
    { value: 'rename', label: '改名' },
    { value: 'delete', label: `删除「${current.value.name}」`, danger: true },
  ] : []),
])

/** 失败的原因写在按钮下面，或者起名框里。 */
async function attempt(work: () => Promise<void>): Promise<void> {
  busy.value = true
  error.value = ''
  try { await work() } catch (cause) { error.value = cause instanceof Error ? cause.message : '没有成功，请再试一次' } finally { busy.value = false }
}

async function write(id: string, name: string, content: string): Promise<void> {
  const saved = id
    ? await putJSON<ConfigSectionVersion>(`${API}/${encodeURIComponent(id)}`, { name, content })
    : await postJSON<ConfigSectionVersion>(API, { kind: props.kind, name, content })
  plans.value = id ? plans.value.map((plan) => plan.id === id ? saved : plan) : [...plans.value, saved]
  usedID.value = saved.id
}

const saveName = () => attempt(async () => {
  const { id, name } = naming.value!
  await write(id, name, id ? current.value!.content : body.value)
  naming.value = null
})

async function apply(plan: ConfigSectionVersion): Promise<void> {
  if (!(await confirm.ask({ title: '换成这个方案？', body: `会替换现在的 ${props.replaces}。保存之前可以放弃修改。`, confirmLabel: props.kind === 'dns' ? '替换设置' : '替换规则' }))) return
  content.value = setSectionBody(content.value, props.kind, plan.content)
  emit('applied')
}

async function remove({ id, name }: ConfigSectionVersion): Promise<void> {
  if (!(await confirm.ask({ title: `删除方案「${name}」？`, body: '只删除存下来的方案，配置里现在的内容不变。', confirmLabel: '删除', destructive: true }))) return
  await attempt(async () => {
    await deleteJSON<void>(`${API}/${encodeURIComponent(id)}`, {})
    plans.value = plans.value.filter((plan) => plan.id !== id)
  })
}

function select(value: string): void {
  error.value = ''
  const plan = plans.value.find(({ id }) => id === value)
  if (plan) void apply(plan)
  else if (value === 'save') naming.value = { id: '', name: '' }
  else if (value === 'rename') naming.value = { id: current.value!.id, name: current.value!.name }
  else if (value === 'update') void attempt(() => write(current.value!.id, current.value!.name, body.value))
  else if (value === 'delete') void remove(current.value!)
  else emit('extra', value)
}

onMounted(() => attempt(async () => {
  plans.value = (await getJSON<ConfigSectionVersions>(API)).versions.filter((plan) => plan.kind === props.kind)
}))
</script>

<template>
  <div class="plans">
    <UiMenu v-if="phone" :items="items" label="更多" @select="select" />
    <UiMenu v-else :items="items" :label="current ? `方案：${current.name}` : '方案'" trigger-class="ui-btn ui-btn--secondary" @select="select">
      {{ current ? `方案：${current.name}` : '方案' }}<i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="和存下来的不一样" /><ChevronDown :size="14" aria-hidden="true" />
    </UiMenu>
    <p v-if="error && !naming" class="ui-field-error" role="alert">{{ error }}</p>
    <UiSheet :open="Boolean(naming)" :label="naming?.id ? '给方案改名' : '另存为方案'" @close="naming = null">
      <form v-if="naming" class="cf-dialog" @submit.prevent="saveName">
        <header class="cf-dialog__head"><h2>{{ naming.id ? '给方案改名' : '另存为方案' }}</h2></header>
        <div class="cf-dialog__body">
          <label class="cf-form__field">
            <span>方案名称</span>
            <span class="ui-input"><input v-model.trim="naming.name" type="text" maxlength="80" placeholder="例如：家庭网络" autocomplete="off" autofocus></span>
            <span v-if="error" class="ui-field-error" role="alert">{{ error }}</span>
          </label>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" @click="naming = null">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="busy || !naming.name">保存</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
