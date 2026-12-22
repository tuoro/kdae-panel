<script setup lang="ts">
import { NCard, NInput, NSpace, NSpin, NTag, NText } from 'naive-ui'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { formatBytes, formatDateTime, shortHash } from '../utils/format'

const { loading, content, document, dirty } = injectConfigDraft()
</script>

<template>
  <NCard class="editor-card" content-style="padding: 0;">
    <div class="editor-meta">
      <div class="editor-path">
        <span class="status-dot" :class="{ changed: dirty }" />
        <span class="mono">{{ document?.path || '/etc/dae/config.dae' }}</span>
        <NTag v-if="dirty" size="small" type="warning" :bordered="false">未保存</NTag>
      </div>
      <NSpace size="small" wrap>
        <NText depth="3">{{ formatBytes(document?.size) }}</NText>
        <NText depth="3">权限 {{ document?.mode || '—' }}</NText>
        <NText depth="3">SHA {{ shortHash(document?.hash) }}</NText>
        <NText depth="3">{{ formatDateTime(document?.modifiedAt) }}</NText>
      </NSpace>
    </div>
    <NSpin :show="loading">
      <NInput
        v-model:value="content"
        type="textarea"
        class="config-editor"
        placeholder="global {&#10;  ...&#10;}&#10;&#10;dns {&#10;  upstream {&#10;    ...&#10;  }&#10;}&#10;&#10;routing {&#10;  fallback: direct&#10;}"
        :autosize="false"
        :rows="30"
        spellcheck="false"
      />
    </NSpin>
  </NCard>
</template>
