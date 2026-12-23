<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { FlaskConical, ScrollText, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiChip from '../components/ui/UiChip.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiFacts from '../components/ui/UiFacts.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import PageAction from '../components/config/PageAction.vue'
import PageNotice from '../components/PageNotice.vue'
import DNSLogTable from '../components/dns/DNSLogTable.vue'
import DNSLogDetail from '../components/dns/DNSLogDetail.vue'
import DNSResolveDialog from '../components/dns/DNSResolveDialog.vue'
import { useAPINotice } from '../composables/useAPINotice'
import { useConfirm } from '../composables/useConfirm'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useDNSLog, DNS_LOG_PAGE } from '../composables/useDNSLog'
import { useDNSResolve } from '../composables/useDNSResolve'
import { useMobileViewport } from '../composables/useMobileViewport'
import { isAPINoticeProblem } from '../utils/apiNotice'
import { upstreamNames } from '../utils/dns'
import { dnsLogFacts, dnsLogFilter } from '../utils/dnsLogView'
import type { DNSRecord } from '../types/api'

interface EmptyAction { label?: string; to?: string; run?: () => unknown; busy?: boolean }

const route = useRoute()
const phone = useMobileViewport(640)
const confirm = useConfirm()
const { document: configDocument, loading } = injectConfigDraft()
const upstreams = computed(() => upstreamNames(configDocument.value?.content ?? ''))
const log = useDNSLog()
const resolve = useDNSResolve(() => upstreams.value)
const { records, waiting, loaded, failure, atTop, cacheEntries } = log
const error = computed(() => failure.value?.message ?? '')
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const mode = ref<'all' | 'failed'>('all')
const client = ref('')
const domain = ref('')
const limit = ref(DNS_LOG_PAGE)
const selected = shallowRef<DNSRecord>()
const resolveOpen = ref(false)
const cacheError = ref('')
const cacheBusy = ref(false)
const cacheDone = ref(false)
let cacheTimer: ReturnType<typeof setTimeout> | undefined

const modeItems: UiTabItem[] = [{ value: 'all', label: '全部' }, { value: 'failed', label: '失败' }]
const filtered = computed(() => dnsLogFilter(records.value, { q: query.value, failed: mode.value === 'failed' }, upstreams.value)
  .filter((record) => (!client.value || record.client === client.value) && (!domain.value || record.name === domain.value)))
const shown = computed(() => filtered.value.slice(0, limit.value))
const hasRecords = computed(() => records.value.length > 0)
const upstreamCount = computed(() => new Set(upstreams.value.values()).size)
const facts = computed(() => dnsLogFacts(records.value, cacheEntries.value))
const headerVisible = computed(() => !loading.value && loaded.value && !failure.value)

watch([query, mode, client, domain], () => { limit.value = DNS_LOG_PAGE })

const apiState = computed(() => isAPINoticeProblem(failure.value))
const api = useAPINotice(failure, () => log.poll(), {
  without: '开启 dae 的 API 后就能看到每次查询的结果。',
  unsupported: '当前 dae 不支持查询日志',
  failed: '读取查询日志失败',
  checking: '正在检查 dae 的 API…',
})
const retryAction: EmptyAction = { label: '重试', run: () => log.poll() }
const apiAction = computed<EmptyAction>(() => ({ label: api.actionLabel.value, busy: api.enabling.value, run: () => api.confirmEnable() }))
const empty = computed<({ title: string; desc?: string } & EmptyAction) | null>(() => {
  if (apiState.value) {
    const notice = api.notice.value
    const reason = notice?.reason
    if (reason === 'stopped') return { title: 'dae 没有运行', label: '去概览启动', to: '/' }
    if (reason === 'disabled') return { title: '查询日志还看不到', desc: '开启 dae 的 API 后就能看到每次查询的结果。', ...apiAction.value }
    if (reason === 'restart') return { title: '查询日志还看不到', desc: '配置里已经开启 API，重启 dae 后生效。', ...apiAction.value }
    if (reason === 'unsupported') return { title: '当前 dae 不支持查询日志' }
    if (reason === 'checking') return { title: '查询日志还看不到', desc: '正在检查 dae 的 API…' }
    return { title: '读取查询日志失败', desc: notice?.text ?? error.value, ...retryAction }
  }
  if (!loaded.value && !failure.value) return null
  if (failure.value && !records.value.length) return { title: '读取查询日志失败', desc: failure.value.message, ...retryAction }
  if (!records.value.length) return { title: '还没有 DNS 查询', desc: '设备的 DNS 查询经过 dae 时会记在这里。' }
  if (!filtered.value.length) return { title: '没有符合条件的查询', label: '清除筛选', run: clearFilters }
  return null
})

function loadMore(): void {
  if (limit.value >= filtered.value.length) return
  limit.value += DNS_LOG_PAGE
}
function showLatest(): void {
  log.applyWaiting()
}
function select(row: DNSRecord): void {
  selected.value = row
}
function closeDetail(): void {
  selected.value = undefined
}
function filterBy(patch: { client?: string; domain?: string }): void {
  if (patch.client !== undefined) client.value = patch.client
  if (patch.domain !== undefined) domain.value = patch.domain
  if (phone.value) closeDetail()
}
function clearFilters(): void {
  query.value = ''
  mode.value = 'all'
  client.value = ''
  domain.value = ''
}
function openResolve(): void {
  resolveOpen.value = true
}
function resolveRecord(record: DNSRecord): void {
  resolve.domain.value = record.name
  resolveOpen.value = true
  void resolve.run()
}
function closeResolve(): void {
  resolve.clear()
  resolveOpen.value = false
}
async function flushCache(): Promise<void> {
  const confirmed = await confirm.ask({
    title: '清空 DNS 缓存？',
    body: '之后的查询会重新问上游。设备记着的旧地址在重新查询之前，可能不会按域名规则匹配。',
    confirmLabel: '清空',
    cancelLabel: '取消',
    destructive: true,
  })
  if (!confirmed) return
  cacheError.value = ''
  cacheBusy.value = true
  try {
    await log.flushCache()
    cacheDone.value = true
    globalThis.clearTimeout(cacheTimer)
    cacheTimer = globalThis.setTimeout(() => { cacheDone.value = false }, 1600)
  } catch (reason) {
    cacheError.value = reason instanceof Error ? reason.message : '清空缓存失败'
  } finally {
    cacheBusy.value = false
  }
}
function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !globalThis.document.querySelector('dialog[open]')) closeDetail()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  log.start()
  void log.loadCache()
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  globalThis.clearTimeout(cacheTimer)
  log.stop()
  resolve.cancel()
})
</script>

<template>
    <Teleport v-if="headerVisible" defer to="#dns-facts"><UiFacts :facts="facts" /></Teleport>
    <Teleport v-if="headerVisible" defer to="#dns-actions">
      <PageAction v-if="phone" :icon="FlaskConical" label="解析测试" @click="openResolve" />
      <button class="ui-btn ui-btn--secondary" type="button" :disabled="cacheBusy" @click="flushCache">
        <span class="cn-swap" :class="{ 'is-done': cacheDone }">
          <span>{{ cacheBusy ? '清空中…' : '清空缓存' }}</span>
          <span>已清空</span>
        </span>
      </button>
      <PageAction v-if="!phone" :icon="FlaskConical" label="解析测试" @click="openResolve" />
    </Teleport>
    <PageNotice v-if="cacheError" :notice="{ tone: 'err', lines: [cacheError] }" />
    <PageNotice v-else-if="failure && !apiState" :notice="{ tone: 'err', lines: [`读取失败，当前显示上次数据：${error}`], action: '重试' }" @action="log.poll()" />
    <UiCard flush class="cn-card" :class="{ 'cn-card--empty': Boolean(empty) }">
      <template v-if="hasRecords && !apiState">
        <div class="cn-bar">
          <label class="ui-input cn-search">
            <Search :size="16" aria-hidden="true" />
            <input v-model="query" type="search" :placeholder="phone ? '搜索' : '搜索域名、客户端或结果'" aria-label="搜索查询日志" />
          </label>
          <UiTabs :model-value="mode" :items="modeItems" label="筛选查询" variant="segment" class="cn-seg" @update:model-value="mode = $event as 'all' | 'failed'" />
        </div>
        <div v-if="client || domain" class="cn-chips">
          <TransitionGroup name="cn-chip" tag="div" class="cn-chips__list">
            <UiChip v-if="client" key="client" :label="`客户端 ${client}`" remove-label="去掉客户端筛选" @remove="client = ''" />
            <UiChip v-if="domain" key="domain" :label="`域名 ${domain}`" remove-label="去掉域名筛选" @remove="domain = ''" />
          </TransitionGroup>
          <span class="cn-chips__count">{{ filtered.length }}</span>
        </div>
      </template>
      <UiSkeleton v-if="!loaded && !failure" :lines="6" label="正在读取查询日志" />
      <UiEmpty v-else-if="empty" :icon="ScrollText" :title="empty.title" :desc="empty.desc">
        <RouterLink v-if="empty.to" class="ui-btn ui-btn--secondary ui-btn--sm" :to="empty.to">{{ empty.label }}</RouterLink>
        <button v-else-if="empty.label" class="ui-btn ui-btn--secondary ui-btn--sm" type="button" :disabled="empty.busy" @click="empty.run?.()">{{ empty.busy ? '处理中…' : empty.label }}</button>
      </UiEmpty>
      <template v-else>
        <DNSLogTable
          v-model:at-top="atTop" :rows="shown" :selected-id="selected?.id" :has-new="waiting.length > 0" :new-count="waiting.length"
          :names="upstreams" @select="select" @load-more="loadMore" @show-latest="showLatest"
        />
        <DNSLogDetail
          v-if="selected && !phone" :record="selected" :names="upstreams" class="cn-pane"
          @close="closeDetail" @filter="filterBy" @resolve="resolveRecord(selected)"
        />
      </template>
    </UiCard>
    <p v-if="hasRecords && !empty" class="cn-foot">dae 只保留最近 1,024 条，重启后清空。</p>
    <UiSheet :open="phone && Boolean(selected)" label="查询详情" @close="closeDetail">
      <DNSLogDetail v-if="selected" :record="selected" :names="upstreams" @close="closeDetail" @filter="filterBy" @resolve="resolveRecord(selected)" />
    </UiSheet>
    <DNSResolveDialog :open="resolveOpen" :resolve="resolve" :upstream-count="upstreamCount" @close="closeResolve" />
</template>
