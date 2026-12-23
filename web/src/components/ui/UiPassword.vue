<script setup lang="ts">
import { ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

// 密码和 Token 的输入框，右边的眼睛切换显示；其余属性都给 input。
defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ what?: string }>(), { what: '密码' })
const value = defineModel<string>({ required: true })
const visible = ref(false)
</script>

<template>
  <span class="ui-input">
    <input v-bind="$attrs" v-model="value" :type="visible ? 'text' : 'password'">
    <button
      class="ui-input__affix" type="button" :aria-label="`${visible ? '隐藏' : '显示'}${what}`" :aria-pressed="visible"
      @mousedown.prevent @click="visible = !visible"
    >
      <component :is="visible ? EyeOff : Eye" :size="16" aria-hidden="true" />
    </button>
  </span>
</template>
