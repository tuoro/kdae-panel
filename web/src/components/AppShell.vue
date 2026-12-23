<script setup lang="ts">
/* 来源仓库：tuoro/kixdns-panel（web/src/components/AppShell.vue、web/src/styles.css），提交 66fdda7458b4fcde218b30e7eae205a148c84d82；GPL-3.0。
   外壳：桌面侧栏与限宽内容列，手机顶栏/底栏与 UiTabs 子页签；头部弹层使用原生 popover，只保留面板更新一种通知。 */
import {
  ArrowRightLeft, Bell, Cpu, FileText, GitBranch, Globe,
  LayoutGrid, LogOut, ScrollText, Server, Settings, SlidersHorizontal, Stethoscope,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch, type Component } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'
import { useAuthStore } from '../stores/auth'
import { panelCheckOutcome, panelReleaseUrl, panelUpdateBlocked, panelUpdateKey, usePanelUpdate } from '../composables/usePanelUpdate'
import BrandMark from './BrandMark.vue'
import UiBusy from './ui/UiBusy.vue'
import UiTabs, { type UiTabItem } from './ui/UiTabs.vue'

type NavItem = { to: string; label: string; icon: Component }
type NavGroup = { label: string; items: NavItem[] }
type SectionGroup = NavGroup & { icon: Component }

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const message = useMessage()

const mainItems: NavItem[] = [
  { to: '/', label: '概览', icon: LayoutGrid },
  { to: '/nodes', label: '节点', icon: Server },
  { to: '/connections', label: '连接', icon: ArrowRightLeft },
]
const configItems: NavItem[] = [
  { to: '/rules', label: '分流规则', icon: GitBranch },
  { to: '/dns', label: 'DNS', icon: Globe },
  { to: '/global', label: '全局设置', icon: SlidersHorizontal },
  { to: '/config', label: '配置文件', icon: FileText },
]
const observeItems: NavItem[] = [
  { to: '/logs', label: '日志', icon: ScrollText },
  { to: '/diagnostics', label: '诊断', icon: Stethoscope },
]
const systemItems: NavItem[] = [
  { to: '/versions', label: 'dae 版本', icon: Cpu },
  { to: '/geo', label: 'Geo 数据', icon: Globe },
  { to: '/settings', label: '面板设置', icon: Settings },
]
const sectionGroups: SectionGroup[] = [
  { label: '配置', icon: SlidersHorizontal, items: configItems },
  { label: '观察', icon: ScrollText, items: observeItems },
  { label: '系统', icon: Settings, items: systemItems },
]
const navGroups: NavGroup[] = [{ label: '', items: mainItems }, ...sectionGroups]
// 手机上「观察」并入「系统」子页签；桌面侧栏仍保留原来的分组。
const mobileSectionGroups: SectionGroup[] = [
  { label: '配置', icon: SlidersHorizontal, items: configItems },
  { label: '系统', icon: Settings, items: [...systemItems, ...observeItems] },
]
const mobileNav: Array<{ to: string; label: string; icon: Component; section: string }> = [
  ...mainItems.map((item) => ({ ...item, section: '' })),
  ...mobileSectionGroups.map((group) => ({
    to: group.items[0].to, label: group.label, icon: group.icon, section: group.label,
  })),
]
const allItems = navGroups.flatMap((group) => group.items)
// 子页面（如 /config/backups）算在它的上级里
const currentNavItem = computed(() => allItems.find((item) => route.path === item.to || route.path.startsWith(`${item.to}/`)) ?? null)
const currentTo = computed(() => currentNavItem.value?.to ?? '')
const activeSection = computed(() => mobileSectionGroups.find((group) => group.items.some((item) => item.to === currentTo.value)) ?? null)
const sectionTabItems = computed<UiTabItem[]>(() => activeSection.value?.items.map((item) => ({ value: item.to, label: item.label })) ?? [])
const username = computed(() => auth.user?.username || '')
const initial = computed(() => username.value.slice(0, 1).toUpperCase())

function isMobileCurrent(item: (typeof mobileNav)[number]): boolean {
  return item.section ? activeSection.value?.label === item.section : item.to === currentTo.value
}

const signingOut = ref(false)
const panelUpdate = usePanelUpdate()
provide(panelUpdateKey, panelUpdate)
const { payload: updatePayload, run: updateRun } = panelUpdate
const updateOutcome = computed(() => panelCheckOutcome(updatePayload.value?.check))
const updateAvailable = computed(() => updateOutcome.value.kind === 'available')
const updateVersion = computed(() => updateOutcome.value.kind === 'available' ? updateOutcome.value.version : '')
const updateBlocked = computed(() => updateAvailable.value ? panelUpdateBlocked(updatePayload.value?.status) : '')
const panelVersion = computed(() => updatePayload.value?.check.current || updatePayload.value?.status?.current || '')
const updateBusyText = computed(() => updateRun.value.kind === 'downloading' ? '正在下载并校验' : '正在重启面板')

function closePopovers(): void {
  document.querySelectorAll<HTMLElement>('[popover]:popover-open').forEach((popover) => popover.hidePopover())
}

async function logout(): Promise<void> {
  closePopovers()
  signingOut.value = true
  try {
    await auth.logout()
    await router.replace({ name: 'login' })
  } catch (error) {
    message.error(error instanceof Error ? error.message : '退出登录失败')
  } finally {
    signingOut.value = false
  }
}

async function handleExpired(): Promise<void> {
  if (!auth.authenticated) return
  auth.clearSession()
  closePopovers()
  await router.replace({ name: 'login' })
  await nextTick()
  message.destroyAll()
  message.warning('登录会话已过期，请重新登录')
}

watch(() => currentNavItem.value?.label, (label) => {
  document.title = label ? `${label} · kdae` : 'kdae'
}, { immediate: true })
watch(() => route.fullPath, closePopovers)
onMounted(() => {
  window.addEventListener('kdae-panel:auth-expired', handleExpired)
})
onBeforeUnmount(() => {
  document.title = 'kdae'
  window.removeEventListener('kdae-panel:auth-expired', handleExpired)
})
</script>

<template>
  <div class="app-shell">
    <a class="skip-link" href="#main-content">跳至内容</a>
    <header class="app-header">
      <RouterLink class="app-brand" to="/" aria-label="kdae 首页"><BrandMark /><strong>kdae</strong></RouterLink>
      <nav class="desktop-nav" aria-label="主导航">
        <template v-for="group in navGroups" :key="group.label || 'main'">
          <span v-if="group.label" class="nav-label">{{ group.label }}</span>
          <RouterLink v-for="item in group.items" :key="item.to" :to="item.to" :aria-current="item.to === currentTo ? 'page' : undefined">
            <component :is="item.icon" :size="16" aria-hidden="true" /><span>{{ item.label }}</span>
          </RouterLink>
        </template>
      </nav>
      <div class="app-header__actions">
        <span v-if="panelVersion" class="app-sidebar__version">面板 {{ panelVersion }}</span>
        <div class="header-actions__buttons">
          <div v-if="updateAvailable" class="notification-center">
            <button
              class="header-button" type="button" aria-label="面板有新版本" title="面板有新版本"
              aria-haspopup="dialog" aria-controls="update-popover" popovertarget="update-popover"
            >
              <span class="topbar-update__icon">
                <Bell :size="18" aria-hidden="true" /><span class="notification-badge" aria-hidden="true"></span>
              </span>
            </button>
            <section v-if="updatePayload" id="update-popover" class="app-popover notification-popover" popover="auto" role="dialog" aria-label="面板更新">
              <h2>面板有新版本 <span class="mono">{{ updateVersion }}</span></h2>
              <p>现在是 {{ updatePayload.check.current }}。</p>
              <p v-if="updateBlocked">{{ updateBlocked }}</p>
              <p v-if="updateRun.kind === 'downloading' || updateRun.kind === 'restarting'" role="status">
                <UiBusy :text="updateBusyText" :started-at="updatePayload.job?.startedAt" />
              </p>
              <p v-else-if="updateRun.kind === 'failed'" class="ui-field-error" role="alert">更新失败：{{ updateRun.reason }}</p>
              <p v-else-if="updateRun.kind === 'timeout'" class="ui-field-error" role="alert">面板没有回来，请刷新页面看看版本。</p>
              <div class="notification-popover__actions" @click.capture="closePopovers">
                <a :href="panelReleaseUrl(updateVersion)" target="_blank" rel="noopener">发布说明</a>
                <button
                  v-if="!updateBlocked && updateRun.kind !== 'downloading' && updateRun.kind !== 'restarting'"
                  class="ui-btn ui-btn--primary ui-btn--sm" type="button" @click="panelUpdate.confirmUpdate()"
                >更新</button>
              </div>
            </section>
          </div>
          <div class="account-center">
            <button
              class="header-button account-button" type="button" :aria-label="`账户：${username}`" :title="`账户：${username}`"
              aria-haspopup="dialog" aria-controls="account-popover" popovertarget="account-popover"
            >
              <span aria-hidden="true">{{ initial }}</span>
            </button>
            <section id="account-popover" class="app-popover account-popover" popover="auto" role="dialog" :aria-label="`账户：${username}`">
              <strong>{{ username }}</strong>
              <small>管理员</small>
              <button type="button" :disabled="signingOut" @click="logout">
                <LogOut :size="16" aria-hidden="true" />{{ signingOut ? '正在退出' : '退出登录' }}
              </button>
            </section>
          </div>
        </div>
      </div>
    </header>

    <div class="workspace">
      <div v-if="activeSection" class="shell-section-tabs">
        <UiTabs :model-value="currentTo" :items="sectionTabItems" :label="`${activeSection.label}子页面`" @update:model-value="(value) => void router.push(value)" />
      </div>
      <main id="main-content" class="workspace__main" tabindex="-1">
        <RouterView />
      </main>
    </div>

    <nav class="mobile-nav" aria-label="移动端导航">
      <RouterLink v-for="item in mobileNav" :key="item.to" :to="item.to" :aria-current="isMobileCurrent(item) ? 'page' : undefined">
        <component :is="item.icon" :size="22" aria-hidden="true" /><span>{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>
