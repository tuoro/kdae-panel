<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Eye, EyeOff, RefreshCw, Trash2 } from '@lucide/vue'
import { APIError, deleteJSON, getJSON, putJSON } from '../api/client'
import type { GitHubCredentialStatus } from '../types/api'
import { useAuthStore } from '../stores/auth'
import UiBusy from '../components/ui/UiBusy.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import { useConfirm } from '../composables/useConfirm'
import { injectPanelUpdate, isPrereleaseVersion, panelCheckOutcome, panelReleaseUrl, panelUpdateBlocked } from '../composables/usePanelUpdate'
import { formatDueTime, formatRecentTime } from '../utils/format'

const auth = useAuthStore()
const route = useRoute()
const confirm = useConfirm()
const panelUpdate = injectPanelUpdate()
const {
  payload: updatePayload, loading: updateLoading, loadError: updateLoadError,
  checking: updateChecking, checkError: updateCheckError, channelSaving, channelError, run: updateRun,
} = panelUpdate

const outcome = computed(() => panelCheckOutcome(updatePayload.value?.check))
const current = computed(() => updatePayload.value?.check.current || updatePayload.value?.status?.current || '')
const blocked = computed(() => outcome.value.kind === 'available' ? panelUpdateBlocked(updatePayload.value?.status) : '')
const checkedLine = computed(() => {
  const check = updatePayload.value?.check
  const kind = outcome.value.kind
  if (!check?.checkedAt || (kind !== 'available' && kind !== 'latest' && kind !== 'failed')) return ''
  return `现在是 ${check.current}，${formatRecentTime(check.checkedAt)} 检查`
})
const facts = computed<UiFact[]>(() => {
  const kind = outcome.value.kind
  const update: UiFact = updateCheckError.value || kind === 'failed'
    ? { label: '更新', value: '检查失败', dot: 'err' }
    : kind === 'available' ? { label: '更新', value: '有新版本', dot: 'warn' }
    : kind === 'latest' ? { label: '更新', value: '已是最新', dot: 'ok' }
    : kind === 'dev' ? { label: '更新', value: '开发版本', dot: 'off' }
    : kind === 'disabled' ? { label: '更新', value: '检查已关闭', dot: 'off' }
    : { label: '更新', value: '—' }
  return [{ label: '版本', value: current.value || '—' }, update, { label: '账户', value: auth.user?.username || '—' }]
})

/* 更新通道：连点当前版本号 5 次才出现 */

const channelShown = ref(false)
let channelClicks = 0
let channelTimer: ReturnType<typeof setTimeout> | undefined

function revealChannel(): void {
  if (channelShown.value) return
  channelClicks += 1
  clearTimeout(channelTimer)
  channelTimer = setTimeout(() => { channelClicks = 0 }, 3_000)
  if (channelClicks < 5) return
  clearTimeout(channelTimer)
  channelClicks = 0
  channelShown.value = true
}

function onFactsClick(event: MouseEvent): void {
  if (current.value && (event.target as HTMLElement | null)?.closest('.ui-fact')?.textContent?.includes(current.value)) revealChannel()
}

const channelVisible = computed(() => channelShown.value
  || updatePayload.value?.status?.channel === 'preview'
  || isPrereleaseVersion(updatePayload.value?.check.current))
const channelOptions = [{ value: 'stable', label: '正式版' }, { value: 'preview', label: '预发布版' }]

/* GitHub Token */

const github = ref<GitHubCredentialStatus | null>(null)
const githubLoading = ref(true)
const githubError = ref('')
const githubNotice = ref('')
const githubToken = ref('')
const githubSaving = ref(false)
const githubVisible = ref(false)
const githubInput = ref<HTMLInputElement | null>(null)
const githubRow = ref<HTMLElement | null>(null)
const githubPlaceholder = computed(() => github.value?.source === 'panel' ? '已保存，填新的可以替换' : 'github_pat_…')

function focusGithub(): void {
  if (route.hash !== '#github') return
  void nextTick(() => {
    githubRow.value?.scrollIntoView({ block: 'center' })
    githubInput.value?.focus()
  })
}

async function loadGithub(): Promise<void> {
  githubLoading.value = true
  try {
    github.value = (await getJSON<{ status: GitHubCredentialStatus }>('/api/v1/settings/github')).status
    githubError.value = ''
  } catch (error) {
    githubError.value = error instanceof Error ? error.message : '读取 GitHub API 设置失败'
  } finally {
    githubLoading.value = false
    focusGithub()
  }
}

async function saveGithub(): Promise<void> {
  githubError.value = ''
  githubNotice.value = ''
  if (!githubToken.value.trim()) {
    githubError.value = '请填写 GitHub Token'
    return
  }
  githubSaving.value = true
  try {
    github.value = (await putJSON<{ status: GitHubCredentialStatus }>('/api/v1/settings/github', { token: githubToken.value })).status
    githubToken.value = ''
    githubNotice.value = 'GitHub Token 已保存并立即生效'
  } catch (error) {
    githubError.value = error instanceof Error ? error.message : '保存 GitHub Token 失败'
  } finally {
    githubSaving.value = false
  }
}

async function clearGithub(): Promise<void> {
  const accepted = await confirm.ask({
    title: '清除 GitHub Token',
    body: '清除后将恢复匿名 API 额度；版本列表、首次安装和 kdae 构建解析可能再次受每小时 60 次限制。',
    confirmLabel: '清除',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!accepted) return
  githubError.value = ''
  githubNotice.value = ''
  githubSaving.value = true
  try {
    github.value = (await deleteJSON<{ status: GitHubCredentialStatus }>('/api/v1/settings/github', {})).status
    githubToken.value = ''
    githubNotice.value = 'GitHub Token 已清除'
  } catch (error) {
    githubError.value = error instanceof Error ? error.message : '清除 GitHub Token 失败'
  } finally {
    githubSaving.value = false
  }
}

/* 账户与密码 */

type PasswordField = 'current' | 'next' | 'confirm'
const passwordFields: { key: PasswordField; label: string; autocomplete: string; placeholder?: string }[] = [
  { key: 'current', label: '当前密码', autocomplete: 'current-password' },
  { key: 'next', label: '新密码', autocomplete: 'new-password', placeholder: '至少 12 个字符' },
  { key: 'confirm', label: '确认新密码', autocomplete: 'new-password' },
]
const passwordOpen = ref(false)
const passwordSaving = ref(false)
const passwordError = ref('')
const passwordNotice = ref('')
const passwordForm = reactive<Record<PasswordField, string>>({ current: '', next: '', confirm: '' })
const passwordErrors = reactive<Record<PasswordField, string>>({ current: '', next: '', confirm: '' })
const passwordVisible = reactive<Record<PasswordField, boolean>>({ current: false, next: false, confirm: false })
const expiryLine = computed(() => auth.expiresAt ? `${formatDueTime(auth.expiresAt)} 到期` : '—')

function resetPassword(): void {
  for (const field of passwordFields) {
    passwordForm[field.key] = ''
    passwordErrors[field.key] = ''
    passwordVisible[field.key] = false
  }
  passwordError.value = ''
}

function openPassword(): void {
  resetPassword()
  passwordOpen.value = true
}

function closePassword(): void {
  passwordOpen.value = false
  resetPassword()
}

function validatePassword(): boolean {
  passwordErrors.current = passwordForm.current ? '' : '请输入当前密码'
  passwordErrors.next = !passwordForm.next ? '请输入新密码' : passwordForm.next.length < 12 ? '新密码至少需要 12 个字符' : ''
  passwordErrors.confirm = !passwordForm.confirm ? '请再输入一次新密码'
    : passwordForm.confirm !== passwordForm.next ? '两次输入的新密码不一致' : ''
  return !passwordErrors.current && !passwordErrors.next && !passwordErrors.confirm
}

async function changePassword(): Promise<void> {
  passwordError.value = ''
  if (!validatePassword()) return
  passwordSaving.value = true
  try {
    await auth.changePassword(passwordForm.current, passwordForm.next)
    passwordOpen.value = false
    resetPassword()
    passwordNotice.value = '密码已修改，其他登录会话均已注销'
  } catch (error) {
    if (error instanceof APIError && error.code === 'invalid_credentials') passwordErrors.current = '当前密码不正确'
    else passwordError.value = error instanceof Error ? error.message : '修改密码失败'
  } finally {
    passwordSaving.value = false
  }
}

onMounted(() => {
  void loadGithub()
  focusGithub()
})
watch(() => route.hash, (hash) => { if (hash === '#github') focusGithub() })
onBeforeUnmount(() => clearTimeout(channelTimer))
</script>

<template>
  <div class="sys settings-page">
    <UiPageHeader title="面板设置">
      <template #meta><UiFacts :facts="facts" @click="onFactsClick" /></template>
      <template #actions>
        <button
          class="ui-btn ui-btn--secondary" type="button" aria-label="检查更新"
          :disabled="updateChecking || updateLoading" @click="panelUpdate.check()"
        >
          <span v-if="updateChecking" class="ui-spin" aria-hidden="true" />
          <RefreshCw v-else :size="16" aria-hidden="true" />
          <span class="sys-action">检查更新</span>
        </button>
      </template>
    </UiPageHeader>

    <UiCard flush class="cf-card sys-card">
      <header class="cf-title"><h2>更新</h2></header>
      <div class="ui-setrows cf-settings">
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span v-if="updateCheckError">检查失败：{{ updateCheckError }}</span>
            <span v-else-if="outcome.kind === 'available'">有新版本 {{ outcome.version }}</span>
            <span v-else-if="outcome.kind === 'latest'">已是最新</span>
            <span v-else-if="outcome.kind === 'failed'">检查失败：{{ outcome.reason }}</span>
            <span v-else-if="outcome.kind === 'dev'">开发版本</span>
            <span v-else-if="outcome.kind === 'disabled'">更新检查已关闭</span>
            <span v-else-if="updateLoadError">读取面板更新失败</span>
            <span v-else-if="updateLoading">正在读取版本信息</span>
            <span v-else>尚未取得版本信息</span>
            <small v-if="checkedLine" @click="revealChannel">{{ checkedLine }}</small>
            <small v-else-if="outcome.kind === 'dev'">当前版本 {{ current }} 没有可比较的版本号，不检查更新。</small>
            <small v-else-if="outcome.kind === 'disabled'">安装时的配置关掉了更新检查。</small>
            <small v-if="updateLoadError" class="ui-field-error" role="alert">{{ updateLoadError }}</small>
            <small v-if="blocked">{{ blocked }}</small>
          </div>
          <div class="ui-setrow__control">
            <UiBusy v-if="updateRun.kind === 'downloading'" text="正在下载并校验" :started-at="updatePayload?.job?.startedAt" />
            <UiBusy v-else-if="updateRun.kind === 'restarting'" text="正在重启面板" :started-at="updatePayload?.job?.startedAt" />
            <template v-else>
              <template v-if="outcome.kind === 'available'">
                <button v-if="!blocked" class="ui-btn ui-btn--primary" type="button" data-testid="panel-update" :disabled="updateChecking" @click="panelUpdate.confirmUpdate()">更新</button>
                <a class="ui-btn ui-btn--text ui-btn--sm" :href="panelReleaseUrl(outcome.version)" target="_blank" rel="noopener">发布说明</a>
              </template>
              <button v-else-if="updateLoadError" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="panelUpdate.load()">重试</button>
            </template>
            <p v-if="updateRun.kind === 'failed'" class="ui-field-error" role="alert">更新失败：{{ updateRun.reason }}</p>
            <p v-else-if="updateRun.kind === 'timeout'" class="ui-field-error" role="alert">面板没有回来，请刷新页面看看版本。</p>
          </div>
        </div>

        <div v-if="channelVisible" class="ui-setrow">
          <div class="ui-setrow__label">
            <span>更新通道</span>
            <small>预发布版用于测试候选版本，可能包含还没验证完成的功能。</small>
            <small v-if="channelError" class="ui-field-error" role="alert">{{ channelError }}</small>
          </div>
          <div class="ui-setrow__control">
            <UiSelect
              class="ui-setrow__short"
              :model-value="updatePayload?.status?.channel || 'stable'"
              :options="channelOptions"
              label="更新通道"
              :disabled="channelSaving || !updatePayload?.status"
              @update:model-value="panelUpdate.setChannel($event as 'stable' | 'preview')"
            />
          </div>
        </div>

        <div id="github" ref="githubRow" class="ui-setrow">
          <div class="ui-setrow__label">
            <span>GitHub Token</span>
            <small>读取版本列表和下载 kdae 时使用。不填也能用，但 GitHub 每小时只允许 60 次请求。</small>
            <small v-if="githubError" class="ui-field-error" role="alert">{{ githubError }}</small>
            <small v-else-if="githubNotice" role="status">{{ githubNotice }}</small>
          </div>
          <div class="ui-setrow__control">
            <small v-if="githubLoading">正在读取 GitHub 设置…</small>
            <template v-else-if="githubError && !github">
              <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="loadGithub">重试</button>
            </template>
            <small v-else-if="github?.source === 'environment'">由环境变量 KDAE_PANEL_GITHUB_TOKEN 提供</small>
            <template v-else>
              <span class="ui-input">
                <input
                  ref="githubInput" v-model="githubToken" :type="githubVisible ? 'text' : 'password'"
                  :placeholder="githubPlaceholder" autocomplete="off" aria-label="GitHub Token"
                  @keyup.enter="saveGithub"
                />
                <button
                  class="ui-input__affix" type="button"
                  :aria-label="githubVisible ? '隐藏 Token' : '显示 Token'" :aria-pressed="githubVisible"
                  @click="githubVisible = !githubVisible"
                >
                  <EyeOff v-if="githubVisible" :size="16" aria-hidden="true" /><Eye v-else :size="16" aria-hidden="true" />
                </button>
              </span>
              <button class="ui-btn ui-btn--primary" type="button" :disabled="githubSaving || !github" @click="saveGithub">保存</button>
              <button
                v-if="github?.configured" class="ui-icon-btn" type="button"
                aria-label="清除 GitHub Token" title="清除 GitHub Token" :disabled="githubSaving" @click="clearGithub"
              ><Trash2 :size="16" aria-hidden="true" /></button>
            </template>
          </div>
        </div>
      </div>
    </UiCard>

    <UiCard flush class="cf-card sys-card">
      <header class="cf-title"><h2>账户</h2></header>
      <div class="ui-setrows cf-settings">
        <div class="ui-setrow">
          <div class="ui-setrow__label"><span>用户名</span></div>
          <div class="ui-setrow__control">{{ auth.user?.username || '—' }}</div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span>密码</span>
            <small>修改后，其他设备要重新登录。</small>
            <small v-if="passwordNotice" role="status">{{ passwordNotice }}</small>
          </div>
          <div class="ui-setrow__control">
            <button class="ui-btn ui-btn--secondary" type="button" @click="openPassword">修改密码</button>
          </div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span>登录有效期</span>
            <small>到期后要重新登录。</small>
          </div>
          <div class="ui-setrow__control">{{ expiryLine }}</div>
        </div>
      </div>
    </UiCard>

    <UiSheet :open="passwordOpen" label="修改密码" @close="closePassword">
      <form class="cf-dialog" novalidate @submit.prevent="changePassword">
        <header class="cf-dialog__head"><h2>修改密码</h2></header>
        <div class="cf-dialog__body">
          <label v-for="field in passwordFields" :key="field.key" class="cf-form__field">
            <span>{{ field.label }}</span>
            <span class="ui-input">
              <input
                v-model="passwordForm[field.key]" :type="passwordVisible[field.key] ? 'text' : 'password'"
                :autocomplete="field.autocomplete" :placeholder="field.placeholder"
                :aria-invalid="passwordErrors[field.key] ? 'true' : undefined"
                @input="passwordErrors[field.key] = ''"
              />
              <button
                class="ui-input__affix" type="button"
                :aria-label="passwordVisible[field.key] ? '隐藏密码' : '显示密码'"
                :aria-pressed="passwordVisible[field.key]"
                @click="passwordVisible[field.key] = !passwordVisible[field.key]"
              >
                <EyeOff v-if="passwordVisible[field.key]" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </span>
            <p v-if="passwordErrors[field.key]" class="ui-field-error" role="alert">{{ passwordErrors[field.key] }}</p>
          </label>
          <p v-if="passwordError" class="ui-field-error" role="alert">{{ passwordError }}</p>
        </div>
        <footer class="cf-dialog__foot">
          <button class="ui-btn ui-btn--secondary" type="button" @click="closePassword">取消</button>
          <button class="ui-btn ui-btn--primary" type="submit" :disabled="passwordSaving">修改密码</button>
        </footer>
      </form>
    </UiSheet>
  </div>
</template>
