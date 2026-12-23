<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { postJSON, putJSON } from '../../api/client'
import type { CustomGeoSource } from '../../types/api'
import { GEO_SOURCE_PARTS, geoSourceError, geoSourceInput, type GeoSourceErrors } from '../../utils/geo'
import EditForm from '../config/EditForm.vue'

const props = defineProps<{ source?: CustomGeoSource }>()
const emit = defineEmits<{ done: []; close: [] }>()

const form = reactive(geoSourceInput(props.source))
const before = JSON.stringify(form)
const dirty = computed(() => JSON.stringify(form) !== before)
defineExpose({ dirty })
const errors = ref<GeoSourceErrors>({})
const saving = ref(false)

async function submit(): Promise<void> {
  saving.value = true
  errors.value = {}
  try {
    if (props.source) await putJSON(`/api/v1/dae/geo/sources/${props.source.id}`, form)
    else await postJSON('/api/v1/dae/geo/sources', form)
    emit('done')
  } catch (error) {
    errors.value = geoSourceError(error)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <EditForm :title="source ? `来源 ${source.label}` : '添加来源'" menu-label="来源操作" :busy="saving ? '保存中…' : undefined" done-label="保存" @done="submit" @close="emit('close')">
    <section v-for="(part, index) in GEO_SOURCE_PARTS" :key="index" class="ed-part">
      <template v-for="field in part" :key="field.key">
        <label class="cf-form__field">
          <span>{{ field.label }}</span>
          <span v-if="field.key === 'label'" class="ui-input"><input v-model="form.label" maxlength="80" autocomplete="off" :aria-invalid="Boolean(errors.label) || undefined"></span>
          <span v-else class="ui-input ui-textarea ed-raw"><textarea v-model="form[field.key]" rows="2" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(errors[field.key]) || undefined" /></span>
        </label>
        <p v-if="errors[field.key]" class="ui-field-error" role="alert">{{ errors[field.key] }}</p>
      </template>
      <template v-if="index === GEO_SOURCE_PARTS.length - 1">
        <p class="ed-hint">只能用公网的 HTTPS 地址，下载后用 SHA-256 校验。</p>
        <p v-if="errors.other" class="ui-field-error" role="alert">{{ errors.other }}</p>
      </template>
    </section>
  </EditForm>
</template>
