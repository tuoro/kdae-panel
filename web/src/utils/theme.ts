import { Monitor, Moon, Sun } from '@lucide/vue'
import { ref } from 'vue'

export type Theme = 'system' | 'light' | 'dark'
export const THEMES = [
  { value: 'system', label: '跟随系统', icon: Monitor },
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
] as const

const KEY = 'kdae-panel:theme'
const saved = localStorage.getItem(KEY)
/** 外观记在这台设备上，默认跟随系统。main.ts 最先加载这个文件，页面画出来之前就定好。 */
export const theme = ref<Theme>(saved === 'light' || saved === 'dark' ? saved : 'system')

function apply(): void {
  const chosen = theme.value
  if (chosen === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = chosen
  // 手机浏览器地址栏的两种颜色写在 index.html 里，选了哪种就只留哪种。
  for (const bar of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    bar.media = chosen === 'system' ? `(prefers-color-scheme: ${bar.dataset.theme})` : bar.dataset.theme === chosen ? 'all' : 'not all'
  }
}
export function setTheme(value: Theme): void {
  theme.value = value
  if (value === 'system') localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, value)
  apply()
}
apply()
