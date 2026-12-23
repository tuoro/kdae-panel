<script setup lang="ts">
import { reactive, watch } from 'vue'
import UiSheet from '../ui/UiSheet.vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; confirm: [options: { purgeConfig: boolean; purgeGeo: boolean }] }>()
const purge = reactive({ purgeConfig: false, purgeGeo: false })
// 上次勾过的不留到下一次。
watch(() => props.open, () => Object.assign(purge, { purgeConfig: false, purgeGeo: false }))
</script>

<template>
  <UiSheet :open="open" label="卸载 dae" @close="emit('close')">
    <form class="cf-dialog sys-uninstall" @submit.prevent="emit('confirm', { ...purge })">
      <header class="cf-dialog__head"><h2>卸载 dae</h2></header>
      <div class="cf-dialog__body">
        <p>dae 会停止，经过它的连接立即断开。可执行文件和服务会删掉，以后可以在这一页重新安装。</p>
        <label class="ui-checkbox"><input v-model="purge.purgeConfig" type="checkbox"><i aria-hidden="true" /><span>同时删除配置文件</span></label>
        <label class="ui-checkbox"><input v-model="purge.purgeGeo" type="checkbox"><i aria-hidden="true" /><span>同时删除 Geo 数据</span></label>
      </div>
      <footer class="cf-dialog__foot">
        <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--critical" type="submit">卸载</button>
      </footer>
    </form>
  </UiSheet>
</template>
