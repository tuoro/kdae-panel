<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { TriangleAlert, X } from '@lucide/vue'
import type { RuleTest } from '../../composables/useRuleTest'
import type { APINoticeState } from '../../composables/useAPINotice'
import { clientInputVisible, type RuleTestView } from '../../utils/ruleTest'
import APINotice from '../APINotice.vue'

const props = defineProps<{
  test: RuleTest
  view: RuleTestView | null
  stale: boolean
  port: number
  api: APINoticeState
}>()
const emit = defineEmits<{ close: [] }>()
const { target, clientIp, loading, invalid, failure, run, cancel } = props.test
const { notice, enableError } = props.api
const targetInput = ref<HTMLInputElement | null>(null)
const showClient = computed(() => clientInputVisible(props.view, clientIp.value))
const showClientHint = computed(() => props.view?.kind === 'outcomes' && props.view.showClient)
const clientHint = computed(() => {
  if (props.view?.kind !== 'outcomes' || !props.view.showClient) return ''
  return props.view.clientRule ? `第 ${props.view.clientRule} 条规则按来源地址判断，填上客户端 IP 才有结果。` : '填上客户端 IP 才有结果。'
})
const showResult = computed(() => Boolean(notice.value || enableError.value || failure.value || (props.view && (props.view.kind !== 'outcomes' || props.view.rows.length > 0))))

function submit(): void {
  void run()
}
onMounted(async () => {
  await nextTick()
  if (!target.value) targetInput.value?.focus()
})
onBeforeUnmount(cancel)
</script>

<template>
  <form class="ed" novalidate @submit.prevent="submit">
    <header class="ed-head">
      <h2>规则测试</h2>
      <button class="ui-icon-btn" type="button" aria-label="关闭" title="关闭" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </header>
    <section class="ed-part">
      <div class="tr-form">
        <label class="ui-input"><input ref="targetInput" v-model="target" type="text" placeholder="域名、网址或 IP" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <button class="ui-btn ui-btn--secondary" type="submit" :disabled="loading">{{ loading ? '测试中…' : '测试' }}</button>
      </div>
      <p v-if="invalid" class="ui-field-error" role="alert">请输入域名、网址或 IP</p>
      <template v-if="showClient">
        <label class="ui-input"><input v-model="clientIp" type="text" placeholder="客户端 IP" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <p v-if="showClientHint" class="ed-hint">{{ clientHint }}</p>
      </template>
    </section>
    <section v-if="showResult" class="ed-part">
      <APINotice :api="api" />
      <p v-if="!notice && failure" class="ui-notice ui-notice--err" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>{{ failure.message }}</span>
      </p>
      <template v-else-if="!notice && view">
        <template v-if="view.kind === 'dns'">
          <p v-if="view.tone === 'error'" class="ui-notice ui-notice--err" role="alert">
            <TriangleAlert :size="16" aria-hidden="true" /><span>{{ view.text }}</span>
          </p>
          <p v-else>{{ view.text }}</p>
        </template>
        <template v-else-if="view.kind === 'conclusion'">
          <p class="tr-go">去向 <b>{{ view.go.label }}</b><span v-if="view.go.node">{{ view.go.node }}</span></p>
          <dl class="tr-facts">
            <div>
              <dt>命中</dt>
              <dd>{{ view.hit.label }}<small v-if="view.hit.detail">{{ view.hit.detail }}</small></dd>
            </div>
            <div v-if="view.parse">
              <dt>解析</dt>
              <dd>{{ view.parse.text }}<small v-if="view.parse.detail">{{ view.parse.detail }}</small></dd>
            </div>
          </dl>
          <p class="ed-hint">按 TCP {{ port }} 端口测试。<template v-if="stale">用的是 dae 正在使用的规则，还没生效的修改不算。</template></p>
        </template>
        <template v-else>
          <p v-if="view.title" class="tr-go">{{ view.title }}</p>
          <div v-if="view.rows.length" class="tr-list">
            <div v-for="(row, index) in view.rows" :key="index">
              <span>{{ row.left }}</span><b>{{ row.outbound }}</b><small>{{ row.detail }}</small>
            </div>
          </div>
          <dl v-if="view.parse" class="tr-facts">
            <div>
              <dt>解析</dt>
              <dd>{{ view.parse.text }}<small v-if="view.parse.detail">{{ view.parse.detail }}</small></dd>
            </div>
          </dl>
          <p v-if="view.rows.length" class="ed-hint">按 TCP {{ port }} 端口测试。<template v-if="stale">用的是 dae 正在使用的规则，还没生效的修改不算。</template></p>
        </template>
      </template>
    </section>
  </form>
</template>
