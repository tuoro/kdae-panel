<script setup lang="ts">
import { NGrid, NGridItem, NSpin } from 'naive-ui'
import { injectConfigDraft } from '../composables/useConfigDraft'
import GlobalCard from '../components/orchestration/GlobalCard.vue'
import DNSCard from '../components/orchestration/DNSCard.vue'
import NodesCard from '../components/orchestration/NodesCard.vue'
import SubscriptionsCard from '../components/orchestration/SubscriptionsCard.vue'
import GroupsCard from '../components/orchestration/GroupsCard.vue'
import RoutingCard from '../components/orchestration/RoutingCard.vue'

const { loading, content, managedSubscriptions, dirty, managedError } = injectConfigDraft()
</script>

<template>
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
</template>
