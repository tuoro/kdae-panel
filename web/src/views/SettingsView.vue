<script setup lang="ts">
import { computed, ref } from 'vue'
import { RefreshCw } from '@lucide/vue'
import type { PanelUpdateStatus } from '../types/api'
import { useAuthStore } from '../stores/auth'
import GitHubToken from '../components/settings/GitHubToken.vue'
import PasswordSheet from '../components/settings/PasswordSheet.vue'
import UiBusy from '../components/ui/UiBusy.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import { injectPanelUpdate } from '../composables/usePanelUpdate'
import { formatRecentTime } from '../utils/format'
import { panelReleaseUrl } from '../utils/panelUpdate'

const CHANNELS = [{ value: 'stable', label: '正式版' }, { value: 'preview', label: '预发布版' }]

const auth = useAuthStore()
const { payload, reading, channelError, step, view, failure, check, setChannel, update } = injectPanelUpdate()
const current = computed(() => payload.value?.check.current ?? '—')
const username = computed(() => auth.user?.username ?? '—')
const facts = computed<UiFact[]>(() => [
  { label: '版本', value: current.value }, { label: '更新', value: view.value.word, dot: view.value.dot }, { label: '账户', value: username.value },
])

/** 更新通道平时不显示，在页头的版本上点五下才出来。 */
const taps = ref(0)
const channel = computed(() => payload.value?.status?.channel ?? 'stable')
const channelShown = computed(() => taps.value >= 5 || channel.value === 'preview' || current.value.includes('-'))

const changing = ref(false)
const changed = ref(false)
function change(): void {
  changed.value = false
  changing.value = true
}
</script>

<template>
  <div class="sys">
    <UiPageHeader title="面板设置">
      <template #meta><UiFacts :facts="facts" @click="taps += 1" /></template>
      <template #actions>
        <button class="ui-btn ui-btn--secondary" type="button" aria-label="检查更新" :disabled="reading || Boolean(step)" @click="check">
          <span v-if="reading" class="ui-spin" aria-hidden="true" /><RefreshCw v-else :size="16" aria-hidden="true" /><span class="sys-action">检查更新</span>
        </button>
      </template>
    </UiPageHeader>

    <UiCard flush class="cf-card">
      <header class="cf-title"><h2>更新</h2></header>
      <div class="ui-setrows cf-settings">
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span>{{ view.title }}</span>
            <small v-for="note in view.notes" :key="note">{{ note }}</small>
          </div>
          <div class="ui-setrow__control">
            <UiBusy v-if="step" :text="step === 'downloading' ? '正在下载并校验' : '正在重启面板'" :started-at="payload?.job?.startedAt" />
            <template v-else-if="view.version">
              <button v-if="!view.blocked" class="ui-btn ui-btn--primary" type="button" @click="update">更新</button>
              <a class="ui-btn ui-btn--text" :href="panelReleaseUrl(view.version)" target="_blank" rel="noopener">发布说明</a>
              <p v-if="failure" class="ui-field-error" role="alert">更新失败：{{ failure }}</p>
            </template>
          </div>
        </div>
        <div v-if="channelShown" class="ui-setrow">
          <div class="ui-setrow__label">
            <span>更新通道</span>
            <small>预发布版用来提前试用，可能有还没测完的功能。</small>
          </div>
          <div class="ui-setrow__control">
            <UiSelect class="ui-setrow__short" :model-value="channel" :options="CHANNELS" label="更新通道" :disabled="reading || Boolean(step)" @update:model-value="setChannel($event as PanelUpdateStatus['channel'])" />
            <p v-if="channelError" class="ui-field-error" role="alert">{{ channelError }}</p>
          </div>
        </div>
        <GitHubToken />
      </div>
    </UiCard>

    <UiCard flush class="cf-card">
      <header class="cf-title"><h2>账户</h2></header>
      <div class="ui-setrows cf-settings">
        <div class="ui-setrow">
          <div class="ui-setrow__label"><span>用户名</span></div>
          <div class="ui-setrow__control">{{ username }}</div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span>密码</span>
            <small>修改后，其他设备要重新登录。</small>
          </div>
          <div class="ui-setrow__control">
            <button class="ui-btn ui-btn--secondary" type="button" @click="change">修改密码</button>
            <small v-if="changed" role="status">已修改，其他设备要重新登录。</small>
          </div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label">
            <span>登录有效期</span>
            <small>到期后要重新登录。</small>
          </div>
          <div class="ui-setrow__control">{{ formatRecentTime(auth.expiresAt) }} 到期</div>
        </div>
      </div>
    </UiCard>

    <PasswordSheet :open="changing" @close="changing = false" @done="changing = false; changed = true" />
  </div>
</template>
