<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ChevronDown } from '@lucide/vue'
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'
import UiSheet from '../ui/UiSheet.vue'
import { deleteJSON, getJSON, postJSON, putJSON } from '../../api/client'
import type { ConfigSectionKind, ConfigSectionVersion, ConfigSectionVersions } from '../../types/api'
import { useConfirm } from '../../composables/useConfirm'
import { parseRoutingRules } from '../../utils/daeconf'

const props = withDefaults(defineProps<{
  kind: ConfigSectionKind
  body: string
  count?: number
  phone?: boolean
  extraItems?: readonly UiMenuItem[]
}>(), { phone: false, extraItems: () => [] })
const emit = defineEmits<{ apply: [body: string]; 'extra-select': [value: string] }>()

const confirm = useConfirm()
const versions = ref<ConfigSectionVersion[]>([])
const baseVersionID = ref<string | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const sheetOpen = ref(false)
const sheetMode = ref<'create' | 'rename'>('create')
const draftName = ref('')
const sheetError = ref('')

const currentPlan = computed(() => versions.value.find((version) => version.id === baseVersionID.value) ?? null)
const modified = computed(() => Boolean(currentPlan.value && currentPlan.value.content !== props.body))
const label = computed(() => currentPlan.value ? `方案：${currentPlan.value.name}` : '方案')
const ruleCount = computed(() => props.count ?? parseRoutingRules(props.body).filter((rule) => !rule.isFallback).length)

const menuItems = computed<UiMenuItem[]>(() => {
  const items: UiMenuItem[] = props.extraItems.map((item) => ({ ...item }))
  for (const version of versions.value) {
    items.push({ value: `plan:${version.id}`, label: version.name, description: version.id === baseVersionID.value ? '正在用' : undefined })
  }
  items.push({ value: 'save', label: '另存为方案' })
  if (currentPlan.value && modified.value) items.push({ value: 'update', label: `更新「${currentPlan.value.name}」` })
  if (currentPlan.value) {
    items.push({ value: 'rename', label: '改名' })
    items.push({ value: 'delete', label: `删除「${currentPlan.value.name}」`, danger: true })
  }
  return items
})

watch([() => props.body, versions], () => {
  const exact = versions.value.find((version) => version.content === props.body)
  if (exact) baseVersionID.value = exact.id
}, { immediate: true })

async function loadVersions(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    const loaded = await getJSON<ConfigSectionVersions>('/api/v1/config/section-versions')
    versions.value = loaded.versions.filter((version) => version.kind === props.kind)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '读取方案失败'
  } finally {
    loading.value = false
  }
}

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback
}

async function selectPlan(version: ConfigSectionVersion): Promise<void> {
  if (version.content === props.body) {
    baseVersionID.value = version.id
    return
  }
  const ok = await confirm.ask({
    title: '切换方案？',
    body: `会替换现在的 ${ruleCount.value} 条规则。保存之前可以放弃修改。`,
    confirmLabel: '替换规则',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!ok) return
  baseVersionID.value = version.id
  emit('apply', version.content)
}

function openSheet(mode: 'create' | 'rename'): void {
  if (mode === 'rename' && !currentPlan.value) return
  sheetMode.value = mode
  draftName.value = mode === 'rename' ? currentPlan.value?.name ?? '' : ''
  sheetError.value = ''
  sheetOpen.value = true
}

async function savePlanName(): Promise<void> {
  const name = draftName.value.trim()
  if (!name) { sheetError.value = '请填写方案名称'; return }
  if (name.length > 80) { sheetError.value = '名称最多 80 个字符'; return }
  saving.value = true
  sheetError.value = ''
  try {
    if (sheetMode.value === 'create') {
      const saved = await postJSON<ConfigSectionVersion>('/api/v1/config/section-versions', { kind: props.kind, name, content: props.body })
      versions.value.push(saved)
      baseVersionID.value = saved.id
    } else if (currentPlan.value) {
      const saved = await putJSON<ConfigSectionVersion>(`/api/v1/config/section-versions/${encodeURIComponent(currentPlan.value.id)}`, { name, content: currentPlan.value.content })
      versions.value = versions.value.map((version) => version.id === saved.id ? saved : version)
    }
    sheetOpen.value = false
  } catch (cause) {
    sheetError.value = messageOf(cause, '保存方案失败')
  } finally {
    saving.value = false
  }
}

async function updateCurrent(): Promise<void> {
  const plan = currentPlan.value
  if (!plan) return
  error.value = ''
  saving.value = true
  try {
    const saved = await putJSON<ConfigSectionVersion>(`/api/v1/config/section-versions/${encodeURIComponent(plan.id)}`, { name: plan.name, content: props.body })
    versions.value = versions.value.map((version) => version.id === saved.id ? saved : version)
    baseVersionID.value = saved.id
  } catch (cause) {
    error.value = messageOf(cause, '更新方案失败')
  } finally {
    saving.value = false
  }
}

async function deletePlan(): Promise<void> {
  const plan = currentPlan.value
  if (!plan) return
  const ok = await confirm.ask({
    title: `删除「${plan.name}」？`,
    body: '删除后无法恢复，配置里现在的规则不会删除。',
    confirmLabel: '删除',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!ok) return
  error.value = ''
  try {
    await deleteJSON<void>(`/api/v1/config/section-versions/${encodeURIComponent(plan.id)}`, {})
    versions.value = versions.value.filter((version) => version.id !== plan.id)
    baseVersionID.value = null
  } catch (cause) {
    error.value = messageOf(cause, '删除方案失败')
  }
}

function onSelect(value: string): void {
  if (value.startsWith('plan:')) {
    const plan = versions.value.find((version) => version.id === value.slice(5))
    if (plan) void selectPlan(plan)
    return
  }
  if (value === 'save') { openSheet('create'); return }
  if (value === 'update') { void updateCurrent(); return }
  if (value === 'rename') { openSheet('rename'); return }
  if (value === 'delete') { void deletePlan(); return }
  emit('extra-select', value)
}

onMounted(() => { void loadVersions() })
</script>

<template>
  <div class="plans">
    <UiMenu
      :items="menuItems" :label="phone ? '更多' : label" :trigger-class="phone ? undefined : 'ui-btn ui-btn--secondary plans-button'"
      @select="onSelect"
    >
      <template v-if="!phone" #default>
        <span>{{ label }}</span><i v-if="modified" class="ui-dot ui-dot--ink" aria-label="方案已修改" /><ChevronDown :size="14" aria-hidden="true" />
      </template>
    </UiMenu>
    <p v-if="error" class="ui-field-error plans-error" role="alert">{{ error }}</p>
    <UiSheet :open="sheetOpen" :label="sheetMode === 'create' ? '另存为方案' : '改名'" @close="sheetOpen = false">
      <form class="cf-dialog" @submit.prevent="savePlanName">
        <header class="cf-dialog__head"><h2>{{ sheetMode === 'create' ? '另存为方案' : '改名' }}</h2></header>
        <div class="cf-dialog__body cf-form">
          <label class="cf-form__field"><span>方案名称</span><span class="ui-input"><input v-model="draftName" maxlength="80" placeholder="例如：家庭网络" aria-label="方案名称" autocomplete="off"></span></label>
          <p v-if="sheetError" class="ui-field-error" role="alert">{{ sheetError }}</p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" :disabled="saving" @click="sheetOpen = false">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
