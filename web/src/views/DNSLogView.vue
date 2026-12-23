<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { ScrollText, Search } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiChip from '../components/ui/UiChip.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import PageNotice from '../components/PageNotice.vue'
import APINotice from '../components/APINotice.vue'
import DNSLogTable from '../components/dns/DNSLogTable.vue'
import DNSLogDetail from '../components/dns/DNSLogDetail.vue'
import DNSResolveDialog from '../components/dns/DNSResolveDialog.vue'
import { useAPINotice } from '../composables/useAPINotice'
import { useConfirm } from '../composables/useConfirm'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { injectDNSHeader } from '../composables/useDNSHeader'
import { useDNSLog, DNS_LOG_PAGE } from '../composables/useDNSLog'
import { useDNSResolve } from '../composables/useDNSResolve'
import { useMobileViewport } from '../composables/useMobileViewport'
import { upstreamNames } from '../utils/dns'
import { dnsLogFacts, dnsLogFilter, dnsLogPage } from '../utils/dnsLogView'
import type { DNSRecord } from '../types/api'

const route = useRoute()
const phone = useMobileViewport(640)
const confirm = useConfirm()
const { document: configDocument } = injectConfigDraft()
const header = injectDNSHeader()
const upstreams = computed(() => upstreamNames(configDocument.value?.content ?? ''))
const log = useDNSLog()
const resolve = useDNSResolve(() => upstreams.value)
const { records, waiting, hasNew, loaded, error, failure, atTop, cacheEntries } = log
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const mode = ref<'all' | 'failed'>('all')
const client = ref('')
const domain = ref('')
const limit = ref(DNS_LOG_PAGE)
const selected = shallowRef<DNSRecord>()
const resolveOpen = ref(false)
const cacheError = ref('')
let cacheTimer: ReturnType<typeof setTimeout> | undefined

const modeItems: UiTabItem[] = [{ value: 'all', label: '全部' }, { value: 'failed', label: '失败' }]
const filtered = computed(() => dnsLogFilter(records.value, { q: query.value, failed: mode.value === 'failed' }, upstreams.value)
  .filter((record) => (!client.value || record.client === client.value) && (!domain.value || record.name === domain.value)))
const shown = computed(() => dnsLogPage(filtered.value, limit.value))
const hasRecords = computed(() => records.value.length > 0)
const upstreamCount = computed(() => new Set(upstreams.value.values()).size)

watch([query, mode, client, domain], () => { limit.value = DNS_LOG_PAGE })
watchEffect(() => { header.facts.value = dnsLogFacts(records.value, cacheEntries.value) })

const apiFailureCodes = ['dae_api_disabled', 'dae_api_unreachable', 'dae_api_unsupported']
const apiState = computed(() => Boolean(failure.value && apiFailureCodes.includes(failure.value.code)))
const api = useAPINotice(failure, () => log.poll(), {
  without: '开启 dae 的 API 后就能看到每次查询的结果。',
  unsupported: '当前 dae 不支持查询日志',
  failed: '读取查询日志失败',
  checking: '正在检查 dae 的 API…',
})
const apiEmpty = computed(() => {
  const notice = api.notice.value
  if (!notice) return undefined
  if (failure.value?.code === 'dae_api_unsupported') return { icon: ScrollText, title: '当前 dae 不支持查询日志' }
  if (notice.action === 'enable') {
    if (notice.text.startsWith('dae 没有运行')) return { icon: ScrollText, title: 'dae 没有运行', action: 'overview' as const }
    return { icon: ScrollText, title: '查询日志还看不到', desc: '开启 dae 的 API 后就能看到每次查询的结果。' }
  }
  return undefined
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
  resolve.cancel()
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
  header.cacheBusy.value = true
  try {
    const deleted = await log.flushCache()
    header.cacheDone.value = `已清空 ${deleted} 条`
    globalThis.clearTimeout(cacheTimer)
    cacheTimer = globalThis.setTimeout(() => { header.cacheDone.value = '' }, 1600)
  } catch (reason) {
    cacheError.value = reason instanceof Error ? reason.message : '清空缓存失败'
  } finally {
    header.cacheBusy.value = false
  }
}
function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !globalThis.document.querySelector('dialog[open]')) closeDetail()
}

header.openResolve = openResolve
header.flushCache = () => { void flushCache() }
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
  header.openResolve = undefined
  header.flushCache = undefined
  header.cacheBusy.value = false
  header.cacheDone.value = ''
})
</script>

<template>
  <div class="ql">
    <PageNotice v-if="cacheError" :notice="{ tone: 'err', lines: [cacheError] }" />
    <PageNotice v-else-if="error && !apiState" :notice="{ tone: 'err', lines: [`读取失败，当前显示上次数据：${error}`], action: '重试' }" @action="log.poll()" />
    <UiCard v-if="apiState" flush class="cn-card cn-card--empty">
      <APINotice :api="api" :empty="apiEmpty" />
    </UiCard>
    <template v-else>
      <UiCard flush class="cn-card ql" :class="{ 'cn-card--empty': !hasRecords || !filtered.length }">
        <template v-if="hasRecords">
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
        <UiSkeleton v-if="!loaded && !error" :lines="6" label="正在读取查询日志" />
        <UiEmpty v-else-if="!hasRecords" :icon="ScrollText" title="还没有 DNS 查询" desc="设备的 DNS 查询经过 dae 时会记在这里。" />
        <UiEmpty v-else-if="!filtered.length" :icon="ScrollText" title="没有符合条件的查询">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="clearFilters">清除筛选</button>
        </UiEmpty>
        <DNSLogTable
          v-else v-model:at-top="atTop" :rows="shown" :selected-id="selected?.id" :has-new="hasNew" :new-count="waiting.length"
          :names="upstreams" @select="select" @load-more="loadMore" @show-latest="showLatest"
        />
        <DNSLogDetail
          v-if="selected && !phone" :record="selected" :names="upstreams" class="cn-pane"
          @close="closeDetail" @filter="filterBy" @resolve="resolveRecord(selected)"
        />
      </UiCard>
      <p v-if="hasRecords" class="cn-foot">dae 只保留最近 1,024 条，重启后清空。</p>
    </template>
    <UiSheet :open="phone && Boolean(selected)" label="查询详情" @close="closeDetail">
      <DNSLogDetail v-if="selected" :record="selected" :names="upstreams" @close="closeDetail" @filter="filterBy" @resolve="resolveRecord(selected)" />
    </UiSheet>
    <DNSResolveDialog :open="resolveOpen" :resolve="resolve" :upstream-count="upstreamCount" @close="closeResolve" />
  </div>
</template>
