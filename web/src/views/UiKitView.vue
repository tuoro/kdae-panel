<script setup lang="ts">
/* 来源仓库：tuoro/kixdns-panel（web/src/views/UiKitView.vue 的组件清单形式），提交 66fdda7458b4fcde218b30e7eae205a148c84d82；GPL-3.0。
   只在本仓库 DEV 路由下可用；按已搬来的零件重写，不进入生产构建。
   AutoUpdate 的示例会照常读一次真实的设置接口，其余零件不请求接口。 */
import { Check, Eye, EyeOff, ScrollText, TriangleAlert } from '@lucide/vue'
import { onBeforeUnmount, ref, watch } from 'vue'
import UiTabs, { type UiTabItem } from '../components/ui/UiTabs.vue'
import UiPageHeader from '../components/ui/UiPageHeader.vue'
import UiCard from '../components/ui/UiCard.vue'
import UiSelect from '../components/ui/UiSelect.vue'
import UiFacts from '../components/ui/UiFacts.vue'
import UiEmpty from '../components/ui/UiEmpty.vue'
import UiNewItemsBanner from '../components/ui/UiNewItemsBanner.vue'
import UiSkeleton from '../components/ui/UiSkeleton.vue'
import UiMenu, { type UiMenuItem } from '../components/ui/UiMenu.vue'
import UiNumber from '../components/ui/UiNumber.vue'
import UiChip from '../components/ui/UiChip.vue'
import UiSwitch from '../components/ui/UiSwitch.vue'
import UiSheet from '../components/ui/UiSheet.vue'
import UiSaveBar from '../components/ui/UiSaveBar.vue'
import UiBusy from '../components/ui/UiBusy.vue'
import AutoUpdate from '../components/AutoUpdate.vue'
import { useConfirm } from '../composables/useConfirm'
import { DAE_LOG_LEVEL_OPTIONS } from '../utils/loglevel'
import { SUBSCRIPTION_UPDATE_OPTIONS } from '../utils/autoUpdate'
import type { ScheduleStatus } from '../types/api'
import type { DiagnosticItem } from '../types/api'
import DiagnosticRow from '../components/DiagnosticRow.vue'
type Theme = 'dark' | 'light'
const theme = ref<Theme>('dark')
const themes: UiTabItem[] = [
  { value: 'dark', label: '深色' },
  { value: 'light', label: '浅色' },
]
watch(theme, (value) => { document.documentElement.dataset.theme = value }, { immediate: true })
onBeforeUnmount(() => { document.documentElement.dataset.theme = 'dark' })
const tabs: UiTabItem[] = [
  { value: 'overview', label: '运行情况' },
  { value: 'ranking', label: '查询排行' },
  { value: 'rules', label: '规则命中' },
]
const tab = ref('overview')
const segments: UiTabItem[] = [
  { value: 'all', label: '全部' },
  { value: 'error', label: '错误' },
  { value: 'warning', label: '警告' },
]
const segment = ref('all')
const text = ref('')
const errorText = ref('admin@')
const visible = ref(false)
const demoLevel = ref('info')
const demoFacts = [{ label: '最近一条', value: '15:53:07' }, { label: '警告', value: '1 条', dot: 'warn' as const }]
const demoDiagnostics: DiagnosticItem[] = [
  { id: 'geo', category: '数据', title: 'Geo 数据', level: 'warning', summary: '面板可见目录缺少 geosite.dat', suggestion: '请先到 Geo 数据页更新数据' },
  { id: 'service', category: '服务', title: 'dae 服务', level: 'ok', summary: '服务运行正常', details: ['状态：active/running'] },
]
const menuItems: UiMenuItem[] = [
  { value: 'restart', label: '重启', description: '重新加载当前配置' },
  { value: 'suspend', label: '暂停' },
  { value: 'stop', label: '停止', danger: true },
]
const menuPicked = ref('')
const switches = ref([false, true])
const chips = ref(['192.0.2.10', 'github.com'])
const sheetOpen = ref(false)
const busyStarted = ref<number | undefined>(Date.now() - 5000)
const autoStatus = ref<ScheduleStatus | null>(null)
function removeChip(chip: string): void { chips.value = chips.value.filter((item) => item !== chip) }
const numberValue = ref('12,847')
function changeNumber(): void {
  numberValue.value = numberValue.value === '12,847' ? '12,848' : '12,847'
}

const confirm = useConfirm()
async function openConfirm() {
  await confirm.ask({ title: '切换为 debug？', body: '保存前会校验配置，成功后重载 dae。', confirmLabel: '保存并重载' })
}
</script>
<template>
  <main class="ui-kit">
    <header class="ui-kit__head">
      <div>
        <h1>UI 组件清单</h1>
        <p>仅 DEV 可用。用来核对已搬零件的两套主题与各种状态；生产构建不包含本页。</p>
      </div>
      <UiTabs v-model="theme" :items="themes" label="预览主题" variant="segment" />
    </header>
    <section class="ui-kit__section">
      <h2>按钮 / 加载</h2>
      <div class="ui-kit__row">
        <button class="ui-btn ui-btn--primary" type="button">主按钮</button>
        <button class="ui-btn ui-btn--secondary" type="button">次按钮</button>
        <button class="ui-btn ui-btn--text" type="button">文字按钮</button>
        <button class="ui-btn ui-btn--danger" type="button">危险按钮</button>
        <button class="ui-btn ui-btn--critical" type="button">确认危险操作</button>
        <button class="ui-btn ui-btn--primary" type="button" disabled>禁用</button>
        <button class="ui-btn ui-btn--primary" type="button" aria-busy="true"><span class="ui-spin" aria-hidden="true"></span><span>加载中</span></button>
        <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button">小号次按钮</button>
        <button class="ui-btn ui-btn--secondary ui-btn--sm ui-btn--inline" type="button">行内按钮</button>
        <button class="ui-btn ui-btn--danger ui-btn--sm ui-btn--inline" type="button">行内危险</button>
        <button class="ui-btn ui-btn--secondary ui-btn--sm ui-btn--inline" type="button" aria-busy="true">重载中</button>
        <span class="ui-spin" aria-hidden="true"></span>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>菜单与数字</h2>
      <div class="ui-kit__row">
        <UiMenu :items="menuItems" label="示例更多操作" size="md" @select="(value) => (menuPicked = value)" />
        <UiNumber :value="numberValue" />
        <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="changeNumber">数字变化</button>
        <span v-if="menuPicked" class="ui-kit__hint">菜单选了：{{ menuPicked }}</span>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>输入框与字段错误</h2>
      <div class="ui-kit__grid">
        <div class="ui-kit__field">
          <label for="ui-kit-text">默认</label>
          <div class="ui-input"><input id="ui-kit-text" v-model="text" placeholder="输入内容" /></div>
        </div>
        <div class="ui-kit__field">
          <label for="ui-kit-password">带后缀按钮</label>
          <div class="ui-input">
            <input id="ui-kit-password" :type="visible ? 'text' : 'password'" value="demo-password" />
            <button class="ui-input__affix" type="button" :aria-label="visible ? '隐藏密码' : '显示密码'" :aria-pressed="visible" @click="visible = !visible">
              <EyeOff v-if="visible" :size="16" aria-hidden="true" /><Eye v-else :size="16" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div class="ui-kit__field">
          <label for="ui-kit-error">错误（提交或离开字段后显示）</label>
          <div class="ui-input"><input id="ui-kit-error" v-model="errorText" aria-invalid="true" aria-describedby="ui-kit-error-message" /></div>
          <p id="ui-kit-error-message" class="ui-field-error">请输入有效的用户名</p>
        </div>
        <div class="ui-kit__field">
          <label for="ui-kit-disabled">禁用</label>
          <div class="ui-input"><input id="ui-kit-disabled" value="不可编辑" disabled /></div>
        </div>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>提示条</h2>
      <div class="ui-kit__stack">
        <p class="ui-notice" role="note"><TriangleAlert :size="16" aria-hidden="true" /><span>默认提示：注意公开到网络前先配置 HTTPS 与安全 Cookie。</span></p>
        <p class="ui-notice ui-notice--off" role="status"><TriangleAlert :size="16" aria-hidden="true" /><span>中性信息：正在验证一次性初始化链接…</span></p>
        <p class="ui-notice ui-notice--err" role="alert"><TriangleAlert :size="16" aria-hidden="true" /><span>错误：用户名或密码不正确。</span></p>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>页头 / 卡片 / 下拉框</h2>
      <UiPageHeader title="日志">
        <template #meta><UiFacts :facts="demoFacts" /></template>
        <template #actions><UiSelect v-model="demoLevel" :options="DAE_LOG_LEVEL_OPTIONS" label="输出级别" /></template>
      </UiPageHeader>
      <UiCard title="卡片" desc="卡片承载可操作的整体；只是展示的数据用区块。卡片不嵌套。" flush class="ui-kit__card">
        <div class="ui-kit__row">
          <button class="ui-btn ui-btn--secondary" type="button" @click="openConfirm">打开确认框</button>
          <UiNewItemsBanner label="3 条新日志" />
        </div>
      </UiCard>
    </section>
    <section class="ui-kit__section">
      <h2>诊断行</h2>
      <UiCard flush class="ui-kit__diag">
        <DiagnosticRow v-for="item in demoDiagnostics" :key="item.id" :item="item" />
      </UiCard>
    </section>
    <section class="ui-kit__section">
      <h2>空状态 / 骨架</h2>
      <div class="ui-kit__grid">
        <UiEmpty :icon="ScrollText" title="没有符合条件的日志" desc="试试换个搜索词或级别。" />
        <div class="ui-kit__stack">
          <UiSkeleton :lines="3" label="骨架示例" />
        </div>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>标签 / 节点格</h2>
      <div class="ui-kit__stack">
        <div class="ui-kit__row">
          <span class="ui-tag">手动选择</span>
          <span class="ui-tag ui-tag--warn">已固定</span>
          <span class="ui-tag ui-tag--err">故障</span>
          <span class="ui-tag ui-tag--warn">注意</span>
          <span class="ui-tag">未知</span>
        </div>
        <div class="ui-kit__grid">
          <button class="ui-node" type="button" aria-pressed="true">
            <span class="ui-node__name">日本 03 IEPL <Check :size="14" aria-hidden="true" /></span>
            <span class="ui-node__ms">49 ms</span>
          </button>
          <button class="ui-node" type="button" aria-pressed="false">
            <span class="ui-node__name">香港 05</span>
            <span class="ui-node__ms ui-node__ms--bad">不可用</span>
          </button>
          <button class="ui-node" type="button" aria-pressed="false">
            <span class="ui-node__name">加拿大 01</span>
            <span class="ui-node__ms ui-node__ms--off">未检测</span>
          </button>
          <button class="ui-node" type="button" aria-pressed="false">
            <span class="ui-node__name">香港 01 <span class="ui-tag">无 UDP</span></span>
            <span class="ui-node__ms">38 ms</span>
          </button>
        </div>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>页签与分段</h2>
      <div class="ui-kit__stack">
        <UiTabs v-model="tab" :items="tabs" label="示例页签" />
        <p class="ui-kit__hint">当前页签：{{ tabs.find((item) => item.value === tab)?.label }}</p>
        <UiTabs v-model="segment" :items="segments" label="示例分段" variant="segment" />
        <p class="ui-kit__hint">当前分段：{{ segments.find((item) => item.value === segment)?.label }}</p>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>筛选标签与底部面板</h2>
      <div class="ui-kit__stack">
        <div class="ui-kit__row">
          <UiChip v-for="chip in chips" :key="chip" :label="`客户端 ${chip}`" @remove="removeChip(chip)" />
          <span v-if="!chips.length" class="ui-kit__hint">标签已全部去掉</span>
        </div>
        <div class="ui-kit__row">
          <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button" @click="sheetOpen = true">打开底部面板</button>
          <span class="ui-kit__hint">从底部升起；Esc、点背景或关闭按钮都能退出。</span>
        </div>
      </div>
      <UiSheet :open="sheetOpen" label="示例底部面板" @close="sheetOpen = false">
        <p class="ui-kit__hint ui-kit__sheet">面板内容放在这里；连接详情使用同一个无标题面板。</p>
      </UiSheet>
    </section>
    <section class="ui-kit__section">
      <h2>多行输入、复选框与单选列表</h2>
      <div class="ui-kit__stack">
        <span class="ui-input ui-textarea"><textarea rows="3" aria-label="多行输入示例" placeholder="一行一个值">198.51.100.10
02:42:ac:11:00:02</textarea></span>
        <div class="ui-kit__row">
          <label class="ui-checkbox"><input type="checkbox" checked><i aria-hidden="true" /><span>选中</span></label>
          <label class="ui-checkbox"><input type="checkbox"><i aria-hidden="true" /><span>没选</span></label>
        </div>
        <div class="ui-pick">
          <label><input type="radio" name="ui-kit-pick" checked><i aria-hidden="true"></i><b>绕过中国大陆</b><small>中国的域名和地址直连，其余走代理</small></label>
          <label><input type="radio" name="ui-kit-pick"><i aria-hidden="true"></i><b>全部直连</b><small>不走任何代理</small></label>
        </div>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>开关与设置行</h2>
      <div class="ui-setrows">
        <div v-for="on in [true, false]" :key="String(on)" class="ui-setrow ui-setrow--switch">
          <div class="ui-setrow__label"><span>开关<i v-if="!on" class="ui-dot ui-dot--ink" aria-hidden="true" /></span><small>{{ on ? '没改过的写「默认」。' : '改过的名字后面有墨点。' }}</small></div>
          <div class="ui-setrow__control"><UiSwitch v-model="switches[Number(on)]!" label="开关" /><small v-if="on">默认</small></div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label"><span>短框</span><small>写错时框变红，原因在框下面。</small></div>
          <div class="ui-setrow__control">
            <label class="ui-input ui-setrow__short"><input type="text" value="abc" aria-label="短框" aria-invalid="true"></label>
            <p class="ui-field-error">没有生效：格式应为 30s、500ms、1m30s</p>
          </div>
        </div>
        <div class="ui-setrow">
          <div class="ui-setrow__label"><span>带单位</span><small>单位写在框里末尾。</small></div>
          <div class="ui-setrow__control"><label class="ui-input ui-setrow__short"><input type="text" value="60" aria-label="带单位"><small>秒</small></label></div>
        </div>
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>忙碌提示与自动更新</h2>
      <div class="ui-kit__grid">
        <div class="ui-kit__stack">
          <UiBusy text="正在下载并校验" :started-at="busyStarted" />
          <UiBusy text="正在检查配置并重启 dae" />
          <UiBusy text="正在安装" :started-at="busyStarted" />
          <p class="ui-kit__hint">有 startedAt 时每秒写「已用 N 秒」；读屏只读不含秒的静态文字。</p>
        </div>
        <AutoUpdate
          v-model:status="autoStatus" endpoint="/api/v1/schedule/reload" :options="SUBSCRIPTION_UPDATE_OPTIONS"
          hint="更新时会重载 dae，已有连接不会断开。"
        />
      </div>
    </section>
    <section class="ui-kit__section">
      <h2>保存栏</h2>
      <div class="ui-kit__savebars">
        <UiSaveBar :open="true">
          <template #status><span class="ui-kit__save-dot" aria-hidden="true" /><button class="cf-save-count" type="button">已修改 1 处</button></template>
          <template #actions>
            <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button">放弃修改</button>
            <button class="ui-btn ui-btn--secondary ui-btn--sm" type="button">校验</button>
            <button class="ui-btn ui-btn--primary ui-btn--sm" type="button">保存并重载</button>
          </template>
        </UiSaveBar>
        <UiSaveBar :open="true">
          <template #status><span>正在保存</span></template>
          <template #actions><button class="ui-btn ui-btn--primary ui-btn--sm" type="button" disabled>保存并重载</button></template>
        </UiSaveBar>
        <UiSaveBar :open="true">
          <template #status><span class="ui-kit__save-error">没有通过校验</span><span class="ui-kit__hint">第 21 行：token recognition error at: '='</span></template>
          <template #actions><button class="ui-btn ui-btn--secondary ui-btn--sm" type="button">去看看</button><button class="ui-btn ui-btn--primary ui-btn--sm" type="button" disabled>保存并重载</button></template>
        </UiSaveBar>
        <UiSaveBar :open="true">
          <template #status><Check :size="16" aria-hidden="true" /><span>已保存并重载</span></template>
        </UiSaveBar>
      </div>
    </section>
  </main>
</template>
<style scoped>
.ui-kit { min-height: 100dvh; padding: var(--s-6); color: var(--l-ink); background: var(--l-canvas); font-family: var(--f-body); font-size: var(--t-3); line-height: var(--lh-base); }
.ui-kit__head { max-width: 960px; margin: 0 auto var(--s-6); display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--s-4); }
.ui-kit__head h1 { margin: 0 0 var(--s-2); font-family: var(--f-display); font-size: var(--t-5); font-weight: var(--w-heavy); line-height: var(--lh-tight); }
.ui-kit__head p { margin: 0; color: var(--l-ink-3); font-size: var(--t-2); line-height: var(--lh-base); }
.ui-kit__section { max-width: 960px; margin: 0 auto var(--s-5); padding: var(--s-5); background: var(--l-surface); border: 1px solid var(--l-hair); border-radius: var(--r-3); }
.ui-kit__section h2 { margin: 0 0 var(--s-4); font-family: var(--f-display); font-size: var(--t-4); font-weight: var(--w-bold); }
.ui-kit__row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-3); }
.ui-kit__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-4); align-items: start; }
.ui-kit__field { display: grid; gap: var(--s-1); }
.ui-kit__field > label { color: var(--l-ink-2); font-size: var(--t-2); font-weight: var(--w-medium); }
.ui-kit__stack { display: grid; gap: var(--s-4); }
.ui-kit__hint { margin: 0; color: var(--l-ink-3); font-size: var(--t-2); }
.ui-kit__savebars { display: grid; gap: var(--s-3); }
.ui-kit__save-dot { width: var(--size-dot); height: var(--size-dot); flex: 0 0 auto; border-radius: var(--r-full); background: var(--l-ink-2); }
.ui-kit__save-error { color: var(--err-l); font-weight: var(--w-medium); }
.ui-kit__sheet { padding: var(--s-4); }
@media (max-width: 640px) {
  .ui-kit { padding: var(--s-4); }
  .ui-kit__section { padding: var(--s-4); }
  .ui-kit__grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
