<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, watch } from 'vue'
import { RouterView, onBeforeRouteLeave, useRoute } from 'vue-router'
import {
  NAlert,
  NButton,
  NDropdown,
  NIcon,
  NSpace,
  NText,
  useDialog,
  useMessage,
} from 'naive-ui'
import {
  CheckmarkCircleOutline,
  CloudUploadOutline,
  RefreshOutline,
  SaveOutline,
} from '@vicons/ionicons5'
import { configDraftKey, useConfigDraft } from '../composables/useConfigDraft'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const auth = useAuthStore()
const message = useMessage()
const dialog = useDialog()
const isRaw = computed(() => route.name === 'config')

const draft = useConfigDraft({
  success: (text) => message.success(text),
  error: (text) => message.error(text),
  missingDraft: () => {
    if (isRaw.value) message.info('入口配置尚不存在，已载入包含默认 DNS 的初始草稿')
  },
  conflict: () => {
    dialog.warning({
      title: '配置已经变化',
      content: '磁盘配置在你编辑期间被其他操作修改。请重新读取后合并变更，避免覆盖。',
      positiveText: '重新读取',
      negativeText: '保留当前编辑',
      onPositiveClick: () => draft.load(),
    })
  },
})
provide(configDraftKey, draft)

const {
  loading, validating, saving, dirty, userDirty,
  validationMessage, validationError, dnsDraftAdded, document, managedError, unparsedLines,
} = draft

const VALIDATION_OK = '当前配置已通过安装版本的 dae 校验'
const saveOverflowOptions = computed(() => [
  { label: '校验配置', key: 'validate', disabled: loading.value },
  { label: '仅保存，不重载', key: 'save', disabled: loading.value || !dirty.value },
])

function onSaveOverflow(key: string): void {
  if (key === 'validate') void draft.validate(VALIDATION_OK)
  if (key === 'save') void draft.save(false)
}

function confirmReload(): void {
  if (saving.value) return
  if (!dirty.value) {
    message.info('配置没有变化')
    return
  }
  dialog.success({
    title: '保存并无损重载',
    content: '面板将先调用 dae validate，校验通过后备份旧配置、原子替换并执行 dae reload。订阅链接也会随重载重新拉取。',
    positiveText: '保存并重载',
    negativeText: '取消',
    onPositiveClick: () => draft.save(true),
  })
}

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  if (!userDirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

watch(userDirty, (unsaved) => {
  if (unsaved) window.addEventListener('beforeunload', handleBeforeUnload)
  else window.removeEventListener('beforeunload', handleBeforeUnload)
}, { immediate: true })

onBeforeRouteLeave(async (to) => {
  // 会话过期/主动登出要能立刻去登录页，不能被在途保存或未保存确认卡住。
  if (to.name === 'login' || !auth.authenticated) return true
  if (saving.value) {
    const ok = await draft.waitForSave()
    if (!ok) return false
  }
  if (!userDirty.value) return true
  return window.confirm('当前配置尚未保存，确认离开？')
})

onMounted(() => { void draft.load() })
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
})
</script>

<template>
  <div class="page-stack" :class="isRaw ? 'config-page' : 'orchestrate-page'">
    <div class="page-toolbar">
      <div>
        <h2>{{ isRaw ? '入口配置' : '代理配置' }}</h2>
        <NText depth="3">{{ isRaw ? '磁盘文本是唯一真实来源，所有保存均由当前 dae 二进制校验' : '可视化编辑全局设置、DNS、节点、订阅、分组与路由，未涉及的配置和注释保持原样' }}</NText>
      </div>
      <NSpace v-if="isRaw" class="config-toolbar-actions">
        <NButton secondary :disabled="loading" @click="draft.load()">
          <template #icon><NIcon><RefreshOutline /></NIcon></template>重新读取
        </NButton>
        <NButton :loading="validating" :disabled="loading" @click="draft.validate(VALIDATION_OK)">
          <template #icon><NIcon><CheckmarkCircleOutline /></NIcon></template>校验
        </NButton>
        <NButton class="desktop-only" :loading="saving" :disabled="loading || !dirty" @click="draft.save(false)">
          <template #icon><NIcon><SaveOutline /></NIcon></template>仅保存
        </NButton>
        <NButton class="desktop-only" type="primary" :loading="saving" :disabled="loading || !dirty" @click="confirmReload">
          <template #icon><NIcon><CloudUploadOutline /></NIcon></template>保存并重载
        </NButton>
      </NSpace>
      <NSpace v-else class="orchestration-toolbar-actions">
        <NButton secondary :disabled="loading" @click="draft.load()">
          <template #icon><NIcon><RefreshOutline /></NIcon></template>重新读取
        </NButton>
        <!-- 一页只留一个主操作。"校验"和"仅保存"是它的变体，收进溢出菜单；
             四个并排的按钮里有两个是"保存"，用户得先分辨再选。 -->
        <NDropdown trigger="click" :options="saveOverflowOptions" @select="onSaveOverflow">
          <NButton class="desktop-only" quaternary aria-label="更多保存操作">⋯</NButton>
        </NDropdown>
        <NButton class="desktop-only" type="primary" :loading="saving" :disabled="loading || !dirty" @click="confirmReload">
          <template #icon><NIcon><CloudUploadOutline /></NIcon></template>保存并重载
        </NButton>
      </NSpace>
    </div>

    <NAlert v-if="validationMessage" type="success" closable @close="validationMessage = ''">{{ validationMessage }}</NAlert>
    <NAlert v-if="validationError" type="error" closable @close="validationError = ''"><pre class="error-detail">{{ validationError }}</pre></NAlert>
    <NAlert v-if="dnsDraftAdded" type="info" :bordered="false">
      检测到入口配置缺少 dns 节，已把默认 DNS 加入当前草稿；尚未写入磁盘，保存后才会生效。
    </NAlert>
    <NAlert v-if="managedError && !isRaw" type="warning" :bordered="false">
      读取托管订阅列表失败：{{ managedError }}。仍可在「配置文件」页编辑原文；本次保存不会改动已有托管订阅定义。
    </NAlert>
    <NAlert v-if="!isRaw && !loading && !document && !dirty" type="info" :bordered="false">
      入口配置尚不存在。在这里导入节点或添加订阅即可从零生成，保存时会自动创建配置文件。
    </NAlert>
    <NAlert v-if="!isRaw && dirty" type="warning" :bordered="false">
      有未保存的配置修改，保存并重载后才会应用到 dae。
    </NAlert>
    <NAlert v-if="!isRaw && unparsedLines > 0" type="info" :bordered="false">
      配置中有 {{ unparsedLines }} 行采用了跨行或多条目写法，未在下方列出。
      它们仍然生效，可使用对应卡片右上角的原文编辑处理。
    </NAlert>

    <RouterView />

    <div class="mobile-save-bar" aria-label="配置保存操作">
      <NButton :loading="saving" :disabled="loading || !dirty" @click="draft.save(false)">
        <template #icon><NIcon><SaveOutline /></NIcon></template>仅保存
      </NButton>
      <NButton type="primary" :loading="saving" :disabled="loading || !dirty" @click="confirmReload">
        <template #icon><NIcon><CloudUploadOutline /></NIcon></template>保存并重载
      </NButton>
    </div>
  </div>
</template>
