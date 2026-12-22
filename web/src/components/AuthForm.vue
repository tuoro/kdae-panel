<script setup lang="ts">
/* 来源仓库：tuoro/kixdns-panel（web/src/components/AuthForm.vue），提交 ce34de1dd82143eb81fab777a1b09a0cf4194a09；GPL-3.0。
   外观沿用 KixDNS；原生表单与校验、初始化链接、redirect、HTTPS 提示按 kdae-panel 的规则实现。 */
import { Clock, Eye, EyeOff, ShieldCheck, TriangleAlert } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandMark from './BrandMark.vue'

const props = defineProps<{ mode: 'login' | 'setup' }>()
const isSetup = computed(() => props.mode === 'setup')
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const visible = ref(false)
const error = ref('')
const model = reactive({ username: isSetup.value ? 'admin' : '', password: '', confirmPassword: '' })
const bootstrapToken = new URLSearchParams(window.location.hash.slice(1)).get('bootstrap')
const authorizing = ref(Boolean(bootstrapToken))
const authorizationError = ref('')
const setupReady = computed(() => !auth.bootstrapRequired || auth.bootstrapAuthorized)

function validate(): string {
  const username = model.username
  if (!username) return '请输入用户名'
  if (isSetup.value && !/^[A-Za-z0-9_-]{3,32}$/.test(username)) {
    return '只能使用 3–32 位字母、数字、下划线和连字符'
  }
  if (!model.password) return '请输入密码'
  if (isSetup.value && model.password.length < 12) return '密码至少需要 12 个字符'
  if (isSetup.value && model.password !== model.confirmPassword) return '两次输入的密码不一致'
  return ''
}

onMounted(async () => {
  if (!isSetup.value || !bootstrapToken) return
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  try {
    await auth.authorizeSetup(bootstrapToken)
  } catch (caught) {
    authorizationError.value = caught instanceof Error ? caught.message : '初始化链接无效或已过期'
  } finally {
    authorizing.value = false
  }
})

async function submit(): Promise<void> {
  error.value = validate()
  if (error.value) return
  loading.value = true
  try {
    if (isSetup.value) {
      await auth.setup({ username: model.username, password: model.password })
      await router.replace('/')
    } else {
      await auth.login({ username: model.username, password: model.password })
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
      await router.replace(redirect)
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : isSetup.value ? '初始化失败' : '登录失败'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="auth-page">
    <section class="auth-panel">
      <div class="auth-brand"><BrandMark /><strong>kdae</strong></div>
      <div class="auth-heading">
        <h1>{{ isSetup ? '创建管理员' : '登录面板' }}</h1>
        <p v-if="isSetup">创建唯一的本地管理员账户。完成后，初始化接口将永久关闭。</p>
      </div>

      <template v-if="isSetup">
        <p class="auth-notice" role="note">
          <TriangleAlert :size="16" aria-hidden="true" />
          <span>首次初始化建议在本机完成；公开到网络前请先配置 HTTPS 与安全 Cookie。</span>
        </p>
        <p v-if="authorizing" class="auth-notice auth-notice--info" role="status">
          <Clock :size="16" aria-hidden="true" /><span>正在验证一次性初始化链接…</span>
        </p>
        <p v-else-if="authorizationError" class="auth-notice auth-notice--error" role="alert">
          <TriangleAlert :size="16" aria-hidden="true" />
          <span>{{ authorizationError }}，请从服务日志重新打开初始化链接。</span>
        </p>
        <p v-else-if="!setupReady" class="auth-notice auth-notice--info" role="status">
          <Clock :size="16" aria-hidden="true" /><span>请从面板服务日志打开一次性初始化链接。</span>
        </p>
      </template>

      <form v-if="!isSetup || setupReady" novalidate @submit.prevent="submit">
        <label>
          {{ isSetup ? '管理员用户名' : '用户名' }}
          <input
            v-model.trim="model.username"
            name="username"
            autocomplete="username"
            :maxlength="isSetup ? 32 : 64"
            autofocus
          />
        </label>
        <label>
          密码
          <span class="password-field">
            <input
              v-model="model.password"
              name="password"
              :type="visible ? 'text' : 'password'"
              :placeholder="isSetup ? '至少 12 个字符' : '输入管理员密码'"
              :autocomplete="isSetup ? 'new-password' : 'current-password'"
              maxlength="256"
            />
            <button
              type="button"
              :title="visible ? '隐藏密码' : '显示密码'"
              :aria-label="visible ? '隐藏密码' : '显示密码'"
              @click="visible = !visible"
            >
              <EyeOff v-if="visible" :size="18" aria-hidden="true" />
              <Eye v-else :size="18" aria-hidden="true" />
            </button>
          </span>
        </label>
        <label v-if="isSetup">
          确认密码
          <input
            v-model="model.confirmPassword"
            name="confirmPassword"
            type="password"
            autocomplete="new-password"
            maxlength="256"
          />
        </label>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <button class="auth-submit" type="submit" :disabled="loading">
          {{ loading ? (isSetup ? '正在创建' : '正在验证') : isSetup ? '完成初始化' : '登录' }}
        </button>
      </form>

      <div class="auth-security">
        <ShieldCheck :size="14" aria-hidden="true" />
        <span>密码不以明文保存，登录状态只留在这个<span class="nowrap">浏览器里。</span></span>
      </div>
    </section>
  </main>
</template>
