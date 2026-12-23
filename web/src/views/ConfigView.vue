<script setup lang="ts">
import { computed } from 'vue'
import UiCard from '../components/ui/UiCard.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import RawEditor from '../components/config/RawEditor.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfigReload } from '../composables/useConfigReload'

const { loading, content, status } = injectConfigDraft()
const errorLine = computed(() => status.value.kind === 'rejected' ? status.value.line : undefined)
const reloadConfig = useConfigReload()
</script>

<template>
  <div class="cf">
    <UiCard v-if="loading" flush class="cf-card">
      <UiSkeleton :lines="10" label="正在读取配置" />
    </UiCard>
    <UiCard v-else flush class="cf-editor-card">
      <RawEditor v-model="content" aria-label="配置原文" :error-line="errorLine" />
    </UiCard>
    <Teleport defer to="#config-file-actions">
      <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" @click="reloadConfig">重新读取</button>
    </Teleport>
  </div>
</template>
