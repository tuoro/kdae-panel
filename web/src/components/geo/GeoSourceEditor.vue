<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { postJSON, putJSON } from '../../api/client'
import type { CustomGeoSource, CustomGeoSourceInput } from '../../types/api'
import { geoFieldError, geoSourceInput, type GeoSourceField } from '../../utils/geo'
import EditForm from '../config/EditForm.vue'

const props = defineProps<{ source?: CustomGeoSource }>()
const emit = defineEmits<{ done: [source: CustomGeoSource]; close: [] }>()

const form = reactive<CustomGeoSourceInput>(geoSourceInput(props.source))
const errors = ref<Partial<Record<GeoSourceField, string>>>({})
const otherError = ref('')
const saving = ref(false)
const original = JSON.stringify(form)
const dirty = computed(() => JSON.stringify(form) !== original)
defineExpose({ dirty })

async function submit(): Promise<void> {
  saving.value = true
  errors.value = {}
  otherError.value = ''
  try {
    const saved = props.source
      ? await putJSON<CustomGeoSource>(`/api/v1/dae/geo/sources/${props.source.id}`, form)
      : await postJSON<CustomGeoSource>('/api/v1/dae/geo/sources', form)
    emit('done', saved)
  } catch (error) {
    const { field, message } = geoFieldError(error)
    if (field) errors.value[field] = message
    else otherError.value = message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <EditForm :title="source ? `来源 ${source.label || '没有名称'}` : '添加来源'" menu-label="来源操作" :busy="saving ? '保存中…' : undefined" done-label="保存" @done="submit" @close="emit('close')">
    <section class="ed-part">
      <label class="cf-form__field">
        <span>名称</span>
        <span class="ui-input"><input v-model="form.label" type="text" maxlength="80" autocomplete="off" :aria-invalid="Boolean(errors.label) || undefined" /></span>
      </label>
      <p v-if="errors.label" class="ui-field-error" role="alert">{{ errors.label }}</p>
    </section>
    <section class="ed-part">
      <label class="cf-form__field">
        <span>geoip.dat 地址</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="form.geoipUrl" rows="2" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.geoipUrl) || undefined" /></span>
      </label>
      <p v-if="errors.geoipUrl" class="ui-field-error" role="alert">{{ errors.geoipUrl }}</p>
      <label class="cf-form__field">
        <span>geoip.dat 的 SHA-256 地址</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="form.geoipSha256Url" rows="2" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.geoipSha256Url) || undefined" /></span>
      </label>
      <p v-if="errors.geoipSha256Url" class="ui-field-error" role="alert">{{ errors.geoipSha256Url }}</p>
    </section>
    <section class="ed-part">
      <label class="cf-form__field">
        <span>geosite.dat 地址</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="form.geositeUrl" rows="2" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.geositeUrl) || undefined" /></span>
      </label>
      <p v-if="errors.geositeUrl" class="ui-field-error" role="alert">{{ errors.geositeUrl }}</p>
      <label class="cf-form__field">
        <span>geosite.dat 的 SHA-256 地址</span>
        <span class="ui-input ui-textarea ed-raw"><textarea v-model="form.geositeSha256Url" rows="2" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors.geositeSha256Url) || undefined" /></span>
      </label>
      <p v-if="errors.geositeSha256Url" class="ui-field-error" role="alert">{{ errors.geositeSha256Url }}</p>
      <p class="ed-hint">只能用公网的 HTTPS 地址，下载后用 SHA-256 校验。</p>
      <p v-if="otherError" class="ui-field-error" role="alert">{{ otherError }}</p>
    </section>
  </EditForm>
</template>
