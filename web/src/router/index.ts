import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  // 换页回到顶部；带行号的地址由编辑器自己滚过去
  scrollBehavior: (to, from) => to.path !== from.path && !to.hash && { top: 0 },
  routes: [
    ...(import.meta.env.DEV ? [{ path: '/ui', name: 'ui-kit', component: () => import('../views/UiKitView.vue'), meta: { public: true, title: '组件清单' } }] : []),
    {
      path: '/setup',
      name: 'setup',
      component: () => import('../views/SetupView.vue'),
      meta: { public: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/',
      component: () => import('../components/AppShell.vue'),
      children: [
        { path: '', name: 'dashboard', component: () => import('../views/DashboardView.vue') },
        { path: 'connections', name: 'connections', component: () => import('../views/ConnectionsView.vue') },
        {
          path: '',
          component: () => import('../components/ConfigWorkspace.vue'),
          children: [
            { path: 'proxy', redirect: '/nodes' },
            {
              path: 'nodes', component: () => import('../views/NodesView.vue'),
              children: [
                { path: '', name: 'nodes', component: () => import('../views/NodeGroupsView.vue') },
                { path: 'subscriptions', name: 'node-subscriptions', component: () => import('../views/NodeSubscriptionsView.vue') },
                { path: 'manual', name: 'node-manual', component: () => import('../views/NodeManualView.vue') },
              ],
            },
            { path: 'rules', name: 'routing-rules', component: () => import('../views/RulesView.vue') },
            {
              path: 'dns',
              component: () => import('../views/DNSView.vue'),
              children: [
                { path: '', name: 'dns', component: () => import('../views/DNSSettingsView.vue') },
                { path: 'log', name: 'dns-log', component: () => import('../views/DNSLogView.vue') },
              ],
            },
            { path: 'global', name: 'global-settings', component: () => import('../views/GlobalView.vue') },
            {
              path: 'config',
              component: () => import('../views/ConfigFileLayout.vue'),
              children: [
                { path: '', name: 'config', component: () => import('../views/ConfigView.vue') },
                { path: 'backups', name: 'config-backups', component: () => import('../views/BackupsView.vue') },
                { path: 'fields', name: 'config-fields', component: () => import('../views/SchemaView.vue') },
              ],
            },
          ],
        },
        { path: 'backups', redirect: (to) => ({ path: '/config/backups', query: to.query, hash: to.hash }) },
        { path: 'schema', redirect: (to) => ({ path: '/config/fields', query: to.query, hash: to.hash }) },
        { path: 'versions', name: 'versions', component: () => import('../views/VersionsView.vue') },
        { path: 'geo', name: 'geo', component: () => import('../views/GeoView.vue') },
        { path: 'diagnostics', name: 'diagnostics', component: () => import('../views/DiagnosticsView.vue') },
        { path: 'logs', name: 'logs', component: () => import('../views/LogsView.vue') },
        { path: 'settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  // DEV 组件清单不请求接口，也不依赖登录态；必须在 bootstrap 前放行。
  if (import.meta.env.DEV && to.name === 'ui-kit') return true
  const auth = useAuthStore()
  try {
    await auth.bootstrap()
  } catch {
    if (to.name !== 'login') return { name: 'login' }
    return true
  }

  if (!auth.initialized && to.name !== 'setup') {
    return { name: 'setup' }
  }
  if (auth.initialized && to.name === 'setup') {
    return auth.authenticated ? { name: 'dashboard' } : { name: 'login' }
  }
  if (auth.initialized && !auth.authenticated && !to.meta.public) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (auth.authenticated && (to.name === 'login' || to.name === 'setup')) {
    return { name: 'dashboard' }
  }
  return true
})

export default router
