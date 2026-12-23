<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Trash2 } from '@lucide/vue'
import { deleteJSON, getJSON, putJSON } from '../../api/client'
import type { GitHubCredentialStatus } from '../../types/api'
import { useConfirm } from '../../composables/useConfirm'
import UiPassword from '../ui/UiPassword.vue'

const URL = '/api/v1/settings/github'
const route = useRoute()
const confirm = useConfirm()
const row = ref<HTMLElement>()
const status = ref<GitHubCredentialStatus>()
const token = ref('')
const busy = ref(false)
const saved = ref('')
const error = ref('')

async function run(verb: string, request: () => Promise<{ status: GitHubCredentialStatus }>, done = ''): Promise<void> {
  busy.value = true
  saved.value = error.value = ''
  try {
    status.value = (await request()).status
    token.value = ''
    saved.value = done
  } catch (caught) {
    error.value = `${verb}失败：${(caught as Error).message}`
  } finally {
    busy.value = false
  }
}
const load = () => run('读取', () => getJSON(URL))
const save = () => run('保存', () => putJSON(URL, { token: token.value }), '已保存，马上生效。')
async function clear(): Promise<void> {
  const accepted = await confirm.ask({
    title: '清除 GitHub Token？', body: '清除后 GitHub 每小时只允许 60 次请求，版本列表可能读不到。', confirmLabel: '清除', destructive: true,
  })
  if (accepted) await run('清除', () => deleteJSON(URL, {}), '已清除。')
}

onMounted(async () => {
  await load()
  // 从版本页的「填写 Token」过来，直接把光标放进去。
  if (route.hash === '#github') row.value?.querySelector('input')?.focus()
})
</script>

<template>
  <div id="github" ref="row" class="ui-setrow">
    <div class="ui-setrow__label">
      <span>GitHub Token</span>
      <small>读取版本列表和下载 kdae 时使用。不填也能用，但 GitHub 每小时只允许 60&nbsp;次请求。</small>
      <small v-if="error" class="ui-field-error" role="alert">{{ error }}</small>
      <small v-else-if="saved" role="status">{{ saved }}</small>
    </div>
    <div v-if="!status" class="ui-setrow__control">
      <button v-if="error" class="ui-btn ui-btn--secondary" type="button" @click="load">重试</button>
    </div>
    <div v-else-if="status.source === 'environment'" class="ui-setrow__control">
      <small>由环境变量 KDAE_PANEL_GITHUB_TOKEN 提供</small>
    </div>
    <form v-else class="ui-setrow__control" @submit.prevent="save">
      <UiPassword v-model="token" what="Token" aria-label="GitHub Token" autocomplete="off" :placeholder="status.configured ? '已保存，填新的可以替换' : 'github_pat_…'" />
      <button class="ui-btn ui-btn--secondary" type="submit" :disabled="busy || !token.trim()">保存</button>
      <button v-if="status.configured" class="ui-icon-btn" type="button" aria-label="清除 GitHub Token" title="清除 GitHub Token" :disabled="busy" @click="clear">
        <Trash2 :size="16" aria-hidden="true" />
      </button>
    </form>
  </div>
</template>
