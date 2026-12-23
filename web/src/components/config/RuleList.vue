<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownToLine } from '@lucide/vue'
import UiSelect from '../ui/UiSelect.vue'
import type { Rules } from '../../composables/useRules'
import { outboundNotes, ruleParts, targetLabel, targetsWith } from '../../utils/rules'

const props = defineProps<{
  rules: Rules
  /** 筛选以后剩下的；不给就是全部。 */
  shown?: Rules['rows']
  /** 规则测试命中的规则编号；-1 是其余流量。 */
  hit?: number | null
}>()
const list = computed(() => props.shown ?? props.rules.rows)
const restOptions = computed(() => targetsWith(props.rules.set, props.rules.fallback.name).filter(({ ruleOnly }) => !ruleOnly))
</script>

<template>
  <button v-for="{ index, raw, conditions, outbound, changed } in list" :key="index" class="cf-row" :class="{ on: index === rules.row?.index, hit: index === hit }" type="button" @click="rules.edit(index)">
    <span class="cf-num">{{ index + 1 }}</span>
    <span class="cf-main">
      <span v-if="outbound"><template v-for="(part, at) in ruleParts({ raw, outbound, conditions })" :key="at"><b v-if="part.strong">{{ part.text }}</b><template v-else>{{ part.text }}</template></template></span>
      <code v-else>{{ raw }}</code>
      <i v-if="changed" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" />
    </span>
    <span v-if="outbound" class="cf-out" :class="{ 'is-builtin': targetLabel(rules.set, outbound.name) !== outbound.name }">{{ targetLabel(rules.set, outbound.name) }}<small v-for="note in outboundNotes(outbound)" :key="note">{{ note }}</small></span>
  </button>
  <div class="cf-row cf-rest" :class="{ hit: hit === -1 }">
    <ArrowDownToLine :size="16" aria-hidden="true" />
    <span class="cf-main">
      <span><b>{{ rules.set.rest }}</b><small>{{ [rules.set.restNote, ...outboundNotes(rules.fallback)].join(' · ') }}</small></span>
      <i v-if="rules.fallbackChanged" class="ui-dot ui-dot--ink" role="img" aria-label="已修改，还没保存" />
    </span>
    <UiSelect :model-value="rules.fallback.name" :options="restOptions" :label="`${rules.set.rest}的去向`" @update:model-value="rules.setRest" />
  </div>
</template>
