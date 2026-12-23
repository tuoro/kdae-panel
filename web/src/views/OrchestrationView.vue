<script setup lang="ts">
import { Info, TriangleAlert } from '@lucide/vue'
import { NGrid, NGridItem, NSpin } from 'naive-ui'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import SubscriptionsCard from '../components/orchestration/SubscriptionsCard.vue'
import GroupsCard from '../components/orchestration/GroupsCard.vue'
import NodesCard from '../components/orchestration/NodesCard.vue'
import RoutingCard from '../components/orchestration/RoutingCard.vue'
import GlobalCard from '../components/orchestration/GlobalCard.vue'
import DNSCard from '../components/orchestration/DNSCard.vue'
import { injectConfigDraft } from '../composables/useConfigDraft'
import { useConfigReload } from '../composables/useConfigReload'

const { loading, content, document, dirty, managedSubscriptions, managedError, unparsedLines } = injectConfigDraft()
const reloadConfig = useConfigReload()
</script>

<template>
  <div class="page-stack orchestrate-page">
    <UiPageHeader title="代理配置">
      <template #actions>
        <button class="ui-btn ui-btn--secondary" type="button" :disabled="loading" @click="reloadConfig">重新读取</button>
      </template>
    </UiPageHeader>

    <p v-if="!loading && !document" class="ui-notice ui-notice--off">
      <Info :size="16" aria-hidden="true" /><span>入口配置尚不存在。在这里导入节点或添加订阅即可从零生成，保存时会自动创建配置文件。</span>
    </p>
    <p v-if="dirty" class="ui-notice ui-notice--off">
      <Info :size="16" aria-hidden="true" /><span>有未保存的配置修改，保存并重载后才会应用到 dae。</span>
    </p>
    <p v-if="unparsedLines > 0" class="ui-notice ui-notice--off">
      <Info :size="16" aria-hidden="true" /><span>配置中有 {{ unparsedLines }} 行采用了跨行或多条目写法，未在下方列出。它们仍然生效，可使用对应卡片右上角的原文编辑处理。</span>
    </p>
    <p v-if="managedError" class="ui-notice ui-notice--err">
      <TriangleAlert :size="16" aria-hidden="true" /><span>读取托管订阅列表失败：{{ managedError }}。仍可在「配置文件」页编辑原文；本次保存不会改动已有托管订阅定义。</span>
    </p>

    <NSpin :show="loading || (managedSubscriptions === null && !managedError)">
      <div class="page-stack">
        <GlobalCard v-model="content" />
        <DNSCard v-model="content" />
        <NodesCard v-model="content" />
        <!-- 不再强制等高：订阅通常只有一两行，被右侧分组撑高后下半是空的 -->
        <NGrid responsive="screen" cols="1 l:2" :x-gap="16" :y-gap="16">
          <NGridItem v-if="managedSubscriptions !== null || !managedError">
            <SubscriptionsCard v-if="managedSubscriptions !== null" v-model="content" v-model:managed="managedSubscriptions" :dirty="dirty" />
          </NGridItem>
          <NGridItem>
            <GroupsCard v-model="content" />
          </NGridItem>
        </NGrid>
        <RoutingCard v-model="content" />
      </div>
    </NSpin>
  </div>
</template>
