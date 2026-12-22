<script setup lang="ts">
// 来源：tuoro/kixdns-panel（66fdda7）。卡片承载一个可操作的整体；只是展示的数据用区块。卡片不嵌套。
defineProps<{ title?: string; desc?: string; flush?: boolean; stack?: boolean }>()
</script>
<template>
  <section class="ui-card" :class="{ 'ui-card--stack': stack }">
    <header v-if="title || $slots.title || $slots.actions" class="ui-card__head">
      <div>
        <h2 class="ui-card__title">{{ title }}<slot name="title" /></h2>
        <p v-if="desc" class="ui-card__desc">{{ desc }}</p>
      </div>
      <div v-if="$slots.actions" class="ui-card__actions"><slot name="actions" /></div>
    </header>
    <div :class="{ 'ui-card__body': !flush }"><slot /></div>
    <footer v-if="$slots.foot" class="ui-card__foot"><slot name="foot" /></footer>
  </section>
</template>
