<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  NAlert,
  NAvatar,
  NButton,
  NDrawer,
  NDrawerContent,
  NIcon,
  NLayout,
  NLayoutContent,
  NLayoutHeader,
  NLayoutSider,
  NMenu,
  NText,
  useMessage,
  type MenuOption,
} from 'naive-ui'
import {
  CubeOutline,
  DocumentTextOutline,
  GridOutline,
  LogOutOutline,
  MenuOutline,
  PulseOutline,
  SettingsOutline,
  SwapHorizontalOutline,
} from '@vicons/ionicons5'
import { getJSON } from '../api/client'
import type { PanelUpdatePayload, PanelUpdateStatus } from '../types/api'
import PanelUpdateAction from '../components/PanelUpdateAction.vue'
import { useMobileViewport } from '../composables/useMobileViewport'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const message = useMessage()
const mobile = useMobileViewport()
const drawerVisible = ref(false)
const mobileNavRef = ref<HTMLElement | null>(null)
const viewportWidth = ref(window.innerWidth)
const drawerWidth = computed(() => Math.min(320, Math.round(viewportWidth.value * 0.86)))
const collapsed = ref(window.innerWidth < 1100)

interface MenuRouterLinkSlot {
  href: string
  isExactActive: boolean
  navigate: (event?: MouseEvent) => Promise<unknown>
}

function menuLink(label: string, name: string, icon: typeof GridOutline, key = name): MenuOption {
  return {
    // 选中态由 NMenu 的 value 统一管理。使用 RouterLink 的 custom 模式，避免根路径
    // 在所有子页面上保留 router-link-active，形成第二套相互矛盾的活动状态。
    label: () => h(RouterLink, { to: { name }, custom: true }, {
      default: ({ href, isExactActive, navigate }: MenuRouterLinkSlot) => h('a', {
        href,
        'aria-current': isExactActive ? 'page' : undefined,
        onClick: navigate,
      }, label),
    }),
    key,
    icon: () => h(NIcon, null, { default: () => h(icon) }),
  }
}

const menuOptions: MenuOption[] = [
  menuLink('运行概览', 'dashboard', GridOutline),
  menuLink('连接活动', 'connections', SwapHorizontalOutline),
  menuLink('配置中心', 'orchestration', DocumentTextOutline, 'configuration'),
  menuLink('资源管理', 'versions', CubeOutline, 'resources'),
  menuLink('排障中心', 'diagnostics', PulseOutline, 'troubleshooting'),
  menuLink('面板设置', 'settings', SettingsOutline),
]

const sections = {
  configuration: {
    label: '配置中心',
    icon: DocumentTextOutline,
    tabs: [
      { name: 'orchestration', label: '代理配置' },
      { name: 'config', label: '配置文件' },
      { name: 'backups', label: '配置备份' },
      { name: 'schema', label: '配置参考' },
    ],
  },
  resources: {
    label: '资源管理',
    icon: CubeOutline,
    tabs: [
      { name: 'versions', label: 'dae 版本' },
      { name: 'geo', label: 'Geo 数据' },
    ],
  },
  troubleshooting: {
    label: '排障中心',
    icon: PulseOutline,
    tabs: [
      { name: 'diagnostics', label: '故障诊断' },
      { name: 'logs', label: '运行日志' },
    ],
  },
} as const

const activeSection = computed(() => sections[route.meta.section as keyof typeof sections])
const selectedKey = computed(() => String(route.meta.section || route.name || 'dashboard'))
const title = computed(() => String(route.meta.title || 'kdae-panel'))

async function logout() {
  try {
    await auth.logout()
    await router.replace({ name: 'login' })
  } catch (error) {
    message.error(error instanceof Error ? error.message : '退出登录失败')
  }
}

function handleExpired() {
  auth.clearSession()
  void router.replace({ name: 'login' })
  message.warning('登录会话已过期，请重新登录')
}

function handleResize() {
  viewportWidth.value = window.innerWidth
  if (!mobile.value && window.innerWidth < 1100) collapsed.value = true
}

function focusSelectedMobileMenuItem() {
  // 抽屉默认会聚焦第一项，让非当前页的“运行概览”出现灰色焦点底色。
  mobileNavRef.value
    ?.querySelector<HTMLAnchorElement>('.n-menu-item-content--selected a')
    ?.focus({ preventScroll: true })
}

watch(mobile, () => { drawerVisible.value = false })

// 新版本提醒：后端带缓存，这里每次进入布局查一次即可。
// 检查失败保持沉默——提醒是锦上添花，不该因为 GitHub 不可达而打扰使用。
const update = ref<PanelUpdatePayload | null>(null)
const updateDismissed = ref(false)

async function checkUpdate() {
  try {
    update.value = await getJSON<PanelUpdatePayload>('/api/v1/panel/update', { timeoutMs: 0 })
  } catch {
    update.value = null
  }
}

function handleSelfUpdateChanged(event: Event) {
  const status = (event as CustomEvent<PanelUpdateStatus>).detail
  if (update.value && status) update.value.status = status
}

onMounted(() => {
  window.addEventListener('kdae-panel:auth-expired', handleExpired)
  window.addEventListener('kdae-panel:self-update-changed', handleSelfUpdateChanged)
  window.addEventListener('resize', handleResize)
  void checkUpdate()
})
onBeforeUnmount(() => {
  window.removeEventListener('kdae-panel:auth-expired', handleExpired)
  window.removeEventListener('kdae-panel:self-update-changed', handleSelfUpdateChanged)
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <NLayout :has-sider="!mobile" class="app-shell">
    <NLayoutSider
      v-if="!mobile"
      class="app-sidebar"
      bordered
      collapse-mode="width"
      :collapsed-width="64"
      :width="236"
      :collapsed="collapsed"
      show-trigger="bar"
      @collapse="collapsed = true"
      @expand="collapsed = false"
    >
      <div class="brand" :class="{ compact: collapsed }">
        <div class="brand-mark">K</div>
        <div v-if="!collapsed" class="brand-copy">
          <strong>kdae-panel</strong>
          <span>零侵入管理面板</span>
        </div>
      </div>
      <NMenu :value="selectedKey" :collapsed="collapsed" :collapsed-width="64" :collapsed-icon-size="22" :options="menuOptions" />
    </NLayoutSider>

    <NDrawer
      v-model:show="drawerVisible"
      placement="left"
      :width="drawerWidth"
      :auto-focus="false"
      @after-enter="focusSelectedMobileMenuItem"
    >
      <NDrawerContent class="mobile-nav-drawer" :native-scrollbar="false" body-content-style="padding: 0;">
        <div class="brand mobile-drawer-brand">
          <div class="brand-mark">K</div>
          <div class="brand-copy">
            <strong>kdae-panel</strong>
            <span>零侵入管理面板</span>
          </div>
        </div>
        <div ref="mobileNavRef">
          <NMenu :value="selectedKey" :options="menuOptions" @update:value="drawerVisible = false" />
        </div>
        <template #footer>
          <div class="mobile-drawer-account">
            <NAvatar round size="small">{{ auth.user?.username?.slice(0, 1).toUpperCase() }}</NAvatar>
            <div class="account-copy">
              <strong>{{ auth.user?.username }}</strong>
              <span>管理员</span>
            </div>
            <NButton quaternary circle title="退出登录" aria-label="退出登录" @click="logout">
              <template #icon><NIcon><LogOutOutline /></NIcon></template>
            </NButton>
          </div>
        </template>
      </NDrawerContent>
    </NDrawer>

    <NLayout class="app-main">
      <NLayoutHeader bordered class="app-header" :class="{ 'section-header': activeSection }">
        <div v-if="activeSection" class="section-header-scope">
          <NButton
            v-if="mobile"
            quaternary
            circle
            class="mobile-nav-trigger"
            title="打开导航"
            aria-label="打开导航"
            @click="drawerVisible = true"
          >
            <template #icon><NIcon><MenuOutline /></NIcon></template>
          </NButton>
          <NIcon size="17"><component :is="activeSection.icon" /></NIcon>
          <strong>{{ activeSection.label }}</strong>
        </div>
        <div v-else class="app-header-leading">
          <NButton
            v-if="mobile"
            quaternary
            circle
            class="mobile-nav-trigger"
            title="打开导航"
            aria-label="打开导航"
            @click="drawerVisible = true"
          >
            <template #icon><NIcon><MenuOutline /></NIcon></template>
          </NButton>
          <div class="app-title">
            <NText depth="3" class="eyebrow">KDAE CONTROL PLANE</NText>
            <h1>{{ title }}</h1>
          </div>
        </div>
        <div class="account">
          <NAvatar round size="small">{{ auth.user?.username?.slice(0, 1).toUpperCase() }}</NAvatar>
          <div class="account-copy">
            <strong>{{ auth.user?.username }}</strong>
            <span>管理员</span>
          </div>
          <NButton quaternary circle title="退出登录" @click="logout">
            <template #icon><NIcon><LogOutOutline /></NIcon></template>
          </NButton>
        </div>
        <nav v-if="activeSection" class="section-tabs" :aria-label="`${activeSection.label}子页面`">
          <RouterLink
            v-for="tab in activeSection.tabs"
            :key="tab.name"
            :to="{ name: tab.name }"
            class="section-tab"
            :class="{ active: route.name === tab.name }"
          >
            {{ tab.label }}
          </RouterLink>
        </nav>
      </NLayoutHeader>
      <NLayoutContent class="app-content" :class="{ 'section-content': activeSection }" content-style="padding: var(--page-padding);">
        <NAlert
          v-if="update?.check.updateAvailable && !updateDismissed"
          type="info"
          closable
          class="update-banner"
          @close="updateDismissed = true"
        >
          <div class="update-banner-body">
            <span>
              面板有新版本 <strong>{{ update.check.latest }}</strong>（当前 {{ update.check.current }}）。
              <template v-if="update.status?.enabled && update.status.updatable">升级会替换面板二进制并重启自身，配置与账号数据都会保留。</template>
              <template v-else-if="update.status && !update.status.enabled">可直接在这里启用一键升级，不需要 SSH。</template>
              <template v-else-if="update.status?.problem">当前无法一键升级：{{ update.status.problem }}</template>
              <template v-else>当前部署不支持一键升级，可重新执行一键部署命令。</template>
              <a href="https://github.com/tuoro/kdae-panel/releases/latest" target="_blank" rel="noopener">查看发布说明</a>
            </span>
            <PanelUpdateAction :payload="update" label="立即升级" />
          </div>
        </NAlert>
        <RouterView />
      </NLayoutContent>
    </NLayout>
  </NLayout>
</template>
