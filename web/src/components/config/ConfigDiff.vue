<script setup lang="ts">
// 版本比较：规范 3.10。不用红绿，左边 − / +；删除行变浅并在字下画浅线。
import type { ConfigDiffLine } from '../../types/api'

defineProps<{ lines: ConfigDiffLine[]; from: string; to: string }>()
</script>

<template>
  <div class="cf-diff">
    <div class="cf-diff__legend">
      <span><i class="cf-diff__sign">−</i>{{ from }}删除</span>
      <span><i class="cf-diff__sign">+</i>{{ to }}新增</span>
    </div>
    <div class="cf-diff__lines">
      <template v-for="(line, index) in lines" :key="`${index}:${line.kind}:${line.oldLine}:${line.newLine}`">
        <div v-if="line.kind === 'skip'" class="cf-diff__line is-skip">
          <span class="cf-diff__skip">{{ line.text }}（{{ line.skipCount }} 行）</span>
        </div>
        <div v-else class="cf-diff__line" :class="`is-${line.kind}`">
          <span class="cf-diff__num">{{ line.oldLine ?? '' }}</span>
          <span class="cf-diff__num">{{ line.newLine ?? '' }}</span>
          <span class="cf-diff__sign">{{ line.kind === 'add' ? '+' : line.kind === 'remove' ? '−' : ' ' }}</span>
          <code class="cf-diff__text">{{ line.text || ' ' }}</code>
        </div>
      </template>
    </div>
  </div>
</template>
