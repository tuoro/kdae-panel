<script setup lang="ts">
import type { Component } from 'vue'
import { useMobileViewport } from '../../composables/useMobileViewport'

/** 页头右边的按钮，手机上只有图标。 */
defineProps<{ icon: Component; label: string; busy?: string; disabled?: boolean }>()
const phone = useMobileViewport(640)
</script>

<template>
  <button
    :class="phone ? 'ui-icon-btn' : 'ui-btn ui-btn--secondary'" type="button" :aria-label="phone ? busy || label : undefined" :title="phone ? label : undefined"
    :disabled="disabled || Boolean(busy)"
  >
    <span v-if="busy" class="ui-spin" aria-hidden="true" />
    <component :is="icon" v-else :size="16" aria-hidden="true" />
    <template v-if="!phone">{{ busy || label }}</template>
  </button>
</template>
