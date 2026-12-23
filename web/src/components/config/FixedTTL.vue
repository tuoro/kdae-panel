<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Plus, X } from '@lucide/vue'
import { injectConfigDraft } from '../../composables/useConfigDraft'
import { readSection } from '../../utils/daeconf'
import { checkTTL, checkTTLDomain, FIXED_TTL, removeTTL, setTTL } from '../../utils/dns'

const { content, document } = injectConfigDraft()
const read = (text: string) => readSection(text, FIXED_TTL).entries.map((entry) => ({ entry, domain: entry.tag ?? '', value: entry.value }))
const rows = computed(() => read(content.value))
const list = (items: typeof rows.value) => items.map(({ domain, value }) => `${domain} ${value}`).join('\n')
const changed = computed(() => list(rows.value) !== list(read(document.value?.content ?? '')))

/** 没通过检查的时间留在框里，不写进草稿。 */
const rejected = ref<{ domain: string; ttl: string; reason: string } | null>(null)
watch(content, () => { rejected.value = null })
/** 正在新加的那行，和它两个框各自的问题。 */
const adding = ref<{ domain: string; ttl: string } | null>(null)
const errors = ref({ domain: '', ttl: '' })
const reason = computed(() => rejected.value?.reason || errors.value.domain || errors.value.ttl)
const domainInput = ref<HTMLInputElement>()

function change(domain: string, event: Event): void {
  const ttl = (event.target as HTMLInputElement).value.trim()
  const problem = checkTTL(ttl)
  rejected.value = problem ? { domain, ttl, reason: problem } : null
  if (!problem) content.value = setTTL(content.value, domain, ttl)
}

function open(): void {
  adding.value = { domain: '', ttl: '' }
  void nextTick(() => domainInput.value?.focus())
}

function close(): void {
  adding.value = null
  errors.value = { domain: '', ttl: '' }
}

function add(): void {
  const { ttl } = adding.value!
  const domain = adding.value!.domain.toLowerCase()
  errors.value = { domain: checkTTLDomain(domain, rows.value.map((row) => row.domain)), ttl: checkTTL(ttl) }
  if (errors.value.domain || errors.value.ttl) return
  content.value = setTTL(content.value, domain, ttl)
  close()
}
</script>

<template>
  <div class="ui-setrow">
    <div class="ui-setrow__label">
      <span>固定缓存时间<i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="改过，还没保存" /></span>
      <small>给指定域名单独设置，不包括它的子域名。</small>
    </div>
    <div class="ui-setrow__control ttl">
      <div v-for="({ entry, domain, value }, index) in rows" :key="index" class="ttl-row">
        <span>{{ domain }}</span>
        <label class="ui-input">
          <input :value="rejected?.domain === domain ? rejected.ttl : value" type="text" inputmode="numeric" :aria-label="`${domain} 缓存多少秒`" autocomplete="off" :aria-invalid="rejected?.domain === domain || undefined" @change="change(domain, $event)">
          <small>秒</small>
        </label>
        <button class="ui-icon-btn ui-icon-btn--sm" type="button" :aria-label="`去掉 ${domain}`" title="去掉" @click="content = removeTTL(content, entry)"><X :size="14" aria-hidden="true" /></button>
      </div>
      <form v-if="adding" class="ttl-row ttl-new" novalidate @submit.prevent="add" @keydown.esc="close">
        <label class="ui-input"><input ref="domainInput" v-model.trim="adding.domain" type="text" aria-label="域名" placeholder="ddns.example" autocomplete="off" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.domain) || undefined"></label>
        <label class="ui-input"><input v-model.trim="adding.ttl" type="text" inputmode="numeric" aria-label="缓存多少秒" placeholder="60" autocomplete="off" :aria-invalid="Boolean(errors.ttl) || undefined"><small>秒</small></label>
        <button class="ui-btn ui-btn--secondary" type="submit">添加</button>
        <button class="ui-icon-btn ui-icon-btn--sm" type="button" aria-label="不加了" title="不加了" @click="close"><X :size="14" aria-hidden="true" /></button>
      </form>
      <button v-else class="ui-btn ui-btn--text ui-btn--sm" type="button" @click="open"><Plus :size="14" aria-hidden="true" />添加域名</button>
      <p v-if="reason" class="ui-field-error" role="alert">没有写进配置：{{ reason }}</p>
    </div>
  </div>
</template>
