<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { APIError } from '../../api/client'
import { useAuthStore } from '../../stores/auth'
import UiPassword from '../ui/UiPassword.vue'
import UiSheet from '../ui/UiSheet.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; done: [] }>()
const auth = useAuthStore()

const FIELDS = [
  { key: 'current', label: '当前密码', autocomplete: 'current-password' },
  { key: 'next', label: '新密码', autocomplete: 'new-password', placeholder: '至少 12 个字符' },
  { key: 'again', label: '确认新密码', autocomplete: 'new-password' },
] as const
type Form = Record<typeof FIELDS[number]['key'], string>
const empty = (): Form => ({ current: '', next: '', again: '' })
const form = reactive(empty())
const errors = ref(empty())
const failed = ref('')
const saving = ref(false)
// 填过的不留到下一次。
watch(() => props.open, () => { Object.assign(form, empty()); errors.value = empty(); failed.value = '' })

async function submit(): Promise<void> {
  failed.value = ''
  errors.value = {
    current: form.current ? '' : '请输入当前密码',
    next: form.next.length < 12 ? '至少 12 个字符' : '',
    again: form.again === form.next ? '' : '两次输入的不一样',
  }
  if (Object.values(errors.value).some(Boolean)) return
  saving.value = true
  try {
    await auth.changePassword(form.current, form.next)
    emit('done')
  } catch (error) {
    if (error instanceof APIError && error.code === 'invalid_credentials') errors.value.current = '当前密码不正确'
    else failed.value = (error as Error).message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiSheet :open="open" label="修改密码" @close="emit('close')">
    <form class="cf-dialog sys-dialog" novalidate @submit.prevent="submit">
      <header class="cf-dialog__head"><h2>修改密码</h2></header>
      <div class="cf-dialog__body">
        <template v-for="field in FIELDS" :key="field.key">
          <label class="cf-form__field">
            <span>{{ field.label }}</span>
            <UiPassword
              v-model="form[field.key]" :autocomplete="field.autocomplete" :placeholder="'placeholder' in field ? field.placeholder : undefined"
              maxlength="256" :aria-invalid="Boolean(errors[field.key]) || undefined" @input="errors[field.key] = ''"
            />
          </label>
          <p v-if="errors[field.key]" class="ui-field-error" role="alert">{{ errors[field.key] }}</p>
        </template>
        <p v-if="failed" class="ui-field-error" role="alert">{{ failed }}</p>
      </div>
      <footer class="cf-dialog__foot">
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--primary" type="submit" :disabled="saving">修改密码</button>
      </footer>
    </form>
  </UiSheet>
</template>
