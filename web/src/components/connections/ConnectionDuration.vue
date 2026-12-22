<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { connectionDurationText } from '../../utils/connections'

const props = defineProps<{ at: string; endedAt?: string }>()
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

const text = computed(() => connectionDurationText(props.at, props.endedAt, now.value))

function stop(): void {
  if (timer !== undefined) {
    globalThis.clearInterval(timer)
    timer = undefined
  }
}

onMounted(() => {
  if (props.endedAt) return
  timer = globalThis.setInterval(() => { now.value = Date.now() }, 3000)
})
watch(() => props.endedAt, (endedAt) => {
  if (endedAt) stop()
})
onBeforeUnmount(stop)
</script>

<template>{{ text }}</template>
