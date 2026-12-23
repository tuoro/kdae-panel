<script setup lang="ts">
import { ref, watch } from 'vue'
import UiSheet from '../ui/UiSheet.vue'

// 卸载要问两件事：配置文件和 geo 数据要不要一起删。每次打开都从「都没勾」开始。
const props = defineProps<{ open: boolean; busy: boolean }>()
const emit = defineEmits<{ close: []; confirm: [options: { purgeConfig: boolean; purgeGeo: boolean }] }>()

const purgeConfig = ref(false)
const purgeGeo = ref(false)

watch(() => props.open, (open) => {
  if (!open) return
  purgeConfig.value = false
  purgeGeo.value = false
})

function submit(): void {
  emit('confirm', { purgeConfig: purgeConfig.value, purgeGeo: purgeGeo.value })
}
</script>

<template>
  <UiSheet :open="open" label="卸载 dae" @close="emit('close')">
    <form class="cf-dialog sys-uninstall" @submit.prevent="submit">
      <header class="cf-dialog__head">
        <h2>卸载 dae</h2>
      </header>
      <div class="cf-dialog__body">
        <p class="sys-dialog-copy">dae 会停止，代理连接立即断开。卸载会删除面板管理的 dae 可执行文件、systemd 服务单元和版本记录；卸载后可以在这一页重新安装。</p>
        <div class="sys-checks">
          <label class="ui-checkbox"><input v-model="purgeConfig" type="checkbox" /><i aria-hidden="true" /><span>同时删除配置文件</span></label>
          <label class="ui-checkbox"><input v-model="purgeGeo" type="checkbox" /><i aria-hidden="true" /><span>同时删除 Geo 数据</span></label>
        </div>
        <p class="sys-dialog-note">未勾选的数据会保留。面板看不到的 /root/.local/share/dae 不会被删除。</p>
      </div>
      <footer class="cf-dialog__foot">
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="busy" @click="emit('close')">取消</button>
        <button class="ui-btn ui-btn--critical" type="submit" :disabled="busy">{{ busy ? '卸载中…' : '卸载' }}</button>
      </footer>
    </form>
  </UiSheet>
</template>
