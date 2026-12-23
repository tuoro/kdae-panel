<script setup lang="ts">
import { computed, onMounted, provide, ref, watch } from 'vue'
import { RouterView, onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { Check, TriangleAlert, X } from '@lucide/vue'
import UiSaveBar from './ui/UiSaveBar.vue'
import UiSheet from './ui/UiSheet.vue'
import UiMenu, { type UiMenuItem } from './ui/UiMenu.vue'
import UiPageHeader from './ui/UiPageHeader.vue'
import UiCard from './ui/UiCard.vue'
import UiEmpty from './ui/UiEmpty.vue'
import ConfigDiff from './config/ConfigDiff.vue'
import { configDraftKey, useConfigDraft } from '../composables/useConfigDraft'
import { useConfigReload } from '../composables/useConfigReload'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'

const route = useRoute()
const router = useRouter()
const confirm = useConfirm()
const phone = useMobileViewport(640)
const draft = useConfigDraft()
provide(configDraftKey, draft)
const {
  loading, loadError, status, document, content, dnsDraftAdded, dirty, userDirty,
  changes, diff, save, validate, discard, dismissSaved, waitForSave, load,
} = draft
const reloadConfig = useConfigReload(draft)

const diffOpen = ref(false)

// 只补了默认 dns、用户什么都没改的时候，看节点不用提醒
const quiet = computed(() => dnsDraftAdded.value && !userDirty.value && route.path.startsWith('/nodes'))
const savebarOpen = computed(() => !loadError.value && !loading.value && ((dirty.value && !quiet.value) || status.value.kind !== 'idle'))
const busy = computed(() => status.value.kind === 'validating' || status.value.kind === 'saving')
const disabled = computed(() => busy.value || status.value.kind === 'saved')
const errorLine = computed(() => status.value.kind === 'rejected' ? status.value.line : undefined)
const saveDisabled = computed(() => disabled.value || status.value.kind === 'rejected')
const isError = computed(() => status.value.kind === 'rejected' || status.value.kind === 'failed')

const menuItems = computed<UiMenuItem[]>(() => [
  { value: 'save', label: '仅保存', disabled: saveDisabled.value },
  ...(phone.value ? [
    { value: 'discard', label: '放弃修改', disabled: disabled.value },
    { value: 'validate', label: '校验', disabled: disabled.value },
  ] : []),
])

async function discardWithConfirm(): Promise<void> {
  const ok = await confirm.ask({
    title: '放弃修改？',
    body: `会回到刚打开时的内容，${changes.value}修改会丢掉。`,
    confirmLabel: '放弃修改',
    cancelLabel: '继续编辑',
    destructive: true,
  })
  if (ok) discard()
}

function onMenu(value: string): void {
  if (value === 'save') void save(false)
  else if (value === 'discard') void discardWithConfirm()
  else if (value === 'validate') void validate()
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  event.preventDefault()
  event.returnValue = ''
}

watch(userDirty, (unsaved, _, onCleanup) => {
  if (!unsaved) return
  window.addEventListener('beforeunload', handleBeforeUnload)
  onCleanup(() => window.removeEventListener('beforeunload', handleBeforeUnload))
}, { immediate: true })

watch(() => status.value.kind, (kind, _, onCleanup) => {
  if (kind !== 'saved') return
  const timer = setTimeout(dismissSaved, 3000)
  onCleanup(() => clearTimeout(timer))
})

onBeforeRouteLeave(async (to) => {
  if (to.name !== 'login' && status.value.kind === 'saving') {
    const ok = await waitForSave()
    if (!ok) return false
  }
  if (!userDirty.value) return true
  return confirm.ask({
    title: '离开配置？',
    body: '当前配置还有未保存的修改，确认离开？',
    confirmLabel: '离开',
    cancelLabel: '继续编辑',
    destructive: true,
  })
})

onMounted(() => { void load() })
</script>

<template>
  <div class="cf-shell">
    <div v-if="loadError" class="page-stack cf-load-failed">
      <UiPageHeader title="配置" />
      <UiCard flush>
        <UiEmpty :icon="TriangleAlert" title="读取配置失败" :desc="loadError">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="load()">重试</button>
        </UiEmpty>
      </UiCard>
    </div>
    <RouterView v-else />

    <div class="cf-save-dock">
      <UiSaveBar :open="savebarOpen" :stacked="isError">
        <template #status>
          <template v-if="status.kind === 'validating'"><span>正在校验</span></template>
          <template v-else-if="status.kind === 'saving'"><span>正在保存</span></template>
          <template v-else-if="status.kind === 'valid'"><span>通过了 dae 的校验</span></template>
          <template v-else-if="status.kind === 'rejected'">
            <span class="cf-save-error">没有通过校验</span>
            <span class="cf-save-reason">{{ status.line ? `第 ${status.line} 行：` : '' }}{{ status.reason }}</span>
          </template>
          <template v-else-if="status.kind === 'failed'">
            <span class="cf-save-error">{{ status.title }}</span>
            <span class="cf-save-reason">{{ status.reason }}</span>
          </template>
          <template v-else-if="status.kind === 'conflict'"><span class="cf-save-error">配置文件在别处改过</span></template>
          <template v-else-if="status.kind === 'saved'"><Check :size="16" aria-hidden="true" /><span>{{ status.text }}</span></template>
          <template v-else-if="!document"><span>还没有配置文件，已准备好初始内容</span></template>
          <template v-else>
            <span class="cf-save-dot" aria-hidden="true" />
            <button class="cf-save-count" type="button" @click="diffOpen = true">已修改 {{ changes }}</button>
            <small v-if="dnsDraftAdded">配置里没有 dns，已加入默认设置</small>
          </template>
        </template>
        <template #actions>
          <template v-if="status.kind === 'saved'"></template>
          <template v-else-if="status.kind === 'conflict'">
            <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" @click="reloadConfig">重新读取</button>
          </template>
          <template v-else>
            <button v-if="errorLine" class="ui-btn ui-btn--secondary" type="button" @click="router.push({ path: '/config', hash: `#L${errorLine}` })">去看看</button>
            <UiMenu :items="menuItems" label="更多保存操作" @select="onMenu" />
            <button v-if="!phone" class="ui-btn ui-btn--secondary" type="button" :disabled="disabled" @click="discardWithConfirm">放弃修改</button>
            <button v-if="!phone" class="ui-btn ui-btn--secondary" type="button" :disabled="disabled" @click="validate">校验</button>
            <button class="ui-btn ui-btn--primary cf-save-primary" type="button" :disabled="saveDisabled" title="先校验和备份，再保存并重载 dae" @click="save(true)">保存并重载</button>
          </template>
        </template>
      </UiSaveBar>
    </div>

    <UiSheet :open="diffOpen" label="草稿差异" @close="diffOpen = false">
      <div class="cf-dialog">
        <header class="cf-dialog__head">
          <h2>草稿差异</h2>
          <button class="ui-icon-btn" type="button" aria-label="关闭" @click="diffOpen = false"><X :size="16" aria-hidden="true" /></button>
        </header>
        <div class="cf-dialog__body">
          <p v-if="diff === null" class="cf-empty-copy">改动太多，无法逐行对比</p>
          <ConfigDiff v-else :lines="diff.lines" from="磁盘原文" to="当前草稿" />
        </div>
      </div>
    </UiSheet>
  </div>
</template>
