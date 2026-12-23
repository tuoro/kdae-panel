<script setup lang="ts">
import { computed } from 'vue'
import { Info, TriangleAlert, X } from '@lucide/vue'
import type { RuleTest } from '../../composables/useRuleTest'
import type { RuleTestView } from '../../utils/ruleTest'

const props = defineProps<{
  test: RuleTest
  view: RuleTestView | null
  stale: boolean
  port: number
  notice: { text: string; action?: 'enable' | 'retry' } | null
  actionLabel: string
  enabling: boolean
  confirmEnable: () => void
}>()
const emit = defineEmits<{ close: [] }>()

const target = computed({ get: () => props.test.target.value, set: (value: string) => { props.test.target.value = value } })
const clientIp = computed({ get: () => props.test.clientIp.value, set: (value: string) => { props.test.clientIp.value = value } })
const loading = computed(() => props.test.loading.value)
const invalid = computed(() => props.test.invalid.value)
const failure = computed(() => props.test.failure.value)

function submit(): void {
  void props.test.run()
}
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
        <label class="ui-input"><input v-model="target" type="text" placeholder="域名、网址或 IP" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <button class="ui-btn ui-btn--secondary" type="submit" :disabled="loading">{{ loading ? '测试中…' : '测试' }}</button>
      </div>
      <p v-if="invalid" class="ui-field-error" role="alert">请输入域名、网址或 IP</p>
      <template v-if="view?.showClient">
        <label class="ui-input"><input v-model="clientIp" type="text" placeholder="客户端 IP" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <p v-if="view.clientRule" class="ed-hint">第 {{ view.clientRule }} 条规则按来源地址判断，填上客户端 IP 才有结果。</p>
        <p v-else class="ed-hint">填上客户端 IP 才有结果。</p>
      </template>
    </section>
    <section v-if="notice || failure || (view && (view.kind !== 'outcomes' || view.rows.length > 0))" class="ed-part">
      <div v-if="notice" class="ui-notice ui-notice--off" role="status">
        <Info :size="16" aria-hidden="true" />
        <span>{{ notice.text }}</span>
        <button v-if="notice.action === 'enable'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="enabling" @click="confirmEnable()">{{ enabling ? '处理中…' : actionLabel }}</button>
        <button v-else-if="notice.action === 'retry'" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="submit">重试</button>
      </div>
      <p v-else-if="failure" class="ui-notice ui-notice--err" role="alert">
        <TriangleAlert :size="16" aria-hidden="true" /><span>{{ failure.message }}</span>
      </p>
      <template v-else-if="view">
        <template v-if="view.kind === 'dns'">
          <p v-if="view.dnsTone === 'error'" class="ui-notice ui-notice--err" role="alert">
            <TriangleAlert :size="16" aria-hidden="true" /><span>{{ view.dnsText }}</span>
          </p>
          <p v-else>{{ view.dnsText }}</p>
        </template>
        <template v-else-if="view.kind === 'conclusion' && view.go && view.hit">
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
        </template>
        <p v-if="view.showHint" class="ed-hint">
          按 TCP {{ port }} 端口测试。<template v-if="stale">用的是 dae 正在使用的规则，还没生效的修改不算。</template>
        </p>
      </template>
    </section>
  </form>
</template>
