<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。页头标题就是导航名，下面一行事实，右边最多一个主按钮；stack 在手机把操作换到标题下方。
defineProps<{ title: string; stack?: boolean }>()
</script>
<template>
  <header class="ui-ph" :class="{ 'ui-ph--stack': stack, 'ui-ph--actions': $slots.actions }">
    <div>
      <h1 class="ui-ph__title">{{ title }}</h1>
      <div v-if="$slots.meta" class="ui-ph__meta"><slot name="meta" /></div>
    </div>
    <div v-if="$slots.actions" class="ui-ph__actions"><slot name="actions" /></div>
  </header>
</template>
