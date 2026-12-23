<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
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
import { lineDiff } from '../utils/lineDiff'

const route = useRoute()
const router = useRouter()
const confirm = useConfirm()
const phone = useMobileViewport(640)
const draft = useConfigDraft()
provide(configDraftKey, draft)
const {
  loading, loadError, status, document, content, dnsDraftAdded, dirty, userDirty,
  save, validate, discard, dismissSaved, waitForSave, load,
} = draft
const reloadConfig = useConfigReload(draft)

const diffOpen = ref(false)
const dock = ref<HTMLElement | null>(null)
const dockHeight = ref(0)
let dockObserver: ResizeObserver | undefined
let savedTimer: ReturnType<typeof setTimeout> | undefined

const savebarOpen = computed(() => !loadError.value && !loading.value && (dirty.value || status.value.kind !== 'idle'))
const busy = computed(() => status.value.kind === 'validating' || status.value.kind === 'saving')
const disabled = computed(() => busy.value || status.value.kind === 'saved')
const rejected = computed(() => status.value.kind === 'rejected' && Boolean(status.value.line))
const saveDisabled = computed(() => disabled.value || status.value.kind === 'rejected')
const diff = computed(() => document.value === null ? null : lineDiff(document.value.content, content.value))
const changeText = computed(() => diff.value === null ? '已修改多处' : `已修改 ${diff.value.changes} 处`)
const changeCount = computed(() => diff.value === null ? '多处修改' : `${diff.value.changes} 处修改`)

const menuItems = computed<UiMenuItem[]>(() => [
  { value: 'save', label: '仅保存', disabled: saveDisabled.value },
  ...(phone.value ? [
    { value: 'discard', label: '放弃修改', disabled: disabled.value },
    { value: 'validate', label: '校验', disabled: disabled.value },
  ] : []),
])

function runSave(apply: boolean): void {
  if (apply ? saveDisabled.value : disabled.value) return
  void save(apply)
}

function runValidate(): void {
  if (disabled.value) return
  void validate()
}

async function discardWithConfirm(): Promise<void> {
  if (disabled.value) return
  const ok = await confirm.ask({
    title: '放弃修改？',
    body: `会回到刚打开时的内容，${changeCount.value}会丢掉。`,
    confirmLabel: '放弃修改',
    cancelLabel: '继续编辑',
    destructive: true,
  })
  if (ok) discard()
}

function onMenu(value: string): void {
  if (value === 'save') runSave(false)
  else if (value === 'discard') void discardWithConfirm()
  else if (value === 'validate') runValidate()
}

async function reloadFromConflict(): Promise<void> {
  await reloadConfig()
}

async function goToLine(line: number): Promise<void> {
  const target = `/config#L${line}`
  if (route.fullPath === target) window.dispatchEvent(new HashChangeEvent('hashchange'))
  else await router.push(target)
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  event.preventDefault()
  event.returnValue = ''
}

watch(userDirty, (unsaved) => {
  if (unsaved) window.addEventListener('beforeunload', handleBeforeUnload)
  else window.removeEventListener('beforeunload', handleBeforeUnload)
}, { immediate: true })

watch(() => status.value.kind, (kind) => {
  if (savedTimer !== undefined) {
    globalThis.clearTimeout(savedTimer)
    savedTimer = undefined
  }
  if (kind === 'saved') {
    savedTimer = globalThis.setTimeout(() => {
      savedTimer = undefined
      if (status.value.kind === 'saved') dismissSaved()
    }, 3000)
  }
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

onMounted(() => {
  void load()
  if (dock.value && typeof ResizeObserver !== 'undefined') {
    dockObserver = new ResizeObserver(() => { dockHeight.value = dock.value?.offsetHeight ?? 0 })
    dockObserver.observe(dock.value)
    dockHeight.value = dock.value.offsetHeight
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
  if (savedTimer !== undefined) globalThis.clearTimeout(savedTimer)
  dockObserver?.disconnect()
})
</script>

<template>
  <div class="cf-shell" :style="{ '--cf-savebar': `${dockHeight}px` }">
    <div v-if="loadError" class="page-stack cf-load-failed">
      <UiPageHeader :title="route.path.startsWith('/proxy') ? '代理配置' : '配置文件'" />
      <UiCard flush>
        <UiEmpty :icon="TriangleAlert" title="读取配置失败" :desc="loadError">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="load()">重试</button>
        </UiEmpty>
      </UiCard>
    </div>
    <RouterView v-else />

    <div ref="dock" class="cf-save-dock">
      <UiSaveBar :open="savebarOpen">
        <template #status>
          <template v-if="status.kind === 'validating'"><span>正在校验</span></template>
          <template v-else-if="status.kind === 'saving'"><span>正在保存</span></template>
          <template v-else-if="status.kind === 'valid'"><span>通过了 dae 的校验</span></template>
          <template v-else-if="status.kind === 'rejected'">
            <span class="cf-save-error">没有通过 dae 的校验</span>
            <span class="cf-save-reason">{{ status.line ? `第 ${status.line} 行：` : '' }}{{ status.reason }}</span>
          </template>
          <template v-else-if="status.kind === 'failed'">
            <span class="cf-save-error">没有保存成功</span>
            <span class="cf-save-reason">{{ status.reason }}</span>
          </template>
          <template v-else-if="status.kind === 'conflict'"><span class="cf-save-error">配置文件在别处改过</span></template>
          <template v-else-if="status.kind === 'saved'"><Check :size="16" aria-hidden="true" /><span>{{ status.text }}</span></template>
          <template v-else-if="!document"><span>还没有配置文件，已准备好初始内容</span></template>
          <template v-else>
            <span class="cf-save-dot" aria-hidden="true" />
            <button class="cf-save-count" type="button" @click="diffOpen = true">{{ changeText }}</button>
            <small v-if="dnsDraftAdded">配置里没有 dns，已加入默认设置</small>
          </template>
        </template>
        <template #actions>
          <template v-if="status.kind === 'saved'"></template>
          <template v-else-if="status.kind === 'conflict'">
            <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" @click="reloadFromConflict">重新读取</button>
          </template>
          <template v-else>
            <button v-if="rejected" class="ui-btn ui-btn--secondary" type="button" @click="status.kind === 'rejected' && status.line && goToLine(status.line)">去看看</button>
            <UiMenu :items="menuItems" label="更多保存操作" @select="onMenu" />
            <button v-if="!phone" class="ui-btn ui-btn--secondary" type="button" :disabled="disabled" @click="discardWithConfirm">放弃修改</button>
            <button v-if="!phone" class="ui-btn ui-btn--secondary" type="button" :disabled="disabled" @click="runValidate">校验</button>
            <button class="ui-btn ui-btn--primary cf-save-primary" type="button" :disabled="saveDisabled" title="先校验和备份，再保存并重载 dae" @click="runSave(true)">保存并重载</button>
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
        <p v-if="diff === null" class="cf-empty-copy">改动太多，没法逐行对比</p>
        <ConfigDiff v-else :lines="diff.lines" from="磁盘原文" to="当前草稿" />
      </div>
    </UiSheet>
  </div>
</template>
