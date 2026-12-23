<script setup lang="ts">
import UiMenu, { type UiMenuItem } from '../ui/UiMenu.vue'

/** 编辑栏的外壳；新加的还没有可操作的东西，不给菜单。 */
withDefaults(defineProps<{
  title: string
  menu?: readonly UiMenuItem[]
  menuLabel: string
  busy?: string
  /** 提交按钮的文字；Geo 这类编辑是「保存」而不是「完成」。 */
  doneLabel?: string
}>(), { doneLabel: '完成' })
const emit = defineEmits<{ done: []; close: []; action: [action: string] }>()
</script>

<template>
  <form class="ed" novalidate @submit.prevent="emit('done')">
    <header class="ed-head">
      <h2>{{ title }}</h2>
      <UiMenu v-if="menu" :items="menu" :label="menuLabel" @select="emit('action', $event)" />
    </header>
    <slot />
    <footer class="ed-foot">
      <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
      <button class="ui-btn ui-btn--secondary" type="submit" :disabled="Boolean(busy)">{{ busy || doneLabel }}</button>
    </footer>
  </form>
</template>
