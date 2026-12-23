<script setup lang="ts">
/* 来源仓库：tuoro/kixdns-panel（web/src/components/AuthForm.vue），提交 66fdda7458b4fcde218b30e7eae205a148c84d82；GPL-3.0。
   外观与组件沿用上游设计规范；原生表单与校验、初始化链接、redirect、HTTPS 提示按 kdae-panel 的规则实现。 */
import { Clock, Eye, EyeOff, ShieldCheck, TriangleAlert } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import BrandMark from './BrandMark.vue'

type FieldName = 'username' | 'password' | 'confirmPassword'
interface FieldDef {
  key: FieldName
  label: string
  type: 'text' | 'password'
  autocomplete: string
  placeholder?: string
  maxlength: number
  autofocus?: boolean
}

const props = defineProps<{ mode: 'login' | 'setup' }>()
const isSetup = computed(() => props.mode === 'setup')
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(false)
const visible = ref(false)
const serverError = ref('')
const model = reactive({ username: isSetup.value ? 'admin' : '', password: '', confirmPassword: '' })
const fieldErrors = reactive<Record<FieldName, string>>({ username: '', password: '', confirmPassword: '' })
const bootstrapToken = new URLSearchParams(window.location.hash.slice(1)).get('bootstrap')
const authorizing = ref(Boolean(bootstrapToken))
const authorizationError = ref('')
const setupReady = computed(() => !auth.bootstrapRequired || auth.bootstrapAuthorized)
const fields = computed<FieldDef[]>(() => {
  const items: FieldDef[] = [
    { key: 'username', label: isSetup.value ? '管理员用户名' : '用户名', type: 'text', autocomplete: 'username', maxlength: isSetup.value ? 32 : 64, autofocus: true },
    {
      key: 'password', label: '密码', type: visible.value ? 'text' : 'password',
      autocomplete: isSetup.value ? 'new-password' : 'current-password',
      placeholder: isSetup.value ? '至少 12 个字符' : '输入管理员密码', maxlength: 256,
    },
  ]
  if (isSetup.value) items.push({ key: 'confirmPassword', label: '确认密码', type: 'password', autocomplete: 'new-password', maxlength: 256 })
  return items
})

function validateField(field: FieldName): string {
  if (field === 'username') {
    if (!model.username) return '请输入用户名'
    if (isSetup.value && !/^[A-Za-z0-9_-]{3,32}$/.test(model.username)) return '只能使用 3–32 位字母、数字、下划线和连字符'
    return ''
  }
  if (field === 'password') {
    if (!model.password) return '请输入密码'
    if (isSetup.value && model.password.length < 12) return '密码至少需要 12 个字符'
    return ''
  }
  if (isSetup.value && model.password !== model.confirmPassword) return '两次输入的密码不一致'
  return ''
}

function onInput(field: FieldName): void {
  serverError.value = ''
  fieldErrors[field] = ''
  if (field === 'password' && model.confirmPassword) fieldErrors.confirmPassword = validateField('confirmPassword')
}

function onBlur(field: FieldName): void {
  if (field === 'username') model.username = model.username.trim()
  fieldErrors[field] = validateField(field)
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
  serverError.value = ''
  model.username = model.username.trim()
  fields.value.forEach((field) => { fieldErrors[field.key] = validateField(field.key) })
  if (fields.value.some((field) => fieldErrors[field.key])) return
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
    serverError.value = caught instanceof Error ? caught.message : isSetup.value ? '初始化失败' : '登录失败'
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
        <p class="ui-notice" role="note">
          <TriangleAlert :size="16" aria-hidden="true" />
          <span>首次初始化建议在本机完成；公开到网络前请先配置 HTTPS 与安全 Cookie。</span>
        </p>
        <p v-if="authorizing" class="ui-notice ui-notice--off" role="status">
          <Clock :size="16" aria-hidden="true" /><span>正在验证一次性初始化链接…</span>
        </p>
        <p v-else-if="authorizationError" class="ui-notice ui-notice--err" role="alert">
          <TriangleAlert :size="16" aria-hidden="true" />
          <span>{{ authorizationError }}，请从服务日志重新打开初始化链接。</span>
        </p>
        <p v-else-if="!setupReady" class="ui-notice ui-notice--off" role="status">
          <Clock :size="16" aria-hidden="true" /><span>请从面板服务日志打开一次性初始化链接。</span>
        </p>
      </template>

      <p v-else-if="auth.expired" class="ui-notice" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>登录已过期，请重新登录。</span>
      </p>

      <form v-if="!isSetup || setupReady" class="auth-form" novalidate @submit.prevent="submit">
        <div v-for="field in fields" :key="field.key" class="auth-field">
          <label :for="`auth-${field.key}`">{{ field.label }}</label>
          <div class="ui-input">
            <input
              :id="`auth-${field.key}`"
              v-model="model[field.key]"
              :name="field.key"
              :type="field.type"
              :autocomplete="field.autocomplete"
              :placeholder="field.placeholder"
              :maxlength="field.maxlength"
              :autofocus="field.autofocus"
              :aria-invalid="fieldErrors[field.key] ? 'true' : undefined"
              :aria-describedby="fieldErrors[field.key] ? `auth-${field.key}-error` : undefined"
              @input="onInput(field.key)"
              @blur="onBlur(field.key)"
            />
            <button
              v-if="field.key === 'password'"
              class="ui-input__affix"
              type="button"
              :title="visible ? '隐藏密码' : '显示密码'"
              :aria-label="visible ? '隐藏密码' : '显示密码'"
              :aria-pressed="visible"
              @mousedown.prevent
              @click="visible = !visible"
            >
              <EyeOff v-if="visible" :size="16" aria-hidden="true" />
              <Eye v-else :size="16" aria-hidden="true" />
            </button>
          </div>
          <p v-if="fieldErrors[field.key]" :id="`auth-${field.key}-error`" class="ui-field-error" role="alert">{{ fieldErrors[field.key] }}</p>
        </div>

        <p v-if="serverError" class="ui-notice ui-notice--err" role="alert">
          <TriangleAlert :size="16" aria-hidden="true" /><span>{{ serverError }}</span>
        </p>
        <button class="ui-btn ui-btn--primary auth-submit" type="submit" :disabled="loading" :aria-busy="loading">
          <span v-if="loading" class="ui-spin" aria-hidden="true"></span>
          <span>{{ loading ? (isSetup ? '正在创建' : '正在验证') : isSetup ? '完成初始化' : '登录' }}</span>
        </button>
      </form>

      <div class="auth-security">
        <ShieldCheck :size="14" aria-hidden="true" />
        <span>密码不以明文保存，登录状态只留在这个<span class="nowrap">浏览器里。</span></span>
      </div>
    </section>
  </main>
</template>
