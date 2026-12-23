<script setup lang="ts">
import { computed, ref } from 'vue'
import UiSelect from '../ui/UiSelect.vue'
import { buildRouting, checkMAC, ROUTING_TEMPLATES } from '../../utils/routing'
import { checkValues, splitValues } from '../../utils/rules'

const props = defineProps<{ groups: readonly string[]; count: number }>()
const emit = defineEmits<{ apply: [body: string]; close: [] }>()

const picked = ref(ROUTING_TEMPLATES[0].value)
const template = computed(() => ROUTING_TEMPLATES.find(({ value }) => value === picked.value)!)
const group = ref(props.groups[0] ?? '')
const macs = ref('')
const error = ref('')

function submit(): void {
  const devices = splitValues(macs.value)
  error.value = template.value.needs.includes('mac') ? checkValues(devices, checkMAC) : ''
  if (!error.value) emit('apply', buildRouting(template.value, group.value, devices))
}
</script>

<template>
  <form class="cf-dialog" novalidate @submit.prevent="submit">
    <header class="cf-dialog__head"><h2>常用模板</h2></header>
    <div class="cf-dialog__body">
      <p class="cf-empty-copy">会替换现在的 {{ count }} 条规则。保存之前可以放弃修改。</p>
      <div class="ui-pick" role="radiogroup" aria-label="模板">
        <label v-for="item in ROUTING_TEMPLATES" :key="item.value">
          <input v-model="picked" type="radio" name="routing-template" :value="item.value"><i aria-hidden="true" />
          <b>{{ item.label }}</b><small>{{ item.description }}</small>
        </label>
      </div>
      <label v-if="template.needs.includes('mac')" class="cf-form__field">
        <span>设备的 MAC 地址，一行一个</span>
        <span class="ui-input ui-textarea"><textarea v-model="macs" rows="2" placeholder="02:42:ac:11:00:02" autocapitalize="off" spellcheck="false" :aria-invalid="Boolean(error) || undefined" /></span>
        <span v-if="error" class="ui-field-error" role="alert">没有写进配置：{{ error }}</span>
      </label>
      <div v-if="template.needs.includes('group')" class="cf-form__field">
        <span>走代理时用哪个分组</span>
        <UiSelect v-if="groups.length" v-model="group" :options="groups.map((name) => ({ value: name, label: name }))" label="走代理时用哪个分组" />
        <span v-else class="ui-field-error">还没有分组，先在「节点」页建一个</span>
      </div>
    </div>
    <footer class="cf-dialog__foot">
      <button class="ui-btn ui-btn--secondary" type="button" @click="emit('close')">取消</button>
      <button class="ui-btn ui-btn--primary" type="submit" :disabled="template.needs.includes('group') && !groups.length">替换规则</button>
    </footer>
  </form>
</template>
