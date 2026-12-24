// 给 README 截图：PANEL_USER=… PANEL_PASSWORD=… node screenshots.mjs http://127.0.0.1:2023
// 对着一个有数据的面板运行；画面会公开，里面只能是演示数据。
import { chromium } from '@playwright/test'

const pages = { dashboard: '/', nodes: '/nodes', connections: '/connections', rules: '/rules?test=www.netflix.com', dns: '/dns/log', versions: '/versions' }
const browser = await chromium.launch()
const page = await browser.newPage({ baseURL: process.argv[2], viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' })
await page.goto('/login')
await page.getByLabel('用户名', { exact: true }).fill(process.env.PANEL_USER)
await page.getByLabel('密码', { exact: true }).fill(process.env.PANEL_PASSWORD)
await page.getByRole('button', { name: '登录', exact: true }).click()
await page.locator('.ui-ph').waitFor()
for (const [name, path] of Object.entries(pages)) {
  await page.goto(path)
  await page.locator('.ui-ph').waitFor()
  await page.waitForTimeout(3000) // 等数据到齐，速度要读两次才算得出来
  await page.screenshot({ path: new URL(`../docs/screenshots/${name}.png`, import.meta.url).pathname, animations: 'disabled' })
}
await browser.close()
