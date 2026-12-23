<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'
import { ArrowDownToLine, Plus, X } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiMenu from '../components/ui/UiMenu.vue'
import UiFacts, { type UiFact } from '../components/ui/UiFacts.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import SettingRow from '../components/config/SettingRow.vue'
import RuleEditor from '../components/config/RuleEditor.vue'
import SectionPlans from '../components/config/SectionPlans.vue'
import { getJSON } from '../api/client'
import type { DaeOutline } from '../types/api'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfirm } from '../composables/useConfirm'
import { useMobileViewport } from '../composables/useMobileViewport'
import { copyRule, moveRule, readSectionBody, removeLine, replaceRule, setSectionBody } from '../utils/daeconf'
import {
  addDNSRule, checkDNSRule, checkFixedDomain, checkFixedTTL, checkUpstreamName, checkUpstreamUrl,
  dnsFallbackOptions, dnsOutboundOptions, dnsRequestKinds, dnsResponseKinds, DNS_RESPONSE_PATH, DNS_REQUEST_PATH,
  DNS_SETTING_FIELDS, readDNSRules, readDNSSettings, readFixedTTLs, readUpstreams, renameUpstream, removeFixedTTL,
  removeUpstream, setDNSFallback, setDNSSetting, setFixedTTL, upstreamUsage, writeUpstream,
} from '../utils/dns'
import { describeConditions, formatOutbound, formatRule, parseOutbound, readForm, singleRule, splitValues, type ConditionKind } from '../utils/rules'

type RuleKind = 'request' | 'response'
type Editing =
  | { type: 'upstream'; original: string | null; name: string; url: string; initialName: string; initialUrl: string }
  | { type: 'rule'; kind: RuleKind; index: number | 'new' }
const draft = injectConfigDraft()
const { loading, content, document } = draft
const phone = useMobileViewport(640)
const confirm = useConfirm()
const router = useRouter()
const savedText = computed(() => document.value?.content ?? '')
const upstreams = computed(() => readUpstreams(content.value))
const upstreamNames = computed(() => [...new Set(upstreams.value.map((item) => item.name))])
const savedUpstreams = computed(() => new Set(readUpstreams(savedText.value).map((item) => `${item.name}\n${item.url}`)))
const settingConfig = computed(() => readDNSSettings(content.value))
const savedSettings = computed(() => readDNSSettings(savedText.value))
const fixedTTLs = computed(() => readFixedTTLs(content.value))
const savedTTLs = computed(() => new Map(readFixedTTLs(savedText.value).map((item) => [item.domain, item.ttl])))
const outlineReady = ref(false)
const supportedFields = ref<Set<string> | null>(null)
const outlineDefaults = ref<Map<string, string>>(new Map())
const settingFields = computed(() => [...DNS_SETTING_FIELDS.values()].filter((field) => supportedFields.value === null || supportedFields.value.has(field.key)))
const fixedSupported = computed(() => supportedFields.value === null || supportedFields.value.has('fixed_domain_ttl'))

function rowViews(kind: RuleKind) {
  const kinds = kind === 'request' ? requestKinds() : responseKinds()
  const path = kind === 'request' ? DNS_REQUEST_PATH : DNS_RESPONSE_PATH
  const current = readDNSRules(content.value, kind)
  const saved = new Set(readDNSRules(savedText.value, kind).rules.filter((rule) => !rule.isFallback).map((rule) => savedText.value.slice(rule.start, rule.end)))
  return {
    kinds, path,
    rows: current.rules.filter((rule) => !rule.isFallback).map((rule, index) => {
      const raw = content.value.slice(rule.start, rule.end)
      const form = readForm(rule, raw, kinds)
      const usable = form && !form.outbound.must && !form.outbound.mark && (kind === 'request' || form.outbound.name !== 'must_rules') && !form.conditions.some((c) => c.name === 'upstream' && !upstreamNames.value.includes(c.values[0] ?? '')) ? form : null
      const conditions = describeConditions(usable?.conditions ?? [], kinds)
      const words = [raw, ...conditions.map(({ label, value }) => `${label} ${value}`), usable ? outboundLabel(usable.outbound.name, kind) : ''].join('\n').toLowerCase()
      return { index, rule, raw, form: usable, conditions, outbound: usable?.outbound ?? null, changed: !saved.has(raw), words }
    }),
    fallback: current.fallback ? (parseOutbound(current.fallback.outbound) ?? { name: kind === 'request' ? 'asis' : 'accept', must: false, mark: '' }) : { name: kind === 'request' ? 'asis' : 'accept', must: false, mark: '' },
    savedFallback: readDNSRules(savedText.value, kind).fallback?.outbound ?? (kind === 'request' ? 'asis' : 'accept'),
  }
}
function requestKinds(): ConditionKind[] { return [...dnsRequestKinds(upstreamNames.value), ...dnsResponseKinds(upstreamNames.value).filter((kind) => kind.name === 'upstream')].filter((kind) => kind.name !== 'upstream') }
function responseKinds(): ConditionKind[] { return dnsResponseKinds(upstreamNames.value) }
const request = computed(() => rowViews('request'))
const response = computed(() => rowViews('response'))
function outboundLabel(name: string, kind: RuleKind) {
  if (name === 'asis') return '原来的服务器'
  if (name === 'accept') return '采用'
  if (name === 'reject') return '拒绝'
  return name
}
function fallbackChanged(view: ReturnType<typeof rowViews>) {
  return formatOutbound(view.fallback) !== view.savedFallback
}
const facts = computed<UiFact[]>(() => [
  { label: '上游', value: `${upstreams.value.length} 个`, lead: '上游' },
  { label: '请求规则', value: `${request.value.rows.length} 条`, lead: '请求规则' },
  { label: '应答规则', value: `${response.value.rows.length} 条`, lead: '应答规则' },
])
const editing = ref<Editing | null>(null)
const opened = ref(0)
const editor = ref<InstanceType<typeof RuleEditor>>()
const editingRule = computed(() => {
  if (editing.value?.type !== 'rule') return null
  const view = editing.value.kind === 'request' ? request.value : response.value
  return typeof editing.value.index === 'number' ? view.rows[editing.value.index] ?? null : null
})
const title = computed(() => editing.value?.type === 'upstream'
  ? (editing.value.original ? `上游 ${editing.value.original}` : '添加上游')
  : editing.value?.type === 'rule' ? (editingRule.value ? `第 ${editingRule.value.index + 1} 条规则` : '添加规则') : '')
const dirty = computed(() => editing.value?.type === 'upstream'
  ? editing.value.name.trim() !== editing.value.initialName.trim() || editing.value.url.trim() !== editing.value.initialUrl.trim()
  : Boolean(editor.value?.dirty))
watch(editing, () => window.document.querySelector('.cf-row.on')?.scrollIntoView({ block: 'nearest' }), { flush: 'post' })

async function leave(): Promise<boolean> {
  if (!editing.value || !dirty.value) return true
  return confirm.ask({ title: '放弃没填完的修改？', body: '还没点「完成」，现在离开就不会写进配置。', confirmLabel: '放弃', cancelLabel: '继续编辑', destructive: true })
}
onBeforeRouteLeave(leave)
async function edit(next: Editing | null): Promise<void> {
  const same = next && editing.value && JSON.stringify(next) === JSON.stringify(editing.value)
  if (same || (editing.value && !(await leave()))) return
  editing.value = next
  opened.value += 1
}
function forceClose(): void { editing.value = null }
async function closeEditor(): Promise<void> { if (await leave()) forceClose() }

// 上游
const upstreamError = ref('')
const upstreamNameError = ref('')
const upstreamUrlError = ref('')
const editingUsage = computed(() => editing.value?.type === 'upstream' && editing.value.original ? upstreamUsage(content.value, editing.value.original) : 0)
const upstreamMenu = computed(() => [{ value: 'delete', label: '删除', danger: true, disabled: editingUsage.value > 0 }])
function openUpstream(item?: { name: string; url: string }): void {
  upstreamError.value = ''
  upstreamNameError.value = ''
  upstreamUrlError.value = ''
  void edit({ type: 'upstream', original: item?.name ?? null, name: item?.name ?? '', url: item?.url ?? '', initialName: item?.name ?? '', initialUrl: item?.url ?? '' })
}
function saveUpstream(): void {
  const current = editing.value
  if (!current || current.type !== 'upstream') return
  const name = current.name.trim()
  const url = current.url.trim()
  upstreamNameError.value = checkUpstreamName(name) || (upstreamNames.value.includes(name) && name !== current.original ? '已经有同名的上游' : '')
  upstreamUrlError.value = checkUpstreamUrl(url)
  if (upstreamNameError.value || upstreamUrlError.value) return
  content.value = writeUpstream(content.value, current.original, name, url)
  forceClose()
}
function upstreamAction(action: string): void {
  if (action !== 'delete' || !editing.value || editing.value.type !== 'upstream' || !editing.value.original) return
  if (editingUsage.value > 0) return
  content.value = removeUpstream(content.value, editing.value.original)
  forceClose()
}

// 规则
const ruleError = ref('')
function validateRule(text: string, kind: RuleKind): string {
  const rule = singleRule(text)
  return rule ? checkDNSRule(rule, kind, upstreamNames.value) : '要正好是一条规则，写成「条件 -> 去向」'
}
const editorProps = computed(() => {
  const current = editing.value?.type === 'rule' ? editing.value : null
  if (!current) return null
  const view = current.kind === 'request' ? request.value : response.value
  const row = editingRule.value
  const outbounds = dnsOutboundOptions(upstreamNames.value, current.kind)
  return {
    title: title.value, text: row?.raw ?? '', kinds: view.kinds,
    outbounds: row?.form && row.outbound && row.outbound.name !== 'asis' && row.outbound.name !== 'reject' && row.outbound.name !== 'accept'
      ? outbounds : outbounds,
    first: row ? row.index === 0 : false, last: row ? row.index === view.rows.length - 1 : true,
    passOn: '', flags: false, hints: { asis: '设备本来要问哪个 DNS 服务器，就去问哪个。' },
    validate: (text: string) => validateRule(text, current.kind),
  }
})
function openRule(kind: RuleKind, index: number | 'new'): void { void edit({ type: 'rule', kind, index }) }
function done(text: string): void {
  const current = editing.value
  if (!current || current.type !== 'rule') return
  const adding = current.index === 'new'
  if (adding) {
    content.value = addDNSRule(content.value, current.kind, text)
    const count = readDNSRules(content.value, current.kind).rules.filter((rule) => !rule.isFallback).length
    if (phone) forceClose()
    else { editing.value = { type: 'rule', kind: current.kind, index: count - 1 }; opened.value += 1 }
  } else if (editingRule.value) {
    content.value = replaceRule(content.value, editingRule.value.rule, text)
    forceClose()
  }
}
function act(action: string): void {
  const current = editing.value
  if (!current || current.type !== 'rule') return
  const view = current.kind === 'request' ? request.value : response.value
  const row = editingRule.value
  if (row) {
    if (action === 'delete') { content.value = removeLine(content.value, row.rule.lineStart, row.rule.lineEnd); forceClose(); return }
    if (action === 'copy') { content.value = copyRule(content.value, row.rule); editing.value = { type: 'rule', kind: current.kind, index: row.index + 1 }; return }
    const to = { up: row.index - 1, down: row.index + 1, first: 0 }[action as 'up' | 'down' | 'first'] ?? view.rows.length - 1
    if (!view.rows[to]) return
    content.value = moveRule(content.value, row.rule, view.rows[to].rule)
    editing.value = { type: 'rule', kind: current.kind, index: to }
  }
}
function changeFallback(kind: RuleKind, name: string): void { content.value = setDNSFallback(content.value, kind, name) }

// 设置
function updateSetting(key: string, value: string | null): void { content.value = setDNSSetting(content.value, key, value) }
function fallbackOf(key: string): string | undefined { return outlineDefaults.value.get(key) ?? DNS_SETTING_FIELDS.get(key)?.defaultValue }
function changed(key: string): boolean { return (settingConfig.value.items.get(key)?.value ?? null) !== (savedSettings.value.items.get(key)?.value ?? null) }
function goRaw(line: number): void { void router.push({ path: '/config', hash: `#L${line}` }) }

const ttlAdding = ref(false)
const ttlDomain = ref('')
const ttlValue = ref('')
const ttlError = ref('')
function addTTL(): void {
  ttlError.value = checkFixedDomain(ttlDomain.value.trim()) || checkFixedTTL(ttlValue.value.trim())
  if (ttlError.value) return
  content.value = setFixedTTL(content.value, null, ttlDomain.value.trim(), ttlValue.value.trim())
  ttlAdding.value = false; ttlDomain.value = ''; ttlValue.value = ''
}
function updateTTL(domain: string, value: string): void {
  const reason = checkFixedTTL(value.trim(), value.trim() === '0')
  if (reason) { ttlError.value = reason; return }
  ttlError.value = ''
  content.value = setFixedTTL(content.value, domain, domain, value.trim())
}

// 方案
function replaceDNS(body: string): void {
  content.value = setSectionBody(content.value, ['dns'], body)
  forceClose()
}
async function usePlan(body: string): Promise<void> {
  if (!(await leave())) return
  if (await confirm.ask({ title: '换成这个方案？', body: '会替换现在的 DNS 设置。保存之前可以放弃修改。', confirmLabel: '替换规则' })) replaceDNS(body)
}
async function loadOutline(): Promise<void> {
  try {
    const outline = await getJSON<DaeOutline>('/api/v1/dae/outline')
    const fields = outline.structure.find((node) => node.mapping === 'dns')?.structure ?? []
    supportedFields.value = new Set(fields.map((field) => field.mapping ?? ''))
    outlineDefaults.value = new Map(fields.filter((field) => field.defaultValue !== undefined && field.defaultValue !== '').map((field) => [field.mapping ?? '', field.defaultValue!]))
  } catch {
    supportedFields.value = null
  } finally {
    outlineReady.value = true
  }
}
onMounted(() => { void loadOutline() })
</script>

<template>
  <div class="cf dns-page">
    <UiPageHeader title="DNS">
      <template v-if="!loading" #meta><UiFacts :facts="facts" /></template>
      <template v-if="!loading" #actions>
        <SectionPlans kind="dns" :body="readSectionBody(content, ['dns'])" :phone="phone" :extra="[]" @apply="usePlan" />
      </template>
    </UiPageHeader>
    <UiCard v-if="loading" flush><UiSkeleton :lines="10" label="正在读取 DNS 设置" /></UiCard>
    <div v-else class="cf-split" :class="{ open: editing && !phone }">
      <div class="cf-stack">
        <UiCard flush class="cf-card">
          <div class="cf-title"><h2>上游</h2><button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openUpstream()"><Plus :size="14" aria-hidden="true" />添加上游</button></div>
          <div class="cf-head" aria-hidden="true"><span>#</span><span>上游</span><span>使用</span></div>
          <button v-for="(item, index) in upstreams" :key="`${item.name}-${item.line}`" class="cf-row cf-up" :class="{ on: editing?.type === 'upstream' && editing.original === item.name }" type="button" @click="openUpstream(item)">
            <span class="cf-num">{{ index + 1 }}</span><b>{{ item.name }}</b><span>{{ item.url }}</span><span>{{ upstreamUsage(content, item.name) ? `用在 ${upstreamUsage(content, item.name)} 处` : '没有用到' }}</span>
          </button>
          <p v-if="!upstreams.length" class="cf-none">还没有上游</p>
        </UiCard>

        <UiCard v-for="(view, kind) in { request, response }" :key="kind" flush class="cf-card">
          <div class="cf-title">
            <h2>{{ kind === 'request' ? '请求规则' : '应答规则' }}</h2>
            <small>{{ kind === 'request' ? '收到查询时，交给哪个上游' : '拿到结果后，采用还是换个上游再查' }}</small>
            <button class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="openRule(kind as RuleKind, 'new')"><Plus :size="14" aria-hidden="true" />{{ phone ? '添加' : '添加规则' }}</button>
          </div>
          <div v-if="!phone" class="cf-head" aria-hidden="true"><span>#</span><span>条件，从上往下看，第一条符合的生效</span><span>去向</span></div>
          <div v-for="row in view.rows" :key="row.index">
            <button class="cf-row" :class="{ on: editing?.type === 'rule' && editing.kind === kind && editing.index === row.index }" type="button" @click="openRule(kind as RuleKind, row.index)">
              <span class="cf-num">{{ row.index + 1 }}</span>
              <template v-if="row.form">
                <span class="cf-main"><span class="cf-cond"><template v-for="(condition, ci) in row.conditions" :key="ci"><span v-if="ci">且 </span><span>{{ condition.label }} <b>{{ condition.value }}</b></span></template><i v-if="row.changed" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" /></span></span>
                <span class="cf-out">{{ outboundLabel(row.outbound!.name, kind as RuleKind) }}</span>
              </template>
              <code v-else class="cf-main">{{ row.raw }}</code>
            </button>
          </div>
          <p v-if="!view.rows.length" class="cf-none">还没有规则</p>
          <div class="cf-row cf-rest">
            <ArrowDownToLine :size="16" aria-hidden="true" />
            <span class="cf-main"><span><b>{{ kind === 'request' ? '其余查询' : '其余结果' }}</b><small>{{ kind === 'request' ? '上面一条都不符合的查询' : '上面一条都不符合的结果' }}</small><i v-if="fallbackChanged(view)" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" /></span></span>
            <UiSelect :model-value="view.fallback.name" :options="dnsFallbackOptions(upstreamNames, kind as RuleKind)" :label="kind === 'request' ? '其余查询去向' : '其余结果去向'" @update:model-value="changeFallback(kind as RuleKind, $event)" />
          </div>
        </UiCard>

        <UiCard flush class="cf-card">
          <div class="cf-title"><h2>缓存与监听</h2></div>
          <div v-if="!outlineReady" class="cf-none">正在读取当前 dae 支持的设置…</div>
          <div v-else class="set-p dns-settings">
            <SettingRow v-for="field in settingFields" :key="field.key" :field="field" :item="settingConfig.items.get(field.key)" :fallback="fallbackOf(field.key)" :changed="changed(field.key)" problem="" :interfaces="[]" :show-key="false" @update="(value) => updateSetting(field.key, value)" @source="goRaw" />
            <div v-if="fixedSupported" class="ui-setrow">
              <div class="ui-setrow__label"><span>固定缓存时间</span><small>给指定域名单独设置，单位是秒，不包括它的子域名。</small></div>
              <div class="ui-setrow__control">
                <div class="dns-ttl-list">
                  <div v-for="item in fixedTTLs" :key="item.domain" class="dns-ttl">
                    <b>{{ item.domain }}</b>
                    <span class="ui-input"><input :value="item.ttl" inputmode="numeric" :aria-label="`${item.domain} 的缓存秒数`" @change="updateTTL(item.domain, ($event.target as HTMLInputElement).value)"></span><small>秒</small>
                    <button class="ui-icon-btn ui-icon-btn--sm" type="button" :aria-label="`去掉 ${item.domain}`" title="去掉" @click="content = removeFixedTTL(content, item.domain)"><X :size="14" aria-hidden="true" /></button>
                  </div>
                  <button v-if="!ttlAdding" class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="ttlAdding = true; ttlError = ''"><Plus :size="14" aria-hidden="true" />添加域名</button>
                  <div v-else class="dns-ttl">
                    <span class="ui-input"><input v-model="ttlDomain" placeholder="域名" aria-label="固定缓存域名"></span>
                    <span class="ui-input"><input v-model="ttlValue" inputmode="numeric" placeholder="秒数" aria-label="固定缓存秒数"></span>
                    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="addTTL">添加</button>
                    <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="ttlAdding = false">取消</button>
                  </div>
                  <p v-if="ttlError" class="ui-field-error" role="alert">{{ ttlError }}</p>
                </div>
              </div>
            </div>
          </div>
        </UiCard>
      </div>

      <UiCard v-if="editing && !phone" flush class="cf-editor-card">
        <form v-if="editing.type === 'upstream'" class="ed" novalidate @submit.prevent="saveUpstream">
          <header class="ed-head"><h2>{{ title }}</h2><UiMenu :items="upstreamMenu" label="上游操作" @select="upstreamAction" /></header>
          <section class="ed-part">
            <label class="cf-form__field"><span>名称</span><span class="ui-input"><input v-model="editing.name" aria-label="名称" autocomplete="off" :aria-invalid="Boolean(upstreamNameError) || undefined"></span><span v-if="upstreamNameError" class="ui-field-error" role="alert">没有写进配置：{{ upstreamNameError }}</span></label>
            <label class="cf-form__field"><span>地址</span><span class="ui-input"><input v-model="editing.url" aria-label="地址" autocomplete="off" :aria-invalid="Boolean(upstreamUrlError) || undefined"></span><span v-if="upstreamUrlError" class="ui-field-error" role="alert">没有写进配置：{{ upstreamUrlError }}</span></label>
            <p class="ed-hint">例如 udp://198.51.100.1:53、https://dns.example/dns-query。支持 udp、tcp、tcp+udp、tls、quic、https、h3。</p>
            <p v-if="editingUsage > 0" class="ed-hint">还有 {{ editingUsage }} 处在用</p>
          </section>
          <footer class="ed-foot"><button class="ui-btn ui-btn--secondary" type="button" @click="closeEditor">取消</button><button class="ui-btn ui-btn--secondary" type="submit">完成</button></footer>
        </form>
        <RuleEditor v-else-if="editorProps" :key="`${opened}`" ref="editor" v-bind="editorProps" @done="done" @close="closeEditor" @action="act" />
      </UiCard>
    </div>

    <UiSheet :open="Boolean(editing) && phone" :label="title" @close="closeEditor">
      <form v-if="editing?.type === 'upstream'" class="ed" novalidate @submit.prevent="saveUpstream">
        <header class="ed-head"><h2>{{ title }}</h2><UiMenu :items="upstreamMenu" label="上游操作" @select="upstreamAction" /></header>
        <section class="ed-part">
          <label class="cf-form__field"><span>名称</span><span class="ui-input"><input v-model="editing.name" aria-label="名称" autocomplete="off"></span><span v-if="upstreamNameError" class="ui-field-error" role="alert">没有写进配置：{{ upstreamNameError }}</span></label>
          <label class="cf-form__field"><span>地址</span><span class="ui-input"><input v-model="editing.url" aria-label="地址" autocomplete="off"></span><span v-if="upstreamUrlError" class="ui-field-error" role="alert">没有写进配置：{{ upstreamUrlError }}</span></label>
          <p class="ed-hint">例如 udp://198.51.100.1:53、https://dns.example/dns-query。支持 udp、tcp、tcp+udp、tls、quic、https、h3。</p>
          <p v-if="editingUsage > 0" class="ed-hint">还有 {{ editingUsage }} 处在用</p>
        </section>
        <footer class="ed-foot"><button class="ui-btn ui-btn--secondary" type="button" @click="closeEditor">取消</button><button class="ui-btn ui-btn--secondary" type="submit">完成</button></footer>
      </form>
      <RuleEditor v-else-if="editorProps" :key="`${opened}`" ref="editor" v-bind="editorProps" @done="done" @close="closeEditor" @action="act" />
    </UiSheet>
  </div>
</template>
