<script setup lang="ts">
import { computed } from 'vue'
import type { InstallJob } from '../types/api'
import { jobBusy, splitError } from '../utils/job'
import UiBusy from './ui/UiBusy.vue'

// 任务写在它那一行里：进行中是转圈和用时，失败是红字和 dae 的原话。
const props = defineProps<{ job: InstallJob; verb: string; text: string }>()
const error = computed(() => splitError(props.job.error))
</script>

<template>
  <UiBusy v-if="jobBusy(job)" :text="text" :started-at="job.startedAt" />
  <template v-else><span class="ui-field-error" role="alert">{{ verb }}失败：{{ error[0] }}</span><small v-if="error[1]">{{ error[1] }}</small></template>
</template>
