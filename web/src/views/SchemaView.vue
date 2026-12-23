<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RefreshCw, Search, TriangleAlert } from '@lucide/vue'
import UiCard from '../components/ui/UiCard.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiSelect, { type UiSelectOption } from '../components/ui/UiSelect.vue'
import { getJSON } from '../api/client'
import type { DaeOutline } from '../types/api'
import { flattenOutline, outlineSections } from '../utils/configOutline'

const loading = ref(true)
const outline = ref<DaeOutline | null>(null)
const error = ref('')
const search = ref('')
const section = ref('')
const fields = computed(() => flattenOutline(outline.value))
const options = computed<UiSelectOption[]>(() => [
  { value: '', label: '全部' }, ...outlineSections(fields.value),
])
const rows = computed(() => {
  const query = search.value.trim().toLowerCase()
  return fields.value.filter((field) => (!section.value || field.section === section.value) && (!query || field.search.includes(query)))
})

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  try {
    outline.value = await getJSON<DaeOutline>('/api/v1/dae/outline')
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '读取配置结构失败'
  } finally {
    loading.value = false
  }
}
onMounted(() => { void load() })
</script>

<template>
  <div class="cf">
    <UiCard flush class="cf-card cf-fields-card">
      <div class="cf-bar">
        <label class="ui-input cf-search"><Search :size="16" aria-hidden="true" /><input v-model="search" type="search" placeholder="搜索字段、说明或默认值" aria-label="搜索字段"></label>
        <UiSelect v-model="section" :options="options" label="配置段" class="cf-section" />
      </div>
      <p v-if="error && outline" class="ui-notice ui-notice--err cf-list-notice" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>{{ error }}</span></p>
      <UiSkeleton v-if="loading" :lines="6" label="正在读取字段说明" />
      <UiEmpty v-else-if="error && !outline" :icon="TriangleAlert" title="读取配置结构失败" :desc="error">
        <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="load">重试</button>
      </UiEmpty>
      <template v-else-if="rows.length">
        <div class="cf-fields__head"><span>字段</span><span>类型</span><span>默认值</span><span>说明</span></div>
        <div class="cf-fields__rows">
          <div v-for="row in rows" :key="`${row.section}:${row.path}`" class="cf-field">
            <code class="cf-field__name"><span v-if="!section && row.path !== row.section" class="cf-field__section">{{ row.section }}.</span>{{ row.path }}</code>
            <span class="cf-field__type">{{ row.type }}</span>
            <code class="cf-field__default">{{ row.defaultValue || '—' }}</code>
            <span class="cf-field__desc">{{ row.description || '—' }}</span>
          </div>
        </div>
      </template>
      <UiEmpty v-else :icon="Search" title="没有匹配的配置字段" desc="试试换个搜索词或配置段。" />
    </UiCard>
    <div class="cf-fields-foot">
      <span>由当前安装的 dae 给出{{ outline?.version ? ` · ${outline.version}` : '' }}</span>
      <button class="ui-btn ui-btn--text ui-btn--sm" type="button" :disabled="loading" @click="load"><RefreshCw :size="14" aria-hidden="true" />重新探测</button>
    </div>
  </div>
</template>
