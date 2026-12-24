import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const configPath = join(here, '.work', 'config.dae')

const PASSWORD = 'e2e-Password-2026'
const NODE_LINK = 'trojan://demo@e2e-node.example.com:443?sni=e2e-node.example.com#E2E-01'
const NODE_LINKS = [
  NODE_LINK,
  'ss://YWVzLTI1Ni1nY206ZGVtbw@sg1.example.com:8388#SG-01',
  'vless://00000000-0000-4000-8000-000000000001@us1.example.com:443?security=reality#US-01',
].join('\n')

async function expectCardsAligned(locator: import('@playwright/test').Locator) {
  await expect.poll(async () => {
    const boxes = await locator.evaluateAll((cards) => cards.map((card) => {
      const box = card.getBoundingClientRect()
      return { top: Math.round(box.top), height: box.height }
    }))
    const rows = Map.groupBy(boxes, ({ top }) => top)
    const sharedRows = [...rows.values()].filter((row) => row.length > 1)
    if (!sharedRows.length) return Number.POSITIVE_INFINITY
    return Math.max(...sharedRows.map((row) => {
      const heights = row.map(({ height }) => height)
      return Math.max(...heights) - Math.min(...heights)
    }))
  }).toBeLessThanOrEqual(1)
}

// 一条链路走完初始化 → 概览 → 编排保存 → 退出重登：
// 这是唯一同时压到路由守卫、CSRF、配置事务与 dae 校验桩的测试，
// 步骤之间共享账号与磁盘状态，因此收在一个用例里按序执行。
test('首次初始化到编排保存的完整链路', async ({ page }) => {
  test.setTimeout(120_000)
  await test.step('通过一次性链接初始化管理员', async () => {
    await page.goto('/setup#bootstrap=e2e-bootstrap')
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
    expect((await page.request.get('/favicon.svg')).status()).toBe(200)
    await expect(page.getByRole('heading', { name: '创建管理员', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '完成初始化' })).toBeVisible()
    const password = page.getByPlaceholder('至少 12 个字符')
    await password.focus()
    await page.getByRole('button', { name: '显示密码', exact: true }).click()
    await expect(password).toBeFocused()
    await expect(page.locator('.ui-field-error')).toHaveCount(0)
    await page.getByRole('button', { name: '隐藏密码', exact: true }).click()
    await expect(password).toBeFocused()
    await expect(page.locator('.ui-field-error')).toHaveCount(0)
    await password.fill(PASSWORD)
    await page.getByLabel('确认密码', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: '完成初始化' }).click()
    // 初始化成功即已登录，落在概览
    await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
  })

  await test.step('概览呈现 systemd 桩给出的健康状态', async () => {
    const header = page.locator('.ui-ph')
    await expect(header).toContainText('运行中')
    // 版本号去掉了 "dae version " 前缀，页头事实行直接写内核版本
    await expect(header).toContainText('v1.0.6')
    await expect(header.getByRole('button', { name: '无损重载' })).toBeVisible()
    await expect(header.getByRole('button', { name: '更多操作' })).toBeVisible()
    await expect(page.locator('.ui-skeleton')).toHaveCount(0)
    // API 不可用时，新建连接卡和右侧空状态卡共享底边
    await expectCardsAligned(page.locator('.ov-grid > *'))
  })

  await test.step('无连接流水时概览不把"测不到"画成零', async () => {
    // journalctl 桩返回空日志：计数是 0；没有绑网卡时用 emptyConnectionNotice 说明原因；
    // 没有 API 时节点与流量用空状态，不编出分组或 0 流量。
    await expect(page.locator('.ov-total')).toContainText('0')
    await expect(page.locator('.ov-text').filter({ hasText: 'dae 没有绑定网卡，流量不会经过它' })).toBeVisible()
    await expect(page.getByText('流量和节点还看不到')).toBeVisible()
    await expect(page.getByText('这个版本的 dae 没有 API。')).toBeVisible()
    await expect(page.getByText('还没有分组')).toHaveCount(0)
    await expect(page.getByText('最近 15 分钟没有新建连接。')).toHaveCount(2)
  })

  await test.step('Geo 数据可从侧栏进入并持久化自定义来源', async () => {
    const mainNav = page.getByRole('navigation', { name: '主导航', exact: true })
    const dashboardLink = mainNav.getByRole('link', { name: '概览', exact: true })
    const geoLink = mainNav.getByRole('link', { name: 'Geo 数据', exact: true })
    await geoLink.click()
    await expect(page).toHaveURL(/\/geo$/)
    await expect(page.getByRole('heading', { name: 'Geo 数据', level: 1, exact: true })).toBeVisible()
    await expect(geoLink).toHaveAttribute('aria-current', 'page')
    await expect(dashboardLink).not.toHaveAttribute('aria-current', 'page')
    await expect(page.getByText('geoip.dat', { exact: true })).toBeVisible()
    await expect(page.getByText('geosite.dat', { exact: true })).toBeVisible()
    for (const width of [320, 390, 641, 900, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      const clipped = await page.locator('.sys .ui-btn').evaluateAll((buttons) =>
        buttons.filter((button) => button.scrollWidth > button.clientWidth + 1).map((button) => button.textContent?.trim()))
      expect(clipped).toEqual([])
    }
    await page.setViewportSize({ width: 1600, height: 900 })

    // 自定义来源：添加走右侧编辑栏，保存后留在页面来源列表里。
    await page.getByRole('button', { name: '添加来源', exact: true }).click()
    const editor = page.locator('form.ed')
    await editor.getByLabel('名称', { exact: true }).fill('E2E 自建规则')
    await editor.getByLabel('geoip.dat 地址', { exact: true }).fill('https://assets.example.com/geoip.dat')
    await editor.getByLabel('geoip.dat 的 SHA-256 地址', { exact: true }).fill('https://checks.example.com/geoip.dat.sha256sum')
    await editor.getByLabel('geosite.dat 地址', { exact: true }).fill('https://assets.example.com/geosite.dat')
    await editor.getByLabel('geosite.dat 的 SHA-256 地址', { exact: true }).fill('https://checks.example.com/geosite.dat.sha256sum')
    await editor.getByRole('button', { name: '保存', exact: true }).click()
    const customRow = page.locator('.cf-row.gr').filter({ hasText: 'E2E 自建规则' })
    await expect(customRow).toBeVisible()
    await expect(customRow).toContainText('assets.example.com')

    await page.reload()
    const reopenedRow = page.locator('.cf-row.gr').filter({ hasText: 'E2E 自建规则' })
    await expect(reopenedRow).toBeVisible()
    await expect(reopenedRow).toContainText('assets.example.com')

    await reopenedRow.getByRole('button', { name: 'E2E 自建规则 的操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '编辑', exact: true }).click()
    const editSheet = page.locator('form.ed')
    await expect(editSheet.getByLabel('名称', { exact: true })).toHaveValue('E2E 自建规则')
    await editSheet.getByRole('button', { name: '取消', exact: true }).click()

    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    await expect(reopenedRow).toBeVisible()
    await reopenedRow.getByRole('button', { name: 'E2E 自建规则 的操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '编辑', exact: true }).click()
    const mobileSheet = page.locator('dialog[open]')
    await expect(mobileSheet).toBeVisible()
    expect(await mobileSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobileSheet).toHaveCount(0)
    await page.setViewportSize({ width: 1600, height: 900 })

    await reopenedRow.getByRole('button', { name: 'E2E 自建规则 的操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '删除', exact: true }).click()
    await page.locator('dialog.confirm[open]').getByRole('button', { name: '删除', exact: true }).click()
    await expect(page.locator('.cf-row.gr').filter({ hasText: 'E2E 自建规则' })).toHaveCount(0)

    const residualRoute = async (route: import('@playwright/test').Route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const response = await route.fetch()
      const body = await response.json()
      await route.fulfill({
        response,
        json: {
          ...body,
          status: {
            ...body.status,
            updatable: false,
            problem: '发现上次 Geo 更新遗留的回滚点',
            residuals: [
              { path: '/etc/dae/geosite.dat.kdae-panel-previous', kind: 'rollback', size: 47_923_712, modTime: '2026-08-01T07:00:00Z', targetPath: '/etc/dae/geosite.dat', restorable: true, deletable: false },
              { path: '/etc/dae/.kdae-panel-geo-abandoned-transaction-file-with-a-long-name', kind: 'temporary', size: 24_371_200, modTime: '2026-08-01T06:00:00Z', restorable: false, deletable: true },
            ],
          },
        },
      })
    }
    await page.route('**/api/v1/dae/geo', residualRoute)
    await page.reload()
    await expect(page.getByText('/etc/dae/geosite.dat 不见了，还留着更新前的那一份。')).toBeVisible()
    await expect(page.getByRole('button', { name: '恢复', exact: true })).toBeVisible()
    await page.unroute('**/api/v1/dae/geo', residualRoute)

    const cleanupRoute = async (route: import('@playwright/test').Route) => {
      if (route.request().method() !== 'GET') return route.continue()
      const response = await route.fetch()
      const body = await response.json()
      await route.fulfill({
        response,
        json: {
          ...body,
          status: {
            ...body.status,
            updatable: false,
            residuals: [{ path: '/etc/dae/.kdae-panel-geo-abandoned-transaction-file-with-a-long-name', kind: 'temporary', size: 24_371_200, modTime: '2026-08-01T06:00:00Z', restorable: false, deletable: true }],
          },
        },
      })
    }
    await page.route('**/api/v1/dae/geo', cleanupRoute)
    await page.reload()
    await expect(page.getByText(/上次更新中断，留下了 1 个用不到的文件/)).toBeVisible()
    await expect(page.getByRole('button', { name: '清理', exact: true })).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/dae/geo', cleanupRoute)
    await page.setViewportSize({ width: 1600, height: 900 })
  })

  await test.step('导入节点并保存重载，改动落到磁盘', async () => {
    await page.route('**/api/v1/host/interfaces', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        { name: 'eth0', addresses: ['198.51.100.10/24'] },
        { name: 'eth1', addresses: ['2001:db8::10/64'] },
        { name: 'lo', addresses: ['198.51.100.20/32'] },
      ]),
    }))
    await page.goto('/dns')
    await expect(page.locator('.cf-save-dock')).toContainText('配置里没有 dns，已加入默认设置')

    const savebar = page.locator('.cf-save-dock .ui-savebar')
    await page.getByRole('link', { name: '全局设置', exact: true }).click()
    await expect(page).toHaveURL(/\/global$/)
    await expect(page.getByRole('heading', { name: '全局设置', level: 1, exact: true })).toBeVisible()
    await expect(page.locator('.desktop-nav a[aria-current="page"]')).toContainText('全局设置')
    const groupButtons = page.locator('.set-group')
    await expect(groupButtons).toHaveCount(5)

    const lanRow = page.locator('.ui-setrow').filter({ hasText: '局域网接口' })
    await lanRow.getByRole('button', { name: '添加局域网接口', exact: true }).click()
    await expect(page.getByRole('menuitem').filter({ hasText: 'eth0' })).toContainText('198.51.100.10/24')
    await page.getByRole('menuitem').filter({ hasText: 'eth0' }).click()
    await expect(lanRow).toContainText('eth0')

    const wanRow = page.locator('.ui-setrow').filter({ hasText: '广域网接口' })
    await wanRow.getByRole('button', { name: '添加广域网接口', exact: true }).click()
    await page.getByRole('menuitem').filter({ hasText: '自动识别' }).click()
    await expect(wanRow).toContainText('自动识别')

    await groupButtons.filter({ hasText: '日志与端口' }).click()
    await expect(page).toHaveURL(/\/global\?group=log$/)
    const logRow = page.locator('.ui-setrow').filter({ hasText: '日志级别' })
    await logRow.getByRole('combobox').selectOption('debug')
    await expect(savebar).toBeVisible()
    await expect(savebar).toContainText('已修改')
    await expect(logRow.locator('.ui-dot--ink')).toBeVisible()
    await page.locator('.desktop-nav').getByRole('link', { name: 'DNS', exact: true }).click()
    await expect(page).toHaveURL(/\/dns$/)
    await page.locator('.cf-up', { hasText: 'alidns' }).click()
    await page.getByLabel('地址', { exact: true }).fill('udp://1.1.1.1:53')
    await page.getByRole('button', { name: '完成', exact: true }).click()
    await page.getByRole('button', { name: '添加请求规则', exact: true }).click()
    await page.getByLabel('条件种类').selectOption('node')
    await page.getByLabel('节点域名解析', { exact: true }).fill('name_keyword: hk')
    await page.getByRole('button', { name: '完成', exact: true }).click()
    await page.locator('.desktop-nav').getByRole('link', { name: '节点', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes$/)
    await page.getByRole('button', { name: '新建分组', exact: true }).click()
    const newGroupEditor = page.locator('form.ed')
    for (const [name, problem] of [['代理', '名称只能用英文字母'], ['direct', '「direct」是 dae 的保留字'], ['proxy', '']]) {
      await newGroupEditor.getByLabel('名称', { exact: true }).fill(name)
      await newGroupEditor.getByRole('button', { name: '完成', exact: true }).click()
      if (problem) await expect(newGroupEditor.getByRole('alert').first()).toContainText(problem)
    }
    // 重名的表单分组也要拦住；取消未保存的新分组。
    await page.getByRole('button', { name: '新建分组', exact: true }).click()
    const duplicateEditor = page.locator('form.ed')
    await duplicateEditor.getByLabel('名称', { exact: true }).fill('proxy')
    await duplicateEditor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(duplicateEditor.getByRole('alert').first()).toContainText('已经有「proxy」这个分组')
    await duplicateEditor.getByRole('button', { name: '取消', exact: true }).click()
    await page.locator('dialog[open]', { hasText: '放弃没填完的修改？' }).getByRole('button', { name: '放弃', exact: true }).click()
    await expect(page.locator('.nd-card').filter({ hasText: 'proxy' })).toBeVisible()

    // 手动节点：导入、列表行、编辑栏都在新页面。
    await page.getByRole('tab', { name: '手动节点', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes\/manual$/)
    await page.getByRole('button', { name: '导入节点', exact: true }).click()
    const importSheet = page.getByRole('dialog', { name: '导入节点' })
    const importText = importSheet.getByLabel('分享链接，每行一个', { exact: true })
    await importText.fill('https://feed.example.net/sub?token=secret')
    await expect(importSheet.getByRole('alert')).toContainText('第 1 行像是网址，订阅地址请到「订阅」里添加')
    await expect(importSheet.getByRole('button', { name: '导入', exact: true })).toBeDisabled()
    await importText.fill(NODE_LINKS)
    await expect(importSheet).not.toContainText('同时加进这些分组')
    await importSheet.getByRole('button', { name: '导入 3 个节点', exact: true }).click()
    await expect(importSheet).toHaveCount(0)
    const importedRow = page.locator('.nr').filter({ hasText: 'E2E-01' })
    await expect(importedRow).toBeVisible()
    await expect(page.getByText('e2e-node.example.com:443').first()).toBeVisible()
    await importedRow.click()
    const manualEditor = page.locator('form.ed')
    await expect(manualEditor.getByLabel('名称', { exact: true })).toHaveValue('E2E-01')
    await expect(manualEditor.getByLabel('分享链接', { exact: true })).toHaveValue(NODE_LINK)
    await manualEditor.getByRole('button', { name: '取消', exact: true }).click()

    // 订阅：添加、列表行、带缓存的编辑。
    await page.getByRole('tab', { name: '订阅', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes\/subscriptions$/)
    await page.getByRole('button', { name: '添加订阅', exact: true }).click()
    const subscriptionEditor = page.locator('form.ed')
    await subscriptionEditor.getByLabel('名称', { exact: true }).fill('e2e_sub')
    await subscriptionEditor.getByLabel('地址', { exact: true }).fill('https://example.com/e2e')
    await subscriptionEditor.getByRole('button', { name: '完成', exact: true }).click()
    const subscriptionRow = page.locator('.nr').filter({ hasText: 'e2e_sub' })
    await expect(subscriptionRow).toBeVisible()
    await expect(subscriptionRow).toContainText('保存后读取')
    await subscriptionRow.click()
    const subscriptionEdit = page.locator('form.ed')
    await subscriptionEdit.getByLabel('地址', { exact: true }).fill('https-file://example.com/e2e-updated')
    await subscriptionEdit.getByRole('button', { name: '完成', exact: true }).click()
    await expect(subscriptionRow).toContainText('example.com')

    await page.locator('.desktop-nav').getByRole('link', { name: '节点', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes$/)
    const proxyCard = page.locator('.nd-card').filter({ hasText: 'proxy' })
    await proxyCard.getByRole('button', { name: '编辑 proxy', exact: true }).click()
    const groupEditor = page.locator('form.ed')
    await expect(groupEditor).toContainText('没有条件，用全部节点')
    // 空的条件下不能保存；去掉最后一组条件就回到「全部节点」。
    await groupEditor.getByRole('button', { name: '添加条件', exact: true }).click()
    await groupEditor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(groupEditor.getByRole('alert').first()).toContainText('这里还没有填')
    await groupEditor.getByRole('button', { name: '去掉这个条件', exact: true }).click()
    await expect(groupEditor).toContainText('没有条件，用全部节点')
    await groupEditor.getByRole('button', { name: '添加条件', exact: true }).click()
    await groupEditor.getByRole('button', { name: '添加订阅', exact: true }).click()
    await page.getByRole('menuitem', { name: 'e2e_sub', exact: true }).click()
    await groupEditor.getByRole('button', { name: '添加条件', exact: true }).click()
    const secondCondition = groupEditor.getByRole('group', { name: '条件 2' })
    await secondCondition.getByLabel('条件种类').selectOption('name')
    await groupEditor.getByRole('button', { name: '添加', exact: true }).click()
    const picker = page.getByRole('dialog', { name: '选择节点' })
    await picker.getByRole('checkbox', { name: 'E2E-01', exact: true }).check()
    await picker.getByRole('button', { name: '确定', exact: true }).click()
    await groupEditor.getByRole('button', { name: '延迟偏移', exact: true }).click()
    const latencyInput = groupEditor.getByLabel('延迟偏移（毫秒）', { exact: true })
    await latencyInput.fill('abc')
    await groupEditor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(groupEditor.getByRole('alert').filter({ hasText: '要填数字' })).toBeVisible()
    await latencyInput.fill('200')
    await groupEditor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(proxyCard).toContainText('订阅 e2e_sub')
    await expect(proxyCard).toContainText('节点 E2E-01')

    await page.setViewportSize({ width: 390, height: 844 })
    await proxyCard.getByRole('button', { name: '编辑 proxy', exact: true }).click()
    const mobileGroupSheet = page.getByRole('dialog', { name: '分组 proxy' })
    await expect(mobileGroupSheet).toBeVisible()
    expect(await mobileGroupSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileGroupSheet.getByRole('button', { name: '添加', exact: true }).click()
    const mobilePicker = page.getByRole('dialog', { name: '选择节点' })
    await expect(mobilePicker).toBeVisible()
    await expect(mobilePicker.getByRole('checkbox', { name: 'E2E-01', exact: true })).toBeChecked()
    await mobilePicker.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobilePicker).toHaveCount(0)
    await expect(mobileGroupSheet).toBeVisible()
    await expect(mobileGroupSheet.getByRole('button', { name: '添加', exact: true })).toBeFocused()
    await mobileGroupSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobileGroupSheet).toHaveCount(0)
    await page.setViewportSize({ width: 1600, height: 900 })

    await page.getByRole('link', { name: '分流规则', exact: true }).click()
    await expect(page).toHaveURL(/\/rules$/)
    const rulesCard = page.locator('.cf-stack > .cf-card')
    await rulesCard.getByRole('button', { name: '添加规则', exact: true }).click()
    const ruleEditor = page.locator('.ed')
    await ruleEditor.getByLabel('域名', { exact: true }).fill('geosite:gfw')
    await expect(ruleEditor.getByLabel('去向', { exact: true })).toHaveValue('proxy')
    await ruleEditor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(rulesCard).toContainText('geosite:gfw')
    await expect(rulesCard).toContainText('proxy')

    await page.getByRole('button', { name: '方案', exact: true }).click()
    await page.getByRole('menuitem', { name: '另存为方案', exact: true }).click()
    const planSheet = page.getByRole('dialog', { name: '另存为方案' })
    await planSheet.getByLabel('方案名称').fill('家庭网络')
    await planSheet.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByRole('button', { name: '方案：家庭网络', exact: true })).toBeVisible()

    await page.locator('.cf-save-dock').getByRole('button', { name: '保存并重载', exact: true }).click()
    await expect(page.locator('.cf-save-dock')).toContainText('已保存并重载')

    // 面板宣称保存成功，磁盘上必须真的有这一行——这是配置事务的最终断言
    const saved = readFileSync(configPath, 'utf8')
    expect(saved).toContain(NODE_LINK)
    expect(saved).toContain(`E2E-01: '${NODE_LINK}'`)
    expect(saved).toContain("e2e_sub: 'https-file://example.com/e2e-updated'")
    expect(saved).toContain('filter: subtag(e2e_sub) && name(E2E-01)')
    expect(saved).toContain('domain(geosite:gfw) -> proxy')
    expect(saved).toContain('log_level: debug')
    expect(saved).toContain('lan_interface: eth0')
    expect(saved).toContain('wan_interface: auto')
    expect(saved).toContain("alidns: 'udp://1.1.1.1:53'")
    expect(saved).toContain('node(name_keyword:hk) -> alidns')

    await page.goto('/')
    await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
    const header = page.locator('.ui-ph')
    await expect(header).toContainText('运行中')
    await expect(header).toContainText('v1.0.6')
    await expect(page.locator('.ui-skeleton')).toHaveCount(0)
    // 服务控制在页头：无损重载常驻，其余动作收进菜单；停止用危险色区分。
    await page.getByRole('button', { name: '更多操作' }).click()
    const menu = page.getByRole('menu')
    await expect(menu.getByRole('menuitem')).toHaveCount(3)
    await expect(menu.getByRole('menuitem').nth(0)).toHaveText('重启')
    await expect(menu.getByRole('menuitem').nth(1)).toHaveText('暂停')
    await expect(menu.getByRole('menuitem').nth(2)).toHaveText('停止')
    await expect(menu.getByRole('menuitem').nth(2)).toHaveClass(/ui-menu__item--danger/)
    await menu.getByRole('menuitem', { name: '暂停', exact: true }).click()
    await page.getByRole('button', { name: '确认暂停' }).click()
    await expect(header).toContainText('已暂停')
    await expect(page.locator('.ui-notice').filter({ hasText: '代理流量已停止处理，dae 进程还在运行。' })).toBeVisible()
    await expect(page.getByRole('button', { name: '恢复运行' })).toBeVisible()
    await page.getByRole('button', { name: '更多操作' }).click()
    await expect(page.getByRole('menu').getByRole('menuitem')).toHaveCount(2)
    await expect(page.getByRole('menu').getByRole('menuitem', { name: '暂停', exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '恢复运行' }).click()
    await expect(page.locator('.ui-notice').filter({ hasText: '代理流量已停止处理，dae 进程还在运行。' })).toHaveCount(0)
    await expect(header).toContainText('运行中')
    await expect(page.getByRole('button', { name: '重载完成' })).toBeVisible()
    await page.getByRole('button', { name: '无损重载' }).waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    const actions = page.locator('.ui-ph__actions')
    await expect(actions.getByRole('button', { name: '无损重载' })).toHaveClass(/ui-btn--secondary/)
    await expect(actions.getByRole('button', { name: '更多操作' })).toBeVisible()
    const actionBoxes = await actions.locator(':scope > button, :scope > .ui-menu-host').evaluateAll((elements) => elements.map((element) => {
      const rect = element.getBoundingClientRect()
      return { top: rect.top, height: rect.height }
    }))
    expect(new Set(actionBoxes.map((box) => Math.round(box.top))).size).toBe(1)
    expect(actionBoxes.every((box) => box.height >= 30 && box.height <= 44)).toBe(true)
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(horizontalOverflow).toBeLessThanOrEqual(1)
    await page.setViewportSize({ width: 1600, height: 900 })
  })

  await test.step('配置文件页：保存栏状态、差异、错误行、页签保留、重定向与字段说明', async () => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/config')
    await expect(page.getByRole('heading', { name: '配置文件', level: 1, exact: true })).toBeVisible()
    await expect(page.getByRole('tablist', { name: '配置文件', exact: true })).toBeVisible()
    const editor = page.locator('.cf-input')
    await expect(editor).toHaveValue(/global \{/)
    const originalRaw = await editor.inputValue()
    const savebar = page.locator('.cf-save-dock .ui-savebar')

    await editor.fill(`${originalRaw}\n# 切换草稿保留\n`)
    await expect(savebar).toContainText('已修改 1 处')
    await page.getByRole('tab', { name: '备份', exact: true }).click()
    await expect(page).toHaveURL(/\/config\/backups$/)
    await expect(page.locator('.desktop-nav a[aria-current]')).toContainText('配置文件')
    await page.getByRole('tab', { name: '原文', exact: true }).click()
    await expect(page).toHaveURL(/\/config$/)
    await expect(editor).toHaveValue(/# 切换草稿保留/)
    await editor.fill(originalRaw)
    await expect(savebar).toHaveCount(0)

    // 末尾连按 25 次回车再打字：最后一行必须滚到保存栏顶边之上
    await editor.evaluate((element) => {
      const field = element as HTMLTextAreaElement
      field.focus()
      field.setSelectionRange(field.value.length, field.value.length)
    })
    for (let index = 0; index < 25; index += 1) await page.keyboard.press('Enter')
    await page.keyboard.type('# 末尾打字')
    await expect(savebar).toContainText('已修改')
    const bottomGeometry = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.cf-code__row')]
      const last = rows.at(-1)?.getBoundingClientRect()
      const bar = document.querySelector('.cf-save-dock .ui-savebar')?.getBoundingClientRect()
      const field = document.querySelector<HTMLTextAreaElement>('.cf-input')
      return { lastBottom: last?.bottom ?? 0, barTop: bar?.top ?? 0, ended: field?.value.endsWith('# 末尾打字') ?? false }
    })
    expect(bottomGeometry.ended).toBe(true)
    expect(bottomGeometry.lastBottom).toBeLessThanOrEqual(bottomGeometry.barTop + 0.5)
    expect(await page.locator('.cf-code').evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('none')
    expect(await page.evaluate(() => {
      const bar = document.querySelector('.cf-save-dock .ui-savebar')?.getBoundingClientRect()
      if (!bar) return false
      const hit = document.elementFromPoint(window.innerWidth / 2, bar.top - 8)
      return !hit?.closest('.cf-save-dock')
    })).toBe(true)
    await editor.fill(originalRaw)
    await expect(savebar).toHaveCount(0)
    await page.setViewportSize({ width: 1600, height: 900 })

    await editor.fill(`${originalRaw}\n# 校验状态\n`)
    await page.route('**/api/v1/config/validate', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250))
      await route.continue()
    })
    await savebar.getByRole('button', { name: '校验', exact: true }).click()
    await expect(savebar).toContainText('正在校验')
    await expect(savebar).toContainText('通过了 dae 的校验', { timeout: 5000 })
    await page.unroute('**/api/v1/config/validate')

    await page.route('**/api/v1/config/validate', (route) => route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'validate_failed', message: 'E2E 校验网络失败' } }),
    }))
    await savebar.getByRole('button', { name: '校验', exact: true }).click()
    await expect(savebar).toContainText('校验失败')
    await expect(savebar).toContainText('E2E 校验网络失败')
    await expect(savebar).not.toContainText('保存失败')
    await page.unroute('**/api/v1/config/validate')

    // 造出 21 行以上的错误草稿，验证 422 行号、去看看和同一行连点两次
    const padded = `${originalRaw}${'\n'.repeat(Math.max(0, 24 - originalRaw.split('\n').length))}\n# error\n`
    await editor.fill(padded)
    await page.route('**/api/v1/config/validate', (route) => route.fulfill({
      status: 422,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'configuration_invalid', message: "dae 配置校验失败: failed to parse config file /etc/dae/.kdae-panel-1.dae:\nline 21:0 token recognition error at: '='" } }),
    }))
    await savebar.getByRole('button', { name: '校验', exact: true }).click()
    await expect(savebar).toContainText('没有通过校验')
    await expect(savebar).toContainText("第 21 行：token recognition error at: '='")
    await expect(savebar.getByRole('button', { name: '保存并重载', exact: true })).toBeDisabled()
    // 校验没通过时立即标红，不需要先去点「去看看」
    await expect(page.locator('.cf-code__row[data-line="21"]')).toHaveClass(/is-error/)
    const goButton = savebar.getByRole('button', { name: '去看看', exact: true })
    const checkJump = async () => {
      await expect(page).toHaveURL(/\/config$/)
      await expect.poll(async () => page.evaluate(() => {
        const field = document.querySelector<HTMLTextAreaElement>('.cf-input')
        if (!field || document.activeElement !== field) return -1
        return field.value.slice(0, field.selectionStart ?? 0).split('\n').length
      })).toBe(21)
      await expect(page.locator('.cf-code__row[data-line="21"]')).toHaveClass(/is-error/)
    }
    await goButton.click()
    await checkJump()
    await goButton.click()
    await checkJump()
    await editor.fill(`${originalRaw}\n# fixed\n`)
    await expect(page.locator('.cf-code__row.is-error')).toHaveCount(0)
    await expect(savebar.getByRole('button', { name: '保存并重载', exact: true })).toBeEnabled()
    await page.unroute('**/api/v1/config/validate')

    await page.route('**/api/v1/config', async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'configuration_apply_failed', message: 'E2E 重载失败' } }) })
    })
    await savebar.getByRole('button', { name: '保存并重载', exact: true }).click()
    await expect(savebar).toContainText('保存失败')
    await expect(savebar).toContainText('E2E 重载失败')
    await page.unroute('**/api/v1/config')
    await page.route('**/api/v1/config', async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: { code: 'configuration_conflict', message: '配置已变化' } }) })
    })
    await savebar.getByRole('button', { name: '保存并重载', exact: true }).click()
    await expect(savebar).toContainText('配置文件在别处改过')
    await savebar.getByRole('button', { name: '重新读取', exact: true }).click()
    const conflictDialog = page.getByRole('alertdialog')
    await expect(conflictDialog).toContainText('会丢掉')
    await conflictDialog.getByRole('button', { name: '取消', exact: true }).click()
    await savebar.getByRole('button', { name: '重新读取', exact: true }).click()
    await conflictDialog.getByRole('button', { name: '重新读取', exact: true }).click()
    await expect(editor).toHaveValue(originalRaw)
    await expect(savebar).toHaveCount(0)
    await page.unroute('**/api/v1/config')

    await editor.fill(`${originalRaw}\n# 保存状态\n`)
    await page.route('**/api/v1/config', async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      await new Promise((resolve) => setTimeout(resolve, 300))
      await route.continue()
    })
    await savebar.getByRole('button', { name: '保存并重载', exact: true }).click()
    await expect(savebar).toContainText('正在保存')
    await expect(savebar).toContainText('已保存并重载', { timeout: 5000 })
    await page.unroute('**/api/v1/config')
    await expect(savebar).toHaveCount(0, { timeout: 5000 })

    await editor.fill(`${originalRaw}\n# 仅保存状态\n`)
    await savebar.getByRole('button', { name: '更多保存操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '仅保存', exact: true }).click()
    await expect(savebar).toContainText('已保存，还没重载', { timeout: 5000 })
    await expect(savebar).toHaveCount(0, { timeout: 5000 })

    await page.getByRole('tab', { name: '字段说明', exact: true }).click()
    await expect(page).toHaveURL(/\/config\/fields$/)
    const outline = {
      version: 'v9.9.9', leaves: [], structure: [
        { name: 'Global', mapping: 'global', structure: [
          { name: 'LogLevel', mapping: 'log_level', type: 'string', defaultValue: 'info', desc: 'english log desc' },
          { name: 'Extra', mapping: 'extra', required: true, isArray: true },
        ] },
        { name: 'Dns', mapping: 'dns', structure: [{ name: 'Upstream', mapping: 'upstream', type: 'config.KeyableString' }] },
        { name: 'Subscription', mapping: 'subscription', type: 'config.KeyableString', desc: 'Subscriptions defined here will be resolved as nodes.' },
        { name: 'Node', mapping: 'node', type: 'config.KeyableString', desc: 'Nodes defined here will be merged.' },
      ],
    }
    let outlineCalls = 0
    await page.route('**/api/v1/dae/outline', (route) => { outlineCalls += 1; return route.fulfill({ contentType: 'application/json', body: JSON.stringify(outline) }) })
    await page.getByRole('tab', { name: '原文', exact: true }).click()
    await page.getByRole('tab', { name: '字段说明', exact: true }).click()
    await expect(page.locator('.cf-field')).toHaveCount(5)
    await expect(page.locator('.cf-field', { hasText: 'extra' })).toContainText('必填 · 可重复')
    await expect(page.locator('.cf-field', { hasText: 'log_level' })).toContainText('global.')
    await expect(page.locator('.cf-field', { hasText: 'upstream' })).toContainText('dns.')
    await expect(page.locator('.cf-field', { hasText: 'subscription' })).toContainText('subscription')
    await expect(page.locator('.cf-field__name').filter({ hasText: /^node$/ })).toBeVisible()
    await expect(page.locator('.desktop-nav a[aria-current]')).toContainText('配置文件')
    await page.getByLabel('搜索字段').fill('日志级别')
    await expect(page.locator('.cf-field')).toHaveCount(1)
    await expect(page.locator('.cf-field')).toContainText('log_level')
    await expect(page.locator('.cf-field')).toContainText('越靠后越详细。')
    await page.getByLabel('搜索字段').fill('')
    await expect(page.locator('.cf-fields-foot')).toContainText('由当前安装的 dae 给出 · v9.9.9')
    await page.getByRole('button', { name: '重新探测', exact: true }).click()
    await expect.poll(() => outlineCalls).toBeGreaterThan(1)
    await page.unroute('**/api/v1/dae/outline')

    await page.route('**/api/v1/config', (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 'configuration_not_found', message: 'not found' } }) })
    })
    await page.goto('/config')
    await expect(page.locator('.cf-save-dock .ui-savebar')).toContainText('还没有配置文件，已准备好初始内容')
    await page.unroute('**/api/v1/config')

    await page.goto('/backups')
    await expect(page).toHaveURL(/\/config\/backups$/)
    await page.goto('/schema')
    await expect(page).toHaveURL(/\/config\/fields$/)
  })

  await test.step('配置备份：命名导入导出、对比恢复、丢弃草稿确认和批量删除', async () => {
    type Backup = { id: string; hash: string; size: number; createdAt: string; sourcePath: string; name?: string; note?: string; dnsVersions: number; routingVersions: number }
    const now = new Date().toISOString()
    let backups: Backup[] = [
      { id: 'b1', hash: 'h1', size: 3072, createdAt: now, sourcePath: '/etc/dae/config.dae', name: 'E2E 稳定配置', note: 'E2E 回档测试', dnsVersions: 1, routingVersions: 1 },
      { id: 'b2', hash: 'h2', size: 2048, createdAt: now, sourcePath: '/etc/dae/config.dae', name: 'E2E 批量配置', note: '', dnsVersions: 1, routingVersions: 1 },
      { id: 'b3', hash: 'h3', size: 1024, createdAt: now, sourcePath: '/etc/dae/config.dae', dnsVersions: 1, routingVersions: 1 },
    ]
    let nextID = 4
    const backupRequests: string[] = []
    const previewFor = (backup: Backup) => ({
      backup, currentHash: 'current-hash', currentPresent: true,
      same: backup.id === 'b3', configSame: backup.id === 'b2', versionsSame: backup.id === 'b1',
      valid: true, diff: backup.id === 'b1' ? [
        { kind: 'context', oldLine: 1, newLine: 1, text: 'global {' },
        { kind: 'remove', oldLine: 2, text: '  old: 1' },
        { kind: 'add', newLine: 2, text: '  new: 2' },
      ] : [], diffTruncated: false,
    })
    const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(body) })
    await page.route('**/api/v1/config/backups**', async (route) => {
      const request = route.request(); const url = new URL(request.url()); const method = request.method()
      backupRequests.push(`${method} ${url.pathname}${url.search}`)
      if (url.pathname === '/api/v1/config/backups' && method === 'GET') return route.fulfill(json(backups))
      if (url.pathname === '/api/v1/config/backups' && method === 'POST') {
        const payload = request.postDataJSON() as { name: string; note?: string }
        const created: Backup = { id: `b${nextID++}`, hash: `h${nextID}`, size: 3072, createdAt: now, sourcePath: '/etc/dae/config.dae', name: payload.name, note: payload.note, dnsVersions: 1, routingVersions: 1 }
        backups = [created, ...backups]; return route.fulfill(json(created, 201))
      }
      if (url.pathname === '/api/v1/config/backups/import' && method === 'POST') {
        const created: Backup = { id: `b${nextID++}`, hash: 'imported', size: 1200, createdAt: now, sourcePath: '/etc/dae/config.dae', name: 'e2e-import', note: '', dnsVersions: 0, routingVersions: 0 }
        backups = [created, ...backups]; return route.fulfill(json(created, 201))
      }
      if (method === 'PUT') {
        const id = url.pathname.split('/').pop(); const payload = request.postDataJSON() as { name: string; note?: string }
        backups = backups.map((item) => item.id === id ? { ...item, name: payload.name, note: payload.note } : item)
        return route.fulfill(json(backups.find((item) => item.id === id)))
      }
      if (method === 'DELETE') {
        const id = url.pathname.split('/').pop(); backups = backups.filter((item) => item.id !== id)
        return route.fulfill({ status: 204 })
      }
      if (url.pathname.endsWith('/preview') && method === 'GET') {
        const id = url.pathname.split('/').slice(-2, -1)[0]
        const backup = backups.find((item) => item.id === id)
        return backup ? route.fulfill(json(previewFor(backup))) : route.fulfill(json({ error: { message: 'not found' } }, 404))
      }
      if (url.pathname.endsWith('/restore') && method === 'POST') {
        return route.fulfill(json({ hash: 'restored-hash', applied: true, deferred: false, savedAt: now, rolledBack: false }))
      }
      if (url.pathname.endsWith('/export') && method === 'GET') {
        return route.fulfill({ status: 200, headers: { 'Content-Disposition': `attachment; filename="${url.searchParams.get('format') === 'dae' ? 'backup.dae' : 'backup.kdae'}"`, 'Content-Type': 'application/octet-stream' }, body: 'backup-bytes' })
      }
      return route.fulfill(json({ error: { message: `unexpected ${method} ${url.pathname}` } }, 500))
    })

    await page.goto('/config/backups')
    await expect(page.getByRole('heading', { name: '配置文件', level: 1, exact: true })).toBeVisible()
    await expect(page.locator('.bk-row')).toHaveCount(3)
    await expect(page.locator('.bk-row', { hasText: 'E2E 稳定配置' })).toContainText('E2E 回档测试')

    await page.getByRole('button', { name: '备份现在的配置', exact: true }).click()
    const editorSheet = page.getByRole('dialog', { name: '备份现在的配置' })
    await expect(editorSheet).toBeVisible()
    // 只有磁盘外自动补的默认 DNS，不算用户改动：备份框不提示会丢掉修改
    await expect(editorSheet).not.toContainText('不含还没保存')
    await expect(editorSheet.getByRole('button', { name: '关闭', exact: true })).toHaveCount(0)
    await expect(editorSheet.getByLabel('备注')).toHaveJSProperty('tagName', 'TEXTAREA')
    await expect(editorSheet.getByLabel('备注')).toHaveAttribute('maxlength', '500')
    await editorSheet.getByRole('button', { name: '保存', exact: true }).click()
    await expect(editorSheet).toContainText('请填写名称')
    await editorSheet.getByLabel('名称').fill('E2E 已命名配置')
    await editorSheet.getByLabel('备注').fill('新备份备注')
    await editorSheet.getByRole('button', { name: '保存', exact: true }).click()
    await expect(editorSheet).toHaveCount(0)
    const namedRow = page.locator('.bk-row', { hasText: 'E2E 已命名配置' })
    await expect(namedRow).toContainText('新备份备注')

    const stableRow = page.locator('.bk-row', { hasText: 'E2E 稳定配置' })
    await stableRow.getByRole('button', { name: 'E2E 稳定配置 的操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '改名称和备注', exact: true }).click()
    const editSheet = page.getByRole('dialog', { name: '修改名称和备注' })
    await editSheet.getByLabel('名称').fill('E2E 改动配置')
    await editSheet.getByRole('button', { name: '保存', exact: true }).click()
    await expect(editSheet).toHaveCount(0)
    await expect(page.locator('.bk-row', { hasText: 'E2E 改动配置' })).toContainText('E2E 回档测试')

    const exportRow = page.locator('.bk-row', { hasText: 'E2E 改动配置' })
    await exportRow.getByRole('button', { name: 'E2E 改动配置 的操作', exact: true }).click()
    const packageDownload = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: '导出配置包', exact: true }).click()
    expect((await packageDownload).suggestedFilename()).toBe('backup.kdae')
    await exportRow.getByRole('button', { name: 'E2E 改动配置 的操作', exact: true }).click()
    const daeDownload = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: '导出 dae 配置', exact: true }).click()
    expect((await daeDownload).suggestedFilename()).toBe('backup.dae')
    expect(backupRequests.some((item) => item.endsWith('/export?format=dae'))).toBe(true)

    await page.locator('input[type=file]').setInputFiles({ name: 'e2e-import.dae', mimeType: 'text/plain', buffer: Buffer.from('global {}\n') })
    await expect(page.locator('.bk-row', { hasText: 'e2e-import' })).toBeVisible()

    await page.locator('.bk-row', { hasText: 'E2E 批量配置' }).getByRole('button', { name: '对比', exact: true }).click()
    const versionSheet = page.getByRole('dialog', { name: '对比备份' })
    await expect(versionSheet).toContainText('配置相同，只是分流规则或 DNS 的方案不同，恢复会一起换回来。')
    await expect(versionSheet.getByRole('button', { name: '关闭', exact: true })).toHaveCount(1)
    await versionSheet.getByRole('button', { name: '关闭', exact: true }).click()
    await expect(versionSheet).toHaveCount(0)

    // 草稿有修改时恢复必须先确认；取消后草稿和面板都保留
    await page.getByRole('tab', { name: '原文', exact: true }).click()
    const editor = page.locator('.cf-input')
    const originalRaw = await editor.inputValue()
    await editor.fill(`${originalRaw}\n# 待恢复草稿\n`)
    await page.getByRole('tab', { name: '备份', exact: true }).click()
    await expect(page.locator('.cf-save-dock')).toContainText('已修改')
    // 有真正未保存的修改时，备份对话框才提示
    await page.getByRole('button', { name: '备份现在的配置', exact: true }).click()
    const dirtyEditorSheet = page.getByRole('dialog', { name: '备份现在的配置' })
    await expect(dirtyEditorSheet).toContainText('不含还没保存的 1 处修改')
    await dirtyEditorSheet.getByRole('button', { name: '取消', exact: true }).click()
    const changedRow = page.locator('.bk-row', { hasText: 'E2E 改动配置' })
    await changedRow.getByRole('button', { name: '对比', exact: true }).click()
    const compareSheet = page.getByRole('dialog', { name: '对比备份' })
    await expect(compareSheet).toContainText('当前配置删除')
    await expect(compareSheet).toContainText('这份备份新增')
    await compareSheet.getByRole('button', { name: '恢复并重载', exact: true }).click()
    const restoreConfirm = page.getByRole('alertdialog')
    await expect(restoreConfirm).toContainText('恢复后，还没保存的')
    await expect(restoreConfirm).toContainText('修改会丢掉')
    await restoreConfirm.getByRole('button', { name: '取消', exact: true }).click()
    await expect(compareSheet).toBeVisible()
    await compareSheet.getByRole('button', { name: '关闭', exact: true }).last().click()
    await page.getByRole('tab', { name: '原文', exact: true }).click()
    await expect(editor).toHaveValue(/# 待恢复草稿/)
    await page.getByRole('tab', { name: '备份', exact: true }).click()
    await page.locator('.bk-row', { hasText: 'E2E 改动配置' }).getByRole('button', { name: '对比', exact: true }).click()
    await page.getByRole('dialog', { name: '对比备份' }).getByRole('button', { name: '恢复并重载', exact: true }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: '恢复并重载', exact: true }).click()
    await expect(page.getByRole('dialog', { name: '对比备份' })).toHaveCount(0)
    await expect(page.locator('.cf-list-notice')).toContainText('已恢复并重载')
    await page.getByRole('tab', { name: '原文', exact: true }).click()
    await expect(editor).toHaveValue(originalRaw)
    await page.getByRole('tab', { name: '备份', exact: true }).click()

    // 进入选择模式、全选并批量删除
    await page.getByRole('button', { name: '更多备份操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '选择多份删除', exact: true }).click()
    await expect(page.locator('.bk-all')).toContainText('全选')
    await expect(page.locator('.bk-all')).not.toContainText('已选')
    await page.locator('.bk-all input[type=checkbox]').check()
    const selectedCount = await page.locator('.bk-row .bk-check:checked').count()
    expect(selectedCount).toBeGreaterThan(1)
    await page.getByRole('button', { name: `删除 ${selectedCount} 份`, exact: true }).click()
    const deleteDialog = page.getByRole('alertdialog')
    await expect(deleteDialog).toContainText(`将删除已选择的 ${selectedCount} 份备份`)
    await deleteDialog.getByRole('button', { name: `删除 ${selectedCount} 份`, exact: true }).click()
    await expect(page.getByText('还没有备份')).toBeVisible()
    await page.unroute('**/api/v1/config/backups**')
  })

  await test.step('全局设置：填错、恢复默认、接口、搜索和改不了的写法', async () => {
    const lines = [
      'global {', '  lan_interface: eth0', '  auto_config_kernel_parameter: true', '  log_level: debug', '  check_interval: 60s',
      '  tls_fragment_interval: 10-20', '  tls_fragment_interval: 10-30', '  enable_local_tcp_fast_redirect: true', '  future_key: 1', '  what is this', '}',
      'dns {', '  upstream {', "    alidns: 'udp://198.51.100.53:53'", '  }', '}', '',
    ]
    const content = lines.join('\n')
    // 不给 auto_config_kernel_parameter，当作当前的 dae 不认识它
    const outline = [
      ['lan_interface'], ['wan_interface'], ['log_level', 'info'], ['check_interval', '30s'], ['check_tolerance', '0'], ['tls_fragment_length', '50-100'],
      ['tls_fragment_interval', '10-20'], ['enable_local_tcp_fast_redirect', 'false'], ['bpf_conn_state_map_size', '262144'],
    ].map(([mapping, defaultValue]) => ({ mapping, defaultValue }))
    await page.route('**/api/v1/dae/outline', (route) => route.fulfill({ json: { version: 'v9.9.9', leaves: [], structure: [{ mapping: 'global', structure: outline }] } }))
    await page.route('**/api/v1/config', (route) => route.fulfill({
      json: { path: '/etc/dae/config.dae', content, hash: 'global-e2e', size: content.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z' },
    }))
    await page.goto('/global')
    const row = (label: string) => page.locator('.ui-setrow').filter({ has: page.getByText(label, { exact: true }) })
    const openGroup = (label: string) => page.locator('.set-group').filter({ hasText: label }).click()
    const savebar = page.locator('.ui-savebar')
    await expect(page.locator('.ui-facts')).toContainText('每 60 秒')

    // 当前的 dae 不认识的、已经不起作用的，只在写了时出现，只能去掉
    await expect(row('自动配置内核参数')).toContainText('当前的 dae 不认识这一项')
    await row('自动配置内核参数').getByRole('button', { name: '去掉', exact: true }).click()
    await expect(row('自动配置内核参数')).toHaveCount(0)
    await expect(savebar).toContainText('已修改 1 处')
    await openGroup('连接与 TLS')
    await expect(row('本机 TCP 快速重定向')).toContainText('已经不起作用')
    await expect(page.locator('.ui-setrow')).toHaveCount(3)

    // 填错：框变红、内容留着、不写进草稿；改对了才写
    const length = row('分片长度').getByRole('textbox')
    await length.fill('100-50')
    await length.blur()
    await expect(length).toHaveAttribute('aria-invalid', 'true')
    await expect(length).toHaveValue('100-50')
    await expect(row('分片长度').getByRole('alert')).toContainText('没有生效：')
    await expect(savebar).toContainText('已修改 1 处')
    await length.fill('60-80')
    await length.blur()
    await expect(row('分片长度').getByRole('alert')).toHaveCount(0)
    await expect(savebar).toContainText('已修改 2 处')

    // 恢复默认；默认值以当前的 dae 为准
    await openGroup('日志与端口')
    await expect(row('连接表容量').getByRole('textbox')).toHaveAttribute('placeholder', '262144')
    await row('日志级别').getByRole('button', { name: '日志级别恢复默认' }).click()
    await expect(row('日志级别').getByRole('combobox')).toHaveValue('info')
    await expect(row('日志级别')).toContainText('默认')
    await expect(row('日志级别').getByLabel('已修改，还没保存')).toBeVisible()

    // 接口：菜单里选、自己填、和自动识别互斥
    await openGroup('网络接口')
    const pick = async (label: string, item: string) => {
      await row(label).getByRole('button', { name: `添加${label}` }).click()
      await page.getByRole('menuitem').filter({ hasText: item }).click()
    }
    await pick('局域网接口', 'eth1')
    await pick('局域网接口', '输入接口名')
    await page.keyboard.type('wg 0')
    await page.keyboard.press('Enter')
    await expect(row('局域网接口').getByRole('alert')).toContainText('没有生效：')
    await row('局域网接口').getByLabel('接口名', { exact: true }).fill('wg0')
    await page.keyboard.press('Enter')
    await expect(row('局域网接口').locator('.ui-chip')).toHaveText(['eth0', 'eth1', 'wg0'])
    // 回车只是填完，不会顺带把「添加」菜单又打开
    await expect(page.getByRole('menu')).toHaveCount(0)
    await pick('广域网接口', 'eth0')
    await pick('广域网接口', '自动识别')
    await expect(row('广域网接口').locator('.ui-chip')).toHaveText(['自动识别'])

    // 搜索键名、说明，跨分组列出
    const search = page.getByLabel('搜索设置')
    await search.fill('TLS_fragment')
    await expect(page.locator('.ui-setrow code')).toHaveText(['tls_fragment_length', 'tls_fragment_interval'])
    await search.fill('没有这个设置')
    await expect(page.locator('.set-pane')).toHaveText('没有找到匹配的设置')
    await search.fill('')

    // 面板改不了的写法都带到原文里对应的那一行
    const expectLine = async (text: string) => {
      await expect(page).toHaveURL(/\/config$/)
      const editor = page.locator('.cf-input')
      await expect(editor).toBeFocused()
      expect(await editor.evaluate((element: HTMLTextAreaElement) => element.value.slice(element.selectionStart).split('\n')[0]!.trim())).toBe(text)
      await page.goBack()
    }
    await expect(page.locator('.set-others')).toContainText('还有 2 项无法在这里编辑：future_key、第 ')
    await page.locator('.set-others').getByRole('button', { name: '编辑原文' }).click()
    await expectLine('future_key: 1')
    await openGroup('连接与 TLS')
    await row('分片间隔').getByRole('button', { name: '编辑原文' }).click()
    await expectLine('tls_fragment_interval: 10-20')
    await page.unroute('**/api/v1/dae/outline')
    await page.unroute('**/api/v1/config')
  })

  await test.step('分流规则：看、搜、填错、改原文、移动、模板、方案和离开', async () => {
    const config = [
      'global {', '  log_level: info', '}', 'group {', '  proxy {', '    policy: min_moving_avg', '  }', '}', 'routing {',
      '  # 固定注释',
      '  domain(geosite:ads, geosite:track, geosite:spy, geosite:junk) -> block # 广告',
      '  dport(443) && l4proto(udp) && !dip(geoip:cn) -> direct(must, mark: 0x800)',
      '  domain(full:site.test) -> gone',
      "  domain('geosite:cn') -> direct",
      '  fallback: direct(must)',
      '}', 'dns {', '  upstream {', "    alidns: 'udp://198.51.100.53:53'", '  }', '}', '',
    ].join('\n')
    const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
    const stamp = '2026-07-30T00:00:00Z'
    let plans = [{ id: 'old', kind: 'routing', name: '旧方案', content: '  fallback: block', hash: 'old', createdAt: stamp, updatedAt: stamp }]
    await page.route('**/api/v1/config', (route) => route.fulfill(json({ path: '/etc/dae/config.dae', content: config, hash: 'rules', size: config.length, mode: '-rw-------', modifiedAt: stamp })))
    await page.route('**/api/v1/config/section-versions**', (route) => {
      const method = route.request().method()
      const id = route.request().url().split('/section-versions/')[1]
      if (method === 'GET') return route.fulfill(json({ schemaVersion: 1, versions: plans }))
      if (method === 'DELETE') {
        plans = plans.filter((plan) => plan.id !== id)
        return route.fulfill({ status: 204 })
      }
      const saved = { ...(plans.find((plan) => plan.id === id) ?? { ...plans[0], id: 'new' }), ...route.request().postDataJSON() }
      plans = [...plans.filter((plan) => plan.id !== id), saved]
      return route.fulfill(json(saved))
    })
    await page.goto('/rules')
    const rows = page.locator('button.cf-row')
    const rest = page.locator('.cf-rest')
    const editor = page.locator('.ed')
    const field = (name: string) => editor.getByLabel(name, { exact: true })
    const press = (name: string) => editor.getByRole('button', { name, exact: true }).click()
    const pick = async (button: string | RegExp, item: string) => {
      await page.getByRole('button', { name: button, exact: true }).click()
      await page.getByRole('menuitem', { name: item, exact: true }).click()
    }
    const dialog = (text: string) => page.locator('dialog[open]', { hasText: text })
    const answer = (text: string, name: string) => dialog(text).getByRole('button', { name, exact: true }).click()

    await expect(rows).toHaveText([
      /^1域名 geosite:ads、geosite:track、geosite:spy 等\s4\s项拒绝$/,
      /^2目标端口 443 且 协议 UDP 且 目标地址不是 geoip:cn直连不接管 DNS标记 0x800$/,
      /^3域名 full:site\.testgone$/,
      /^4domain\('geosite:cn'\) -> direct$/,
    ])
    await expect(rest).toContainText('上面一条都不符合的连接 · 不接管 DNS')

    await page.getByLabel('搜索规则').fill('目标地址不是')
    await expect(rows).toHaveCount(1)
    await expect(rows).toContainText('2')
    await page.getByLabel('搜索规则').fill('没有这种')
    await expect(page.getByText('没有找到匹配的规则', { exact: true })).toBeVisible()
    await expect(rest).toBeVisible()
    await page.getByLabel('搜索规则').fill('')
    await page.getByLabel('按去向筛选').selectOption({ label: '拒绝' })
    await expect(rows).toHaveCount(1)
    await page.getByLabel('按去向筛选').selectOption({ label: '全部去向' })

    // 填错：原因写在框下面，草稿不动
    await rows.nth(0).click()
    await field('域名').fill('geosite:ads，*.site.test')
    await press('完成')
    await expect(editor.getByRole('alert')).toContainText('「*.site.test」不用写通配符')
    await expect(page.locator('.cf-save-dock .ui-savebar')).toHaveCount(0)
    await field('域名').fill('geosite:ads，a.site.test')
    await field('不接管 DNS').check({ force: true })
    await press('完成')
    await expect(editor).toHaveCount(0)
    await expect(rows.nth(0)).toHaveText(/^1域名 geosite:ads、a\.site\.test拒绝不接管 DNS$/)
    await expect(rows.nth(0).getByRole('img', { name: '已修改，还没保存' })).toBeVisible()
    await expect(rows.nth(1).getByRole('img')).toHaveCount(0)

    // 清空标记不会让输入框消失；没填完就换别的规则要确认
    await rows.nth(1).click()
    await field('流量标记').fill('')
    await expect(field('流量标记')).toBeVisible()
    await rows.nth(2).click()
    await answer('放弃没填完的修改？', '继续编辑')
    await expect(editor).toContainText('第 2 条规则')
    await rows.nth(2).click()
    await answer('放弃没填完的修改？', '放弃')
    await expect(editor).toContainText('第 3 条规则')
    await expect(field('去向').locator('option:checked')).toHaveText('gone（没有这个分组）')

    // 移动时编辑栏跟着走，正在填的不丢
    await field('去向').selectOption({ label: '继续往下匹配' })
    await expect(field('不接管 DNS')).toHaveCount(0)
    await pick('规则操作', '移到最前')
    await expect(editor).toContainText('第 1 条规则')
    await expect(rows.nth(0)).toContainText('full:site.test')
    await press('完成')
    await expect(rows.nth(0)).toContainText('继续往下匹配')

    // 表单表达不了的用原文改；改成能表达的就可以换回表单
    await rows.nth(3).click()
    await field('规则原文').fill("domain('geosite:cn') -> direct\ndomain(a) -> direct")
    await press('完成')
    await expect(editor.getByRole('alert')).toContainText('只能写一条规则')
    await field('规则原文').fill('domain(a) -> 代理')
    await press('完成')
    await expect(editor.getByRole('alert')).toContainText('没有「代理」这个分组')
    await page.getByRole('button', { name: '规则操作', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: '表单编辑', exact: true })).toBeDisabled()
    await page.keyboard.press('Escape')
    await field('规则原文').fill('domain(geosite:cn) -> direct')
    await pick('规则操作', '表单编辑')
    await expect(field('域名')).toHaveValue('geosite:cn')
    await press('完成')
    await rows.nth(3).click()
    await pick('规则操作', '复制')
    await expect(editor).toContainText('第 5 条规则')
    await pick('规则操作', '删除')
    await expect(rows).toHaveCount(4)

    // 其余流量改了去向，原来带的 must 还在
    await rest.getByRole('combobox').selectOption('proxy')
    await page.locator('.desktop-nav').getByRole('link', { name: '配置文件' }).click()
    await expect(page.locator('main textarea').first()).toHaveValue(new RegExp([
      '  # 固定注释', '  domain\\(full:site.test\\) -> must_rules', '  domain\\(geosite:ads, a.site.test\\) -> block\\(must\\) # 广告',
      '  dport\\(443\\) && l4proto\\(udp\\) && !dip\\(geoip:cn\\) -> direct\\(must, mark: 0x800\\)', '  domain\\(geosite:cn\\) -> direct', '  fallback: proxy\\(must\\)', '}',
    ].join('\n')))
    await page.goBack()

    // 方案：另存、改动后更新、换成别的、删除
    await pick('方案', '另存为方案')
    await page.getByLabel('方案名称').fill('测试')
    await page.getByRole('dialog', { name: '另存为方案' }).getByRole('button', { name: '保存', exact: true }).click()
    await rest.getByRole('combobox').selectOption('direct')
    await expect(page.getByRole('button', { name: '方案：测试' }).getByRole('img', { name: '与保存的不同' })).toBeVisible()
    await pick('方案：测试', '更新「测试」')
    await expect(page.getByRole('img', { name: '与保存的不同' })).toHaveCount(0)
    await pick('方案：测试', '旧方案')
    await expect(dialog('应用这个方案？')).toContainText('会替换现在的 4 条规则')
    await answer('应用这个方案？', '替换规则')
    await expect(page.getByText('还没有规则，所有连接都按「其余流量」走', { exact: true })).toBeVisible()
    await pick('方案：旧方案', '删除「旧方案」')
    await answer('删除方案「旧方案」？', '删除')
    await expect(page.getByRole('button', { name: '方案', exact: true })).toBeVisible()
    expect(plans.map((plan) => [plan.name, plan.content.includes('fallback: direct(must)')])).toEqual([['测试', true]])

    // 常用模板
    await page.getByRole('button', { name: '常用模板', exact: true }).first().click()
    const templates = page.getByRole('dialog', { name: '常用模板' })
    await templates.getByRole('radio', { name: /只代理指定设备/ }).check({ force: true })
    await templates.getByRole('button', { name: '替换规则', exact: true }).click()
    await expect(templates.getByRole('alert')).toContainText('这里还没有填')
    await templates.getByLabel(/设备的 MAC 地址/).fill('02:42:ac:11:00:02')
    await templates.getByRole('button', { name: '替换规则', exact: true }).click()
    await expect(rows).toHaveCount(3)
    await expect(rows.nth(2)).toHaveText(/^3来源设备 02:42:ac:11:00:02proxy$/)

    // 没点完成就离开页面、放弃整份修改
    await page.getByRole('button', { name: '添加规则', exact: true }).click()
    await field('域名').fill('geosite:leave')
    await page.locator('.desktop-nav').getByRole('link', { name: '全局设置' }).click()
    await answer('放弃没填完的修改？', '继续编辑')
    await expect(page).toHaveURL(/\/rules$/)
    await press('完成')
    await expect(editor).toContainText('第 4 条规则')
    await page.locator('.cf-save-dock').getByRole('button', { name: '放弃修改', exact: true }).click()
    await page.locator('dialog[open]').getByRole('button', { name: /放弃/ }).last().click()
    await expect(field('规则原文')).toHaveValue("domain('geosite:cn') -> direct")
    await page.unroute('**/api/v1/config')
    await page.unroute('**/api/v1/config/section-versions**')
  })

  await test.step('DNS：上游、两种规则、缓存与监听、方案，和原文里的错误', async () => {
    const lines = [
      'global {', '  log_level: info', '}', 'dns {', '  ipversion_prefer: 4 # 只要 IPv4', '  upstream {',
      "    alidns: 'udp://198.51.100.53:53' # 国内", "    google: 'tcp+udp://198.51.100.54:53'", '  }', '  routing {', '    request {',
      '      qname(geosite:cn, suffix:google) -> alidns', '      qtype(https) -> google', '      fallback: google', '    }', '  }', '}', '',
    ]
    const config = lines.join('\n')
    const stamp = '2026-07-30T00:00:00Z'
    const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
    const plan = { id: 'old', kind: 'dns', name: '旧方案', content: "  upstream {\n    one: 'udp://198.51.100.1'\n  }", hash: 'old', createdAt: stamp, updatedAt: stamp }
    const writes: string[] = []
    await page.route('**/api/v1/config', (route) => {
      if (route.request().method() !== 'GET') writes.push(route.request().method())
      return route.fulfill(json({ path: '/etc/dae/config.dae', content: config, hash: 'dns', size: config.length, mode: '-rw-------', modifiedAt: stamp }))
    })
    await page.route('**/api/v1/config/section-versions**', (route) => route.fulfill(json({ schemaVersion: 1, versions: [plan] })))
    await page.goto('/dns')
    const card = (title: string) => page.locator('.cf-card').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    const upstreams = page.locator('.cf-up')
    const requests = card('请求规则').locator('button.cf-row')
    const responses = card('应答规则').locator('button.cf-row')
    const editor = page.locator('.ed')
    const field = (name: string) => editor.getByLabel(name, { exact: true })
    const press = (name: string) => editor.getByRole('button', { name, exact: true }).click()
    const draft = async () => {
      await page.locator('.desktop-nav').getByRole('link', { name: '配置文件' }).click()
      const text = await page.locator('.cf-editor-card textarea').inputValue()
      await page.locator('.desktop-nav').getByRole('link', { name: 'DNS', exact: true }).click()
      return text.split('\n')
    }
    await expect(page.locator('.ui-facts')).toHaveText(/上游\s*2 个.*请求规则\s*2 条.*应答规则\s*0 条/)
    await expect(upstreams).toHaveText([/^alidnsudp:.*用在 1 处$/, /^googletcp\+udp:.*用在 2 处$/])
    await expect(requests).toHaveText([/^1域名 geosite:cn、googlealidns$/, /^2查询类型 httpsgoogle$/])
    await expect(card('应答规则').getByRole('combobox')).toHaveValue('accept')

    // 上游：填错不写进去，重命名带上用到它的地方，在用的删不掉
    await upstreams.nth(1).click()
    await field('名称').fill('alidns')
    await field('地址').fill('http://dns.example')
    await press('完成')
    await expect(editor.getByRole('alert')).toHaveText(['已经有「alidns」这个上游', '没有 http:// 这种协议，可以用 udp、tcp、tcp+udp、tls、quic、https、h3'])
    await field('名称').fill('g')
    await field('地址').fill('https://dns.example/dns-query')
    await press('完成')
    await expect(requests.nth(1)).toHaveText(/^2查询类型 httpsg$/)
    await upstreams.nth(1).click()
    await editor.getByRole('button', { name: '上游操作', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: '删除' })).toBeDisabled()
    await expect(page.getByRole('menuitem', { name: '删除' })).toContainText('还有 2 处在用')
    await page.keyboard.press('Escape')
    await press('取消')
    await page.getByRole('button', { name: '添加上游', exact: true }).click()
    await field('名称').fill('extra')
    await field('地址').fill('h3://dns.example')
    await press('完成')
    await expect(upstreams.nth(2)).toHaveText(/^extrah3:\/\/dns\.example没有用到$/)
    await expect(upstreams.nth(2).getByRole('img', { name: '已修改，还没保存' })).toBeVisible()

    // 请求规则：没有前缀的域名补上 suffix:；节点的查询只能去上游
    await page.getByRole('button', { name: '添加请求规则', exact: true }).click()
    await expect(field('条件种类').locator('option')).toHaveText(['域名', '查询类型', '节点域名解析', '订阅节点域名解析', '订阅域名解析'])
    await expect(field('不接管 DNS')).toHaveCount(0)
    await field('域名').fill('a.test\nfull:b.test')
    await field('去向').selectOption('reject')
    await press('完成')
    await expect(editor).toContainText('第 3 条请求规则')
    await field('条件种类').selectOption('node')
    await field('节点域名解析').fill('name_regex: ^hk{1,2}')
    await press('完成')
    await expect(editor.getByRole('alert')).toContainText('「节点域名解析」的去向只能是上游')
    await field('去向').selectOption('extra')
    await press('完成')
    await expect(upstreams.nth(2)).toContainText('用在 1 处')
    await card('请求规则').getByRole('combobox').selectOption('asis')

    // 应答规则：这一块原来没有，连同 fallback 一起补上
    await page.getByRole('button', { name: '添加应答规则', exact: true }).click()
    await field('条件种类').selectOption('ip')
    await field('应答 IP').fill('geoip:private')
    await press('完成')
    await expect(responses).toHaveText([/^1应答 IP geoip:privatealidns$/])

    // 缓存与监听：默认值不落到文件里，填错的留在框里
    const row = (title: string) => page.locator('.ui-setrow').filter({ hasText: title })
    await row('IP 版本偏好').getByRole('combobox').selectOption('6')
    await row('缓存上限').getByRole('textbox').fill('-1')
    await row('缓存上限').getByRole('textbox').blur()
    await expect(row('缓存上限').getByRole('alert')).toBeVisible()
    await row('缓存上限').getByRole('textbox').fill('1000')
    await row('监听地址').getByRole('textbox').fill('udp://127.0.0.1')
    await row('监听地址').getByRole('textbox').blur()
    await expect(row('监听地址').getByRole('alert')).toContainText('端口不能省')
    await row('监听地址').getByRole('textbox').fill('udp://127.0.0.1:5353')
    await page.getByRole('button', { name: '添加域名', exact: true }).click()
    await page.getByLabel('域名', { exact: true }).fill('*.test')
    await page.getByLabel('TTL', { exact: true }).fill('30')
    await page.keyboard.press('Enter')
    await expect(row('固定 TTL').getByRole('alert')).toContainText('不能有中文、通配符和空格')
    await page.getByLabel('域名', { exact: true }).fill('DDNS.test')
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('ddns.test TTL', { exact: true })).toHaveValue('30')
    expect(await draft()).toEqual([
      ...lines.slice(0, 4), '  ipversion_prefer: 6 # 只要 IPv4', '  max_cache_size: 1000', "  bind: 'udp://127.0.0.1:5353'", '  upstream {', lines[6],
      "    g: 'https://dns.example/dns-query'", "    extra: 'h3://dns.example'", '  }', '  routing {', '    request {', lines[11], '      qtype(https) -> g',
      "      node(name_regex:'^hk{1,2}') -> extra", '      fallback: asis', '    }', '    response {', '      ip(geoip:private) -> alidns', '      fallback: accept', '    }', '  }',
      '  fixed_domain_ttl {', '    ddns.test: 30', '  }', '}', '',
    ])

    // 换方案；没点完成就离开要问
    await page.getByRole('button', { name: '方案', exact: true }).click()
    await page.getByRole('menuitem', { name: '旧方案', exact: true }).click()
    await expect(page.locator('dialog[open]')).toContainText('会替换现在的 DNS 设置')
    await page.locator('dialog[open]').getByRole('button', { name: '替换设置', exact: true }).click()
    await expect(upstreams).toHaveText([/^oneudp:.*没有用到$/])
    await upstreams.first().click()
    await field('名称').fill('two')
    await page.locator('.desktop-nav').getByRole('link', { name: '分流规则' }).click()
    await page.locator('dialog[open]', { hasText: '放弃没填完的修改？' }).getByRole('button', { name: '继续编辑', exact: true }).click()
    await expect(page).toHaveURL(/\/dns$/)
    await press('完成')

    // dae validate 会放过、重载才失败的写法，原文里写了也存不下去
    await page.locator('.desktop-nav').getByRole('link', { name: '配置文件' }).click()
    await page.locator('main textarea').first().fill(config.replace('udp://198.51.100.53:53', '198.51.100.53:53'))
    await page.locator('.cf-save-dock').getByRole('button', { name: /更多/ }).click()
    await page.getByRole('menuitem', { name: '仅保存' }).click()
    await expect(page.locator('.cf-save-dock')).toContainText('第 7 行：DNS 上游「alidns」前面要写协议，例如 udp://')
    expect(writes).toEqual([])
    await page.unroute('**/api/v1/config')
    await page.unroute('**/api/v1/config/section-versions**')
  })

  await test.step('设置页：更新、Token、通道、密码与移动端', async () => {
    const targetPanelVersion = 'v1.0.0'
    let updateStarted = false
    let updateChannel: 'stable' | 'preview' = 'stable'
    let preferenceBody: unknown
    const payload = () => ({
      check: { current: 'v0.9.6', latest: targetPanelVersion, updateAvailable: true, checkedAt: '2026-07-30T00:00:00Z' },
      status: { current: 'v0.9.6', binaryPath: '/usr/bin/kdae-panel', platform: 'linux/amd64', enabled: true, updatable: true, channel: updateChannel },
      job: { phase: 'idle' },
    })
    await page.route('**/api/v1/panel/update', async (route) => {
      const request = route.request()
      if (request.method() === 'GET') return route.fulfill({ contentType: 'application/json', body: JSON.stringify(payload()) })
      if (request.method() === 'POST') {
        updateStarted = true
        return route.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ job: { phase: 'downloading' } }) })
      }
      return route.continue()
    })
    await page.route('**/api/v1/panel/update/check', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(payload()) }))
    await page.route('**/api/v1/panel/update/preference', async (route) => {
      preferenceBody = route.request().postDataJSON()
      const body = preferenceBody as { channel: 'stable' | 'preview' }
      updateChannel = body.channel
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: payload().status }) })
    })
    await page.route('**/api/v1/health', (route) => {
      if (!updateStarted) return route.continue()
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'ok', version: targetPanelVersion }) })
    })

    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: '面板设置', level: 1, exact: true })).toBeVisible()
    await expect(page.locator('.ui-facts')).toContainText('v0.9.6')
    await expect(page.getByText(`有新版本 ${targetPanelVersion}`, { exact: true })).toBeVisible()
    const release = page.getByRole('link', { name: '发布说明', exact: true })
    await expect(release).toHaveAttribute('href', 'https://github.com/tuoro/kdae-panel/releases/tag/v1.0.0')

    // GitHub Token：保存、清空回显、删除确认。
    const tokenInput = page.getByLabel('GitHub Token', { exact: true })
    await expect(tokenInput).toHaveAttribute('placeholder', 'github_pat_…')
    await tokenInput.fill('github_pat_e2e0123456789abcdefghijklmnop')
    await page.locator('#github').getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByText('已保存，马上生效。')).toBeVisible()
    await expect(tokenInput).toHaveValue('')
    await expect(tokenInput).toHaveAttribute('placeholder', '已保存，填新的可以替换')
    await page.getByRole('button', { name: '清除 GitHub Token', exact: true }).click()
    await page.locator('dialog.confirm[open]').getByRole('button', { name: '清除', exact: true }).click()
    await expect(page.getByText('已清除。', { exact: true })).toBeVisible()
    await expect(tokenInput).toHaveAttribute('placeholder', 'github_pat_…')

    const forcedPanelCheck = page.waitForResponse((response) =>
      response.url().endsWith('/api/v1/panel/update/check') && response.request().method() === 'POST')
    await page.getByRole('button', { name: '检查更新', exact: true }).click()
    expect((await forcedPanelCheck).status()).toBe(200)

    // 连点当前版本 5 次才出现更新通道；改通道只提交 channel。
    const versionFact = page.locator('.ui-facts .ui-fact').filter({ hasText: 'v0.9.6' })
    for (let index = 0; index < 5; index++) await versionFact.click()
    const channelPicker = page.getByLabel('更新通道', { exact: true })
    await expect(channelPicker).toBeVisible()
    await channelPicker.selectOption('preview')
    await expect.poll(() => preferenceBody).toEqual({ channel: 'preview' })
    await channelPicker.selectOption('stable')
    await expect.poll(() => preferenceBody).toEqual({ channel: 'stable' })
    await expect(channelPicker).toHaveValue('stable')

    // 账户卡片和密码面板；导出 sysdump 已删除。
    await expect(page.getByText('导出 sysdump')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '允许面板一键升级' })).toHaveCount(0)
    await page.getByRole('button', { name: '修改密码', exact: true }).click()
    const passwordSheet = page.getByRole('dialog', { name: '修改密码' })
    await expect(passwordSheet.getByLabel('当前密码', { exact: true })).toBeVisible()
    await expect(passwordSheet.getByLabel('新密码', { exact: true })).toBeVisible()
    await expect(passwordSheet.getByLabel('确认新密码', { exact: true })).toBeVisible()
    await passwordSheet.getByLabel('当前密码', { exact: true }).fill('not-the-password')
    await passwordSheet.getByLabel('新密码', { exact: true }).fill('short')
    await passwordSheet.getByRole('button', { name: '修改密码', exact: true }).click()
    await expect(passwordSheet.getByRole('alert')).toHaveText(['至少 12 个字符', '两次输入的不一样'])
    await passwordSheet.getByLabel('新密码', { exact: true }).fill('another-password-1')
    await passwordSheet.getByLabel('确认新密码', { exact: true }).fill('another-password-1')
    await passwordSheet.getByRole('button', { name: '修改密码', exact: true }).click()
    await expect(passwordSheet.getByRole('alert')).toHaveText(['当前密码不正确'])
    await passwordSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(passwordSheet).toHaveCount(0)

    for (const width of [320, 390, 641, 900, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      const clipped = await page.locator('.sys .ui-btn').evaluateAll((buttons) =>
        buttons.filter((button) => button.scrollWidth > button.clientWidth + 1).map((button) => button.textContent?.trim()))
      expect(clipped).toEqual([])
    }
    await page.setViewportSize({ width: 1600, height: 900 })

    const panelUpdate = page.waitForRequest((request) =>
      request.url().endsWith('/api/v1/panel/update') && request.method() === 'POST')
    await page.locator('.sys').getByRole('button', { name: '更新', exact: true }).click()
    const dialog = page.locator('dialog.confirm[open]')
    await expect(dialog).toContainText('下载并校验后重启面板，这一页会断开几秒，dae 和代理不受影响。')
    const restarted = page.waitForEvent('load')
    await dialog.getByRole('button', { name: '更新', exact: true }).click()
    const updateRequest = await panelUpdate
    expect(updateRequest.postDataJSON()).toEqual({ version: targetPanelVersion })
    await restarted
    await page.unroute('**/api/v1/panel/update')
    await page.unroute('**/api/v1/panel/update/check')
    await page.unroute('**/api/v1/panel/update/preference')
    await page.unroute('**/api/v1/health')
    await expect(page.getByRole('heading', { name: '面板设置', level: 1, exact: true })).toBeVisible()
  })

  await test.step('卸载 dae 时由用户独立选择配置与 geo 去留', async () => {
    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae', platform: 'linux-amd64', ready: true, present: true,
            version: 'dae version v2.0.0',
            managed: { source: 'official', ref: 'v2.0.0', label: 'v2.0.0', installedAt: '2026-07-30T00:00:00Z', sha256: 'e2e' },
            rollbackAvailable: false, serviceActive: true,
          },
          job: { phase: 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ versions: [] }) }))
    await page.goto('/versions')
    await expect(page.getByRole('button', { name: '去设置 Token' })).toHaveCount(0)
    await page.getByRole('button', { name: 'dae 版本操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '卸载 dae', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: '卸载 dae' })
    const purgeConfig = dialog.getByRole('checkbox', { name: '同时删除配置文件' })
    const purgeGeo = dialog.getByRole('checkbox', { name: '同时删除 Geo 数据' })
    await expect(purgeConfig).toBeVisible()
    await expect(purgeGeo).toBeVisible()
    await expect(purgeConfig).not.toBeChecked()
    await expect(purgeGeo).not.toBeChecked()
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')
  })

  await test.step('切换前确认两段说明，切换后直接进入安装事务', async () => {
    let installRequests = 0
    const versionSources: string[] = []
    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() === 'POST') {
        installRequests++
        expect(route.request().postDataJSON()).toEqual({ source: 'kdae', ref: '123456789', label: 'a1b2c3d' })
        await route.fulfill({
          status: 202, contentType: 'application/json',
          body: JSON.stringify({ job: { phase: 'downloading', source: 'kdae', ref: '123456789', label: 'a1b2c3d' } }),
        })
        return
      }
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae', platform: 'linux-amd64', ready: true, present: true,
            version: 'dae version v2.0.0',
            managed: { source: 'official', ref: 'v2.0.0', label: 'v2.0.0', installedAt: '2026-07-30T00:00:00Z', sha256: 'e2e' },
            rollbackAvailable: true, serviceActive: true,
          },
          job: { phase: installRequests ? 'done' : 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => {
      const source = new URL(route.request().url()).searchParams.get('source') || ''
      versionSources.push(source)
      const versions = source === 'kdae'
        ? [{ source: 'kdae', ref: '123456789', label: 'a1b2c3d', description: '待切换版本', publishedAt: '2026-07-01T00:00:00Z', installable: true }]
        : [{ source: 'official', ref: 'v2.0.0', label: 'v2.0.0', description: '当前稳定版', publishedAt: '2026-07-09T00:00:00Z', installable: true, cached: true }]
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ versions }) })
    })

    await page.goto('/versions')
    await expect(page.getByRole('button', { name: '官方 dae', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => versionSources[0]).toBe('official')
    await expect(page.locator('.ui-facts')).toContainText('官方 dae')
    await expect(page.locator('.ui-facts')).toContainText('已是最新')
    await expect(page.getByText(/预检/)).toHaveCount(0)
    await page.getByRole('button', { name: 'kdae', exact: true }).click()
    await expect.poll(() => versionSources.includes('kdae')).toBe(true)
    const loadedRequests = versionSources.length
    await page.getByRole('button', { name: '官方 dae', exact: true }).click()
    await page.getByRole('button', { name: 'kdae', exact: true }).click()
    expect(versionSources.length).toBe(loadedRequests)

    const row = page.locator('.cf-row.sr').filter({ hasText: 'a1b2c3d' })
    await row.getByRole('button', { name: '切换', exact: true }).click()
    const confirmDialog = page.locator('dialog.confirm[open]')
    await expect(confirmDialog).toContainText('先下载并校验，再用新版本检查现在的配置，通过后重启 dae，连接会断开几秒。')
    await expect(confirmDialog).toContainText('失败时自动回退到 v2.0.0。')
    await confirmDialog.getByRole('button', { name: '切换', exact: true }).click()
    await expect.poll(() => installRequests).toBe(1)
    await expect(confirmDialog).toHaveCount(0)
    await expect(row.getByText(/下载并校验/).first()).toBeVisible()

    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')
  })

  await test.step('切换中隐藏事务告警并可管理本地版本', async () => {
    let applying = true
    let cached = true
    let deleted: unknown
    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae', platform: 'x86_64_v3_avx2', architecture: 'x86_64', preferredPlatform: 'x86_64_v3_avx2',
            ready: true, present: true, version: applying ? 'dae version v1.9.0' : 'dae version v2.0.0',
            managed: { source: 'official', ref: 'v2.0.0', label: 'v2.0.0', platform: 'x86_64_v2_sse', installedAt: '2026-07-30T00:00:00Z', sha256: 'e2e' },
            drifted: applying, rollbackAvailable: true, serviceActive: true,
            warnings: applying ? ['发现上一次安装留下的暂存备份，说明它在中途被打断；请核对上面的运行版本是否符合预期'] : [],
          },
          job: applying ? { phase: 'applying', source: 'official', ref: 'v1.9.0', label: 'v1.9.0', cached: true } : { phase: 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => {
      const requested = new URL(route.request().url()).searchParams.get('source')
      if (requested !== 'official') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ versions: [] }) })
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ versions: [
          { source: 'official', ref: 'v2.0.0', label: 'v2.0.0', description: '当前稳定版', publishedAt: '2026-07-09T00:00:00Z', installable: true, cached: true, cachedAt: '2026-07-30T00:00:00Z', cachedBytes: 33_554_432 },
          { source: 'official', ref: 'v1.8.0', label: 'v1.8.0', description: '历史稳定版', publishedAt: '2026-06-12T00:00:00Z', installable: true },
          { source: 'official', ref: 'v1.7.2', label: 'v1.7.2', description: '历史稳定版', publishedAt: '2026-05-18T00:00:00Z', installable: true },
          { source: 'official', ref: 'v1.9.0', label: 'v1.9.0', description: '已保存在本机', publishedAt: '2026-07-01T00:00:00Z', installable: true, cached, cachedAt: '2026-07-30T00:00:00Z', cachedBytes: 33_554_432 },
        ] }),
      })
    })
    await page.route('**/api/v1/dae/cache', async (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      deleted = route.request().postDataJSON()
      cached = false
      await route.fulfill({ status: 204, body: '' })
    })

    await page.goto('/versions')
    await expect(page.getByText(/正在检查配置并重启 dae/).first()).toBeVisible()
    await expect(page.getByText(/发现上一次安装留下的暂存备份/)).toHaveCount(0)
    await expect(page.getByText(/磁盘上的二进制与面板记录不一致/)).toHaveCount(0)

    applying = false
    await page.reload()
    await expect(page.locator('.ui-facts')).toContainText('x86_64_v2_sse')
    const currentRow = page.locator('.cf-row.sr').filter({ hasText: 'v2.0.0' })
    await expect(currentRow.getByRole('button', { name: '删除已下载的 v2.0.0' })).toHaveCount(0)
    const order = await page.locator('.cf-row.sr .m > b').allTextContents()
    expect(order).toEqual(['v2.0.0', 'v1.8.0', 'v1.7.2', 'v1.9.0'])
    const row = page.locator('.cf-row.sr').filter({ hasText: 'v1.9.0' })
    await expect(row.getByText('已下载')).toBeVisible()
    for (const width of [320, 390, 641, 900, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
      const clipped = await page.locator('.sys .ui-btn').evaluateAll((buttons) =>
        buttons.filter((button) => button.scrollWidth > button.clientWidth + 1).map((button) => button.textContent?.trim()))
      expect(clipped).toEqual([])
    }
    await page.setViewportSize({ width: 1600, height: 900 })
    await row.getByRole('button', { name: '删除已下载的 v1.9.0' }).click()
    await page.locator('dialog.confirm[open]').getByRole('button', { name: '删除', exact: true }).click()
    await expect.poll(() => deleted).toEqual({ source: 'official', ref: 'v1.9.0' })
    await expect(row.getByText('已下载')).toHaveCount(0)

    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')
    await page.unroute('**/api/v1/dae/cache')
  })

  await test.step('连接页展示列表、筛选、页签、详情、单条与按条件批量断开', async () => {
    const reference = Date.now()
    const at = (secondsAgo: number) => new Date(reference - secondsAgo * 1000).toISOString()
    type Row = {
      id: string; state: 'active' | 'closed'; at: string; endedAt?: string; network: 'tcp' | 'udp'; client: string;
      host?: string; port?: number; address?: string; group?: string; node?: string; process?: string;
      upload?: number; download?: number; uploadRate?: number; downloadRate?: number
    }
    let active: Row[] = [
      { id: 'c_f_1', state: 'active', at: at(20), network: 'tcp', client: '192.0.2.10', host: 'github.com', port: 443, address: '203.0.113.46:443', group: '代理', node: '日本 03 IEPL', process: 'curl', upload: 1_800_000, download: 214 * 1024 ** 2, uploadRate: 9000, downloadRate: 860_000 },
      { id: 'c_f_2', state: 'active', at: at(10), network: 'udp', client: '192.0.2.11', host: 'time.apple.com', port: 123, address: '17.253.144.10:123', group: '代理', node: '日本 03 IEPL' },
      { id: 'c_f_3', state: 'active', at: at(40), network: 'udp', client: '192.0.2.10', group: '流媒体' },
    ]
    let closed: Row[] = [
      { id: 'c_f_4', state: 'closed', at: at(500), endedAt: at(300), network: 'tcp', client: '192.0.2.12', host: 'example.com', port: 443, address: '93.184.216.34:443', group: '代理', node: '日本 03 IEPL' },
    ]
    const groups = ['流媒体', '代理']
    const listRequests: string[] = []
    const deleteRequests: string[] = []
    const matches = (row: Row, params: URLSearchParams) => {
      const q = (params.get('q') || '').toLowerCase()
      const haystack = [row.host, row.address, row.client, row.group, row.node, row.process].filter(Boolean).join('\n').toLowerCase()
      return (!q || haystack.includes(q)) && (!params.get('group') || row.group === params.get('group')) &&
        (!params.get('client') || row.client === params.get('client')) && (!params.get('target') || row.host === params.get('target'))
    }
    const response = (params: URLSearchParams) => {
      const state = params.get('state') === 'closed' ? 'closed' : 'active'
      const source = state === 'closed' ? [...closed] : [...active]
      const filtered = source.filter((row) => matches(row, params))
      const sort = params.get('sort')
      if (state === 'closed') filtered.sort((a, b) => Date.parse(b.endedAt || b.at) - Date.parse(a.endedAt || a.at))
      else if (sort === 'speed' || sort === 'traffic') {
        const total = (row: Row) => sort === 'speed'
          ? (row.uploadRate === undefined || row.downloadRate === undefined ? undefined : row.uploadRate + row.downloadRate)
          : (row.upload === undefined || row.download === undefined ? undefined : row.upload + row.download)
        filtered.sort((a, b) => {
          const left = total(a), right = total(b)
          if ((left === undefined) !== (right === undefined)) return left === undefined ? 1 : -1
          if (left !== undefined && right !== undefined && left !== right) return right - left
          return Date.parse(b.at) - Date.parse(a.at)
        })
      } else filtered.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      const matched = filtered.length
      const limit = Number(params.get('limit') || 0)
      const entries = limit > 0 ? filtered.slice(0, limit) : []
      const id = params.get('id')
      const selected = id ? [...active, ...closed].find((row) => row.id === id) : undefined
      return {
        serviceRunning: true, source: 'api', nativeApi: { supported: true, enabled: true, reachable: true },
        logsOk: true, logLevel: 'debug', requiredLogLevel: 'debug', interfaceBound: true,
        rate: { download: 5_900_000, upload: 1_800_000 },
        summary: { windowEvents: 5, windowClients: 3, windowTargets: 2, activeConnections: active.length },
        facets: { clients: [{ id: '192.0.2.10', label: '192.0.2.10', count: 2 }], targets: [{ id: 'github.com', label: 'github.com', count: 1 }] },
        groups, entries, matched, ...(selected ? { selected } : {}),
      }
    }
    await page.route('**/api/v1/connections?*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (request.method() === 'DELETE') {
        deleteRequests.push(url.toString())
        active = active.filter((row) => !matches(row, url.searchParams))
        return route.fulfill({ status: 204 })
      }
      listRequests.push(url.search)
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(response(url.searchParams)) })
    })
    await page.route('**/api/v1/connections/c_f_*', (route) => {
      const request = route.request()
      expect(request.method()).toBe('DELETE')
      deleteRequests.push(new URL(request.url()).pathname)
      const id = new URL(request.url()).pathname.split('/').pop()
      active = active.filter((row) => row.id !== id)
      return route.fulfill({ status: 204 })
    })

    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('/connections')
    await expect(page.getByRole('heading', { name: '连接', level: 1, exact: true })).toBeVisible()
    await expect.poll(() => listRequests[0]).toBe('?state=active&limit=200')
    const header = page.locator('.ui-ph')
    await expect(header).toContainText('进行中')
    await expect(header).toContainText('3 条')
    await expect(header).toContainText('现在')
    await expect(header).toContainText('最近 15 分钟')
    await expect(page.locator('.cn-row')).toHaveCount(3)
    await expect(page.locator('.cn-row', { hasText: 'github.com' })).toContainText('TCP')
    await expect(page.locator('.cn-row', { hasText: 'time.apple.com:123' })).toContainText('UDP')
    await expect(page.locator('.cn-row', { hasText: '多个目标' })).toBeVisible()

    await page.getByLabel('排序', { exact: true }).selectOption('speed')
    await expect.poll(() => new URL(`http://x${listRequests.at(-1)}`).searchParams.get('sort')).toBe('speed')
    await expect(page.locator('.cn-row').first()).toContainText('github.com')
    await page.getByLabel('排序', { exact: true }).selectOption('')

    await page.getByLabel('去向', { exact: true }).selectOption('代理')
    await expect(page.locator('.cn-row')).toHaveCount(2)
    await expect.poll(() => new URL(`http://x${listRequests.at(-1)}`).searchParams.get('group')).toBe('代理')
    await page.getByLabel('搜索连接').fill('APPLE')
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-row')).toContainText('time.apple.com:123')
    await expect.poll(() => new URL(`http://x${listRequests.at(-1)}`).searchParams.get('q')).toBe('APPLE')
    await page.locator('.cn-seg').getByRole('button', { name: '最近结束', exact: true }).click()
    await expect.poll(() => new URL(`http://x${listRequests.at(-1)}`).searchParams.get('state')).toBe('closed')
    await expect(page.getByText('没有符合条件的连接')).toBeVisible()
    await expect(page.locator('.ui-ph').getByRole('button', { name: '断开这 0 条', exact: true })).toBeDisabled()
    await expect(page.getByLabel('排序', { exact: true })).toHaveCount(0)
    await page.locator('.cn-seg').getByRole('button', { name: '进行中', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await page.getByLabel('搜索连接').fill('')
    await page.getByLabel('去向', { exact: true }).selectOption('')
    await expect(page.locator('.cn-row')).toHaveCount(3)

    await page.locator('.cn-row', { hasText: 'time.apple.com:123' }).click()
    await expect(page.locator('.cn-detail')).toContainText('time.apple.com')
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('.cn-detail')).toContainText('github.com')
    await expect(page.locator('.cn-detail')).toContainText('curl')
    await expect.poll(() => new URL(`http://x${listRequests.at(-1)}`).searchParams.get('id')).toBe('c_f_1')
    await page.keyboard.press('Escape')
    await expect(page.locator('.cn-pane')).toHaveCount(0)
    await expect(page.locator('.cn-row[data-id="c_f_1"]')).toBeFocused()

    await page.locator('.cn-row', { hasText: 'github.com' }).click()
    await page.locator('.cn-detail').getByRole('button', { name: '只看这个客户端', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(2)
    await expect(page.locator('.cn-chips')).toContainText('客户端 192.0.2.10')
    await expect(page.locator('.cn-chips')).toContainText('2 条')
    await expect(page.locator('.cn-detail')).toBeVisible()
    await page.locator('.cn-detail').getByRole('button', { name: '只看这个目标', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-chips .ui-chip')).toHaveCount(2)
    await expect(page.locator('.cn-detail')).toBeVisible()
    await page.locator('.cn-seg').getByRole('button', { name: '最近结束', exact: true }).click()
    await expect(page.locator('.cn-chips')).toContainText('客户端 192.0.2.10')
    await expect(page.getByText('没有符合条件的连接')).toBeVisible()
    await page.locator('.cn-seg').getByRole('button', { name: '进行中', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await page.getByRole('button', { name: '去掉目标筛选：目标 github.com', exact: true }).click()
    await page.getByRole('button', { name: '去掉客户端筛选：客户端 192.0.2.10', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(3)

    await page.locator('.cn-row', { hasText: 'github.com' }).click()
    await page.locator('.cn-detail').getByRole('button', { name: '断开连接', exact: true }).click()
    await expect.poll(() => deleteRequests[0]).toBe('/api/v1/connections/c_f_1')
    await expect(page.locator('.cn-detail')).toContainText('已结束')
    await expect(page.locator('.cn-detail').getByRole('button', { name: '断开连接', exact: true })).toBeDisabled()
    await page.locator('.cn-detail').getByRole('button', { name: '关闭详情', exact: true }).click()
    await expect(page.locator('.cn-pane')).toHaveCount(0)

    await page.getByLabel('去向', { exact: true }).selectOption('代理')
    await expect(page.locator('.cn-row')).toHaveCount(1)
    const batchButton = page.locator('.ui-ph').getByRole('button', { name: '断开这 1 条', exact: true })
    const batchWidth = (await batchButton.boundingBox())!.width
    await batchButton.click()
    const confirmDialog = page.getByRole('alertdialog')
    await expect(confirmDialog).toContainText('断开 1 条连接？')
    await expect(confirmDialog).toContainText('正在下载或通话的会中断，大多数应用会自动重新连接。')
    await confirmDialog.getByRole('button', { name: '断开', exact: true }).click()
    await expect.poll(() => deleteRequests.at(-1)).toBe('http://127.0.0.1:21323/api/v1/connections?state=active&group=%E4%BB%A3%E7%90%86')
    const batchUrl = new URL(deleteRequests.at(-1)!)
    expect(batchUrl.searchParams.get('state')).toBe('active')
    expect(batchUrl.searchParams.get('group')).toBe('代理')
    expect(batchUrl.searchParams.has('all')).toBe(false)
    const doneButton = page.locator('.ui-ph').getByRole('button', { name: '已断开', exact: true })
    await expect(doneButton).toBeVisible()
    expect(Math.abs((await doneButton.boundingBox())!.width - batchWidth)).toBeLessThanOrEqual(0.5)
    await expect(page.getByText('没有符合条件的连接')).toBeVisible()
    await page.getByRole('button', { name: '清除筛选', exact: true }).click()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await page.unroute('**/api/v1/connections?*')
    await page.unroute('**/api/v1/connections/c_f_*')
  })

  await test.step('连接页在没开 API 时仍显示日志，并可选择开启 API', async () => {
    const reference = Date.now()
    const at = (secondsAgo: number) => new Date(reference - secondsAgo * 1000).toISOString()
    let enabled = false
    let posts = 0
    const logEntries = [
      { id: 'log_a', at: at(15), network: 'tcp', client: '192.0.2.10', host: 'raw.githubusercontent.com', port: 443, address: '185.199.108.133:443', group: '代理', node: '日本 03 IEPL', process: 'curl' },
      { id: 'log_b', at: at(50), network: 'udp', client: '192.0.2.11', host: 'time.apple.com', port: 123, address: '17.253.144.10:123', group: '代理', node: '日本 03 IEPL' },
    ]
    const apiEntries = [
      { id: 'c_f_api', state: 'active', at: at(5), network: 'tcp', client: '192.0.2.10', host: 'api.github.com', port: 443, address: '140.82.112.6:443', group: '代理', node: '日本 03 IEPL', upload: 1000, download: 2000, uploadRate: 10, downloadRate: 20 },
    ]
    const getResponse = (params: URLSearchParams) => {
      const q = (params.get('q') || '').toLowerCase()
      const entries = enabled ? apiEntries : logEntries
      const filtered = entries.filter((row) => !q || [row.host, row.client, row.group, row.node, row.process].filter(Boolean).join('\n').toLowerCase().includes(q))
      const limit = Number(params.get('limit') || 0)
      const id = params.get('id')
      const selected = id ? entries.find((row) => row.id === id) : undefined
      return {
        serviceRunning: true, source: enabled ? 'api' : 'log',
        nativeApi: { supported: true, enabled, reachable: enabled },
        logsOk: true, logLevel: 'debug', requiredLogLevel: 'debug', interfaceBound: true,
        ...(enabled ? { rate: { download: 2000, upload: 1000 } } : {}),
        summary: { windowEvents: entries.length, windowClients: 2, windowTargets: 2, ...(enabled ? { activeConnections: 1 } : {}) },
        facets: { clients: [{ id: '192.0.2.10', label: '192.0.2.10', count: 1 }], targets: [] },
        groups: ['代理'], entries: limit > 0 ? filtered.slice(0, limit) : [], matched: filtered.length,
        ...(selected ? { selected } : {}),
      }
    }
    await page.route('**/api/v1/connections?*', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(getResponse(new URL(route.request().url()).searchParams)) }))
    await page.route('**/api/v1/connections/native-api', (route) => {
      expect(route.request().method()).toBe('POST')
      posts += 1
      enabled = true
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ changed: true, restarted: true, deferred: false, reachable: true, message: '' }) })
    })
    await page.goto('/connections')
    await expect(page.getByRole('heading', { name: '连接', level: 1, exact: true })).toBeVisible()
    const notice = page.locator('.ui-notice')
    await expect(notice).toContainText('开启 dae 的 API，就能看到进行中的连接和流量')
    await expect(notice.getByRole('button', { name: '开启 API', exact: true })).toBeVisible()
    await expect(page.locator('.ui-ph')).toContainText('2 条')
    await expect(page.locator('.ui-ph')).toContainText('2 个')
    await expect(page.locator('.ui-seg')).toHaveCount(0)
    await expect(page.locator('.cn-sort')).toHaveCount(0)
    await expect(page.locator('.ui-ph').getByRole('button', { name: '全部断开', exact: true })).toHaveCount(0)
    await expect(page.locator('.cn-row')).toHaveCount(2)
    await expect(page.locator('.cn-head')).toContainText('时间')
    await page.locator('.cn-row', { hasText: 'raw.githubusercontent.com' }).click()
    const detail = page.locator('.cn-detail')
    await expect(detail).toContainText('raw.githubusercontent.com')
    await expect(detail).toContainText('curl')
    await expect(detail.locator('.ui-tag')).toHaveCount(0)
    await expect(detail.getByText('流量', { exact: true })).toHaveCount(0)
    await expect(detail.getByRole('button', { name: '断开连接', exact: true })).toHaveCount(0)
    await expect(detail.getByRole('button', { name: '只看这个目标', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.cn-pane')).toHaveCount(0)

    await notice.getByRole('button', { name: '开启 API', exact: true }).click()
    const confirmDialog = page.getByRole('alertdialog')
    await expect(confirmDialog).toContainText('开启 dae 的 API')
    await confirmDialog.getByRole('button', { name: '开启并重启 dae', exact: true }).click()
    await expect.poll(() => posts).toBe(1)
    await expect(page.locator('.ui-seg')).toBeVisible()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-row')).toContainText('api.github.com')
    await expect(page.locator('.ui-notice')).toHaveCount(0)
    await page.unroute('**/api/v1/connections?*')
    await page.unroute('**/api/v1/connections/native-api')
  })

  await test.step('连接页在日志不足、未重启、API 失联和截断时给出正确说明', async () => {
    const reference = Date.now()
    const at = (secondsAgo: number) => new Date(reference - secondsAgo * 1000).toISOString()
    const row = { id: 'log_1', at: at(20), network: 'tcp', client: '192.0.2.10', host: 'example.com', port: 443, address: '93.184.216.34:443', group: '代理', node: '日本 03 IEPL' }
    let mode: 'low' | 'low-supported' | 'restart-visible' | 'restart-hidden' | 'stopped' | 'api-unreachable' | 'truncated' = 'low'
    await page.route('**/api/v1/connections?*', (route) => {
      const low = mode === 'low' || mode === 'low-supported'
      const restart = mode === 'restart-visible' || mode === 'restart-hidden'
      const api = mode === 'api-unreachable' || mode === 'truncated'
      const visible = mode === 'restart-visible' || mode === 'api-unreachable' || mode === 'truncated'
      const nativeApi = mode === 'low'
        ? { supported: false, enabled: false, reachable: false }
        : mode === 'low-supported'
          ? { supported: true, enabled: false, reachable: false }
          : restart
            ? { supported: true, enabled: true, reachable: false }
            : { supported: true, enabled: true, reachable: true }
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          serviceRunning: mode !== 'stopped', source: api ? 'api' : 'log', nativeApi,
          logsOk: !(mode === 'restart-hidden' || mode === 'api-unreachable'),
          logLevel: low ? 'info' : 'debug', requiredLogLevel: 'debug', interfaceBound: true,
          ...(api ? { rate: { download: 2000, upload: 1000 } } : {}),
          summary: { windowEvents: visible ? 1 : 0, windowClients: visible ? 1 : 0, windowTargets: visible ? 1 : 0, ...(api ? { activeConnections: 1 } : {}) },
          facets: { clients: [], targets: [] }, groups: ['代理'],
          entries: visible ? [row] : [], matched: visible ? 1 : 0,
          ...(mode === 'truncated' ? { truncated: true, dropped: 2 } : {}),
        }),
      })
    })
    await page.goto('/connections')
    await expect(page.getByText('连接还看不到', { exact: true })).toBeVisible()
    await expect(page.getByText('dae 的日志级别是 info，要 debug 才会记录连接。', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '去日志页调整', exact: true })).toHaveAttribute('href', '/logs')
    mode = 'low-supported'
    await page.reload()
    await expect(page.getByText('连接还看不到', { exact: true })).toBeVisible()
    await expect(page.getByText('开启 dae 的 API 后就能看到进行中的连接和流量。', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '开启 API', exact: true })).toBeVisible()
    mode = 'restart-visible'
    await page.reload()
    const notice = page.locator('.cn > .ui-notice')
    await expect(notice).toContainText('配置里已经开启 API，重启 dae 后生效。')
    await expect(notice.getByRole('button', { name: '重启 dae', exact: true })).toBeVisible()
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-row')).toContainText('example.com')
    mode = 'restart-hidden'
    await page.reload()
    await expect(page.getByText('连接还看不到', { exact: true })).toBeVisible()
    await expect(page.getByText('配置里已经开启 API，重启 dae 后生效。', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '重启 dae', exact: true })).toBeVisible()
    mode = 'api-unreachable'
    await page.reload()
    await expect(page.locator('.cn > .ui-notice')).toContainText('暂时连不上 dae 的 API，显示的是之前的记录。')
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-row')).toContainText('example.com')
    mode = 'truncated'
    await page.reload()
    await expect(page.locator('.cn-foot')).toContainText('连接太多，只列出一部分。')
    await expect(page.locator('.cn-foot')).toContainText('有 2 条连接日志未能解析。')
    mode = 'stopped'
    await page.reload()
    await expect(page.getByText('dae 没有运行', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: '去概览启动', exact: true })).toHaveAttribute('href', '/')
    await page.unroute('**/api/v1/connections?*')
  })

  await test.step('连接页刷新不推动已读行，批量断开头看起、单条留在原处且失败也重读', async () => {
    const reference = Date.now()
    const at = (secondsAgo: number) => new Date(reference - secondsAgo * 1000).toISOString()
    type Row = { id: string; state: 'active'; at: string; network: 'tcp'; client: string; host: string; port: number; address: string; group: string; node: string; upload: number; download: number; uploadRate: number; downloadRate: number }
    const make = (index: number): Row => ({
      id: `c_f_b${index}`, state: 'active', at: at(index + 1), network: 'tcp', client: '192.0.2.10',
      host: `row-${index}.example.com`, port: 443, address: `203.0.113.${index + 1}:443`, group: index % 2 ? '代理' : '自动',
      node: '日本 03 IEPL', upload: 1000 + index, download: 2000 + index, uploadRate: 100, downloadRate: 200 + index,
    })
    let entries: Row[] = Array.from({ length: 40 }, (_, index) => make(index))
    let failBatch = false
    let removeSingle = false
    let batchRemoves = false
    const requests: string[] = []
    await page.route('**/api/v1/connections?*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      requests.push(`${request.method()} ${url.pathname}${url.search}`)
      if (request.method() === 'DELETE') {
        if (failBatch) {
          entries = entries.slice(1)
          return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'partial_failed', message: '部分断开失败' } }) })
        }
        if (batchRemoves) entries = []
        return route.fulfill({ status: 204 })
      }
      const limit = Number(url.searchParams.get('limit') || 0)
      const id = url.searchParams.get('id')
      const selected = id ? entries.find((row) => row.id === id) : undefined
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          serviceRunning: true, source: 'api', nativeApi: { supported: true, enabled: true, reachable: true },
          logsOk: true, logLevel: 'debug', requiredLogLevel: 'debug', interfaceBound: true, rate: { download: 5000000, upload: 1500000 },
          summary: { windowEvents: entries.length, windowClients: 1, windowTargets: entries.length, activeConnections: entries.length },
          facets: { clients: [], targets: [] }, groups: ['代理', '自动'], entries: entries.slice(0, limit), matched: entries.length,
          ...(selected ? { selected } : {}),
        }),
      })
    })
    await page.route('**/api/v1/connections/c_f_*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      requests.push(`${request.method()} ${url.pathname}`)
      const id = url.pathname.split('/').pop()
      if (removeSingle) entries = entries.filter((row) => row.id !== id)
      return route.fulfill({ status: 204 })
    })
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.goto('/connections')
    await expect(page.locator('.cn-row')).toHaveCount(40)
    const list = page.locator('.cn-list')
    await list.evaluate((el) => { el.scrollTop = 300 })
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(300)
    await page.waitForTimeout(100)
    const yBefore = (await page.locator('.cn-row[data-id="c_f_b15"]').boundingBox())!.y
    const scrollBefore = await list.evaluate((el) => el.scrollTop)
    entries = [{ ...make(99), id: 'c_f_new', host: 'new-top.example.com', at: at(0) }, ...entries]
    await expect(page.locator('.cn-list > .ui-banner')).toBeVisible({ timeout: 6000 })
    const yAfter = (await page.locator('.cn-row[data-id="c_f_b15"]').boundingBox())!.y
    expect(Math.abs(yAfter - yBefore)).toBeLessThanOrEqual(0.5)
    expect(await list.evaluate((el) => el.scrollTop)).toBe(scrollBefore)
    await expect(page.locator('.cn-row[data-id="c_f_new"]')).toHaveCount(0)
    await page.locator('.cn-list > .ui-banner').click()
    await expect(page.locator('.cn-row[data-id="c_f_new"]')).toBeVisible()
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0)

    const batch = page.locator('.ui-ph').getByRole('button', { name: '全部断开', exact: true })
    await list.evaluate((el) => { el.scrollTop = 300 })
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(300)
    await batch.click()
    await page.getByRole('alertdialog').getByRole('button', { name: '断开', exact: true }).click()
    await expect(page.locator('.ui-ph').getByRole('button', { name: '已断开', exact: true })).toBeVisible()
    await expect(page.locator('.cn-row')).toHaveCount(41)
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0)
    const deleteIndex = requests.findLastIndex((item) => item.startsWith('DELETE '))
    expect(deleteIndex).toBeGreaterThanOrEqual(0)
    expect(requests[deleteIndex + 1]).toMatch(/^GET \/api\/v1\/connections\?/)
    await expect(batch).toBeEnabled({ timeout: 3000 })

    await list.evaluate((el) => { el.scrollTop = 300 })
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(300)
    await page.locator('.cn-row[data-id="c_f_b10"]').click()
    await expect(page.locator('.cn-pane')).toBeVisible()
    const singleScroll = await list.evaluate((el) => el.scrollTop)
    removeSingle = true
    await page.locator('.cn-detail').getByRole('button', { name: '断开连接', exact: true }).click()
    await expect(page.locator('.cn-detail')).toContainText('已结束')
    await expect(page.locator('.cn-row[data-id="c_f_b10"]')).toHaveCount(1)
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(singleScroll)
    await page.locator('.cn-detail').getByRole('button', { name: '关闭详情', exact: true }).click()
    await expect(page.locator('.cn-row[data-id="c_f_b10"]')).toBeFocused()

    failBatch = true
    await list.evaluate((el) => { el.scrollTop = 300 })
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(300)
    await batch.click()
    await page.getByRole('alertdialog').getByRole('button', { name: '断开', exact: true }).click()
    await expect(page.locator('.cn > .ui-notice')).toContainText('部分断开失败')
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(0)
    const failedDelete = requests.findLastIndex((item) => item.startsWith('DELETE '))
    expect(requests[failedDelete + 1]).toMatch(/^GET \/api\/v1\/connections\?/)
    await expect(page.locator('.cn-row')).toHaveCount(entries.length)
    await page.unroute('**/api/v1/connections?*')
    await page.unroute('**/api/v1/connections/c_f_*')
  })

  await test.step('连接页手机端用底部面板显示详情', async () => {
    const reference = Date.now()
    const at = (secondsAgo: number) => new Date(reference - secondsAgo * 1000).toISOString()
    await page.route('**/api/v1/connections?*', (route) => {
      const url = new URL(route.request().url())
      const id = url.searchParams.get('id')
      const row = { id: 'c_f_mobile', state: 'active', at: at(30), network: 'tcp', client: '192.0.2.10', host: 'github.com', port: 443, address: '203.0.113.46:443', group: '代理', node: '日本 03 IEPL', upload: 1000, download: 2000, uploadRate: 100, downloadRate: 200 }
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          serviceRunning: true, source: 'api', nativeApi: { supported: true, enabled: true, reachable: true }, logsOk: true, logLevel: 'debug', requiredLogLevel: 'debug', interfaceBound: true,
          rate: { download: 200, upload: 100 }, summary: { windowEvents: 1, windowClients: 1, windowTargets: 1, activeConnections: 1 },
          facets: { clients: [], targets: [] }, groups: ['代理'], entries: [row], matched: 1, ...(id === row.id ? { selected: row } : {}),
        }),
      })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/connections')
    await expect(page.locator('.cn-row')).toHaveCount(1)
    await expect(page.locator('.cn-row')).toContainText('github.com')
    await page.locator('.cn-row').click()
    const sheet = page.locator('dialog.ui-sheet[open]')
    await expect(sheet).toBeVisible()
    await expect(sheet.locator('.cn-detail')).toContainText('github.com')
    await expect(sheet.locator('.cn-detail')).toContainText('进行中')
    const box = await sheet.locator('.ui-sheet__panel').boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y + box!.height).toBeGreaterThan(843)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await sheet.getByRole('button', { name: '只看这个客户端', exact: true }).click()
    await expect(page.locator('dialog.ui-sheet[open]')).toHaveCount(0)
    await expect(page.locator('.cn-chips')).toContainText('客户端 192.0.2.10')
    await page.locator('.cn-row').click()
    await expect(page.locator('dialog.ui-sheet[open]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog.ui-sheet[open]')).toHaveCount(0)
    await page.setViewportSize({ width: 1600, height: 900 })
    await page.unroute('**/api/v1/connections?*')
  })

  await test.step('日志页展示多级近期记录并保持最新在前', async () => {
    await page.route('**/api/v1/logs?*', (route) => {
      if (new URL(route.request().url()).searchParams.has('after')) return route.fulfill({ contentType: 'application/json', body: '[]' })
      return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        { timestamp: '2026-08-01T08:28:31Z', priority: 6, level: 'info', message: 'level=info msg="Network online."', cursor: '2026-08-01T08:28:31Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:32Z', priority: 6, level: 'info', message: 'level=info msg="Subscriptions fetched" duration=812ms', cursor: '2026-08-01T08:28:32Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:33Z', priority: 7, level: 'debug', message: 'level=debug msg="Group selects dialer" dialer=demo-sg group=proxy network=tcp4', cursor: '2026-08-01T08:28:33Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:34Z', priority: 6, level: 'info', message: 'level=info msg="Control plane built" duration=386ms', cursor: '2026-08-01T08:28:34Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:35Z', priority: 4, level: 'warning', message: 'level=warning msg="[Reload] Serve"', cursor: '2026-08-01T08:28:35Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:36Z', priority: 6, level: 'info', message: 'level=info msg="Bind to LAN" interface=ens2', cursor: '2026-08-01T08:28:36Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:37Z', priority: 6, level: 'info', message: 'level=info msg="Bind to WAN" interface=ens2', cursor: '2026-08-01T08:28:37Z', pid: '1487' },
        { timestamp: '2026-08-01T08:28:38Z', priority: 4, level: 'warning', message: 'level=warning msg="[Reload] Finished"', cursor: '2026-08-01T08:28:38Z', pid: '1487' },
      ]),
    }) })
    await page.goto('/logs')
    await expect(page.getByRole('heading', { name: '日志', level: 1, exact: true })).toBeVisible()
    const logRows = page.getByRole('list', { name: '日志列表' }).getByRole('listitem')
    await expect(logRows).toHaveCount(8)
    await expect(logRows.first()).toContainText('[Reload] Finished')
    const outputLevel = page.getByRole('combobox', { name: '输出级别' })
    await outputLevel.focus()
    await outputLevel.selectOption('trace')
    const confirmDialog = page.getByRole('alertdialog')
    await expect(confirmDialog).toContainText('输出级别改为 trace？')
    await page.keyboard.press('Escape')
    await expect(confirmDialog).toHaveCount(0)
    await expect(outputLevel).toHaveValue('debug')
    await expect(outputLevel).toBeFocused()
    await outputLevel.selectOption('info')
    await expect(confirmDialog).toContainText('输出级别改为 info？')
    await expect(confirmDialog).toContainText('保存前会校验配置，成功后重载 dae。')
    await confirmDialog.getByRole('button', { name: '保存并重载' }).click()
    await expect(confirmDialog).toHaveCount(0)
    await expect(outputLevel).toHaveValue('info')
    expect(readFileSync(configPath, 'utf8')).toContain('log_level: info')
    const levelGroup = page.getByRole('group', { name: '日志级别', exact: true })
    await levelGroup.getByRole('button', { name: '警告', exact: true }).click()
    await expect(logRows).toHaveCount(2)
    await levelGroup.getByRole('button', { name: '全部', exact: true }).click()
    await expect(logRows).toHaveCount(8)
    await page.unroute('**/api/v1/logs?*')
  })

  await test.step('故障诊断中心聚合公开检查并提供操作建议', async () => {
    await page.route('**/api/v1/diagnostics/report', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        generatedAt: '2026-08-01T08:30:00Z',
        overall: 'warning',
        counts: { ok: 7, warning: 1, error: 0, unknown: 1 },
        items: [
          { id: 'service', category: '服务', title: 'dae 服务', level: 'ok', summary: '服务运行正常', details: ['状态：active/running', '主进程 PID：1487'] },
          { id: 'service-boot', category: '服务', title: '开机状态', level: 'ok', summary: 'dae 已设为开机启动', details: ['systemd 状态：enabled'] },
          { id: 'configuration', category: '配置', title: '当前配置', level: 'ok', summary: '当前配置已通过 dae validate', details: ['路径：/etc/dae/config.dae'] },
          { id: 'geo', category: '数据', title: 'Geo 数据', level: 'warning', summary: '面板可见目录缺少 geosite.dat', suggestion: '如果路由使用 geosite，请先到 Geo 数据页更新数据' },
          { id: 'kernel', category: '运行环境', title: 'Linux 内核', level: 'ok', summary: 'Linux 内核信息可读', details: ['内核：6.12.0-amd64'] },
          { id: 'logs', category: '日志', title: '近期异常日志', level: 'unknown', summary: '无法读取 journald 日志', details: ['permission denied while reading a deliberately long diagnostic detail that must wrap on mobile instead of widening the page'] },
        ],
      }),
    }))
    await page.goto('/diagnostics')
    await expect(page.getByRole('heading', { name: '诊断', level: 1, exact: true })).toBeVisible()
    await expect(page.getByText('有几项要留意')).toBeVisible()
    await expect(page.getByRole('list', { name: '诊断项' }).locator(':scope > [role="listitem"]')).toHaveCount(6)
    await expect(page.getByText('如果路由使用 geosite，请先到 Geo 数据页更新数据')).toBeVisible()
    await expect(page.locator('.diagnostics-count')).toHaveCount(0)
    await expect(page.getByRole('button', { name: '查看完整运行日志' })).toHaveCount(0)
    await expect(page.getByText('当前配置已通过 dae validate')).toBeVisible()
    await expect(page.getByText('路径：/etc/dae/config.dae')).toBeHidden()
    await page.getByText('当前配置', { exact: true }).click()
    await expect(page.getByText('路径：/etc/dae/config.dae')).toBeVisible()
    await page.getByText('当前配置', { exact: true }).click()
    await expect(page.getByText('路径：/etc/dae/config.dae')).toBeHidden()
  })

  await test.step('移动端导航、核心列表与编辑器使用独立布局', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/nodes')
    await expect(page.getByRole('heading', { name: '节点', level: 1, exact: true })).toBeVisible()
    await expect(page.getByRole('navigation', { name: '主导航', exact: true })).toBeHidden()
    const mobileNav = page.getByRole('navigation', { name: '移动端导航', exact: true })
    await expect(mobileNav).toBeVisible()
    await expect(mobileNav.getByRole('link')).toHaveCount(5)
    const mobileOverview = mobileNav.getByRole('link', { name: '概览', exact: true })
    const mobileConfig = mobileNav.getByRole('link', { name: '配置', exact: true })
    const mobileSystem = mobileNav.getByRole('link', { name: '系统', exact: true })
    await expect(mobileConfig).not.toHaveAttribute('aria-current', 'page')
    await mobileConfig.click()
    await expect(page).toHaveURL(/\/rules$/)
    const configTabs = page.getByRole('tablist', { name: '配置子页面', exact: true })
    await expect(configTabs).toBeVisible()
    await expect(configTabs.getByRole('tab', { name: '分流规则', exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(configTabs.getByRole('tab', { name: '代理配置', exact: true })).toHaveCount(0)
    await mobileSystem.click()
    await expect(page).toHaveURL(/\/versions$/)
    const systemTabs = page.getByRole('tablist', { name: '系统子页面', exact: true })
    await expect(systemTabs).toBeVisible()
    await systemTabs.getByRole('tab', { name: 'Geo 数据', exact: true }).click()
    await expect(page).toHaveURL(/\/geo$/)
    await expect(systemTabs.getByRole('tab', { name: 'Geo 数据', exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(mobileSystem).toHaveAttribute('aria-current', 'page')
    await mobileOverview.click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
    await expect(mobileOverview).toHaveAttribute('aria-current', 'page')
    await expect(mobileConfig).not.toHaveAttribute('aria-current', 'page')
    await mobileConfig.click()
    await expect(page).toHaveURL(/\/rules$/)

    await page.goto('/nodes')
    let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: '编辑 proxy', exact: true }).click()
    const mobileGroupSheet = page.getByRole('dialog', { name: '分组 proxy' })
    await expect(mobileGroupSheet).toBeVisible()
    expect(await mobileGroupSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileGroupSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobileGroupSheet).toHaveCount(0)

    await page.getByRole('tab', { name: '订阅', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes\/subscriptions$/)
    const mobileSubRow = page.locator('.nr').filter({ hasText: 'e2e_sub' })
    await expect(mobileSubRow).toBeVisible()
    await mobileSubRow.click()
    const mobileSubSheet = page.getByRole('dialog', { name: '订阅 e2e_sub' })
    await expect(mobileSubSheet.getByLabel('地址', { exact: true })).toBeVisible()
    expect(await mobileSubSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileSubSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobileSubSheet).toHaveCount(0)

    await page.getByRole('tab', { name: '手动节点', exact: true }).click()
    await expect(page).toHaveURL(/\/nodes\/manual$/)
    await expect(page.locator('.nr').filter({ hasText: 'E2E-01' })).toBeVisible()
    await page.getByRole('button', { name: '导入节点', exact: true }).click()
    const mobileImport = page.getByRole('dialog', { name: '导入节点' })
    await expect(mobileImport).toBeVisible()
    expect(await mobileImport.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileImport.getByRole('button', { name: '取消', exact: true }).click()
    await expect(mobileImport).toHaveCount(0)

    await page.goto('/dns')
    // 名称独占一行，不会被挤成竖排
    expect((await page.locator('.cf-up b').first().boundingBox())!.height).toBeLessThan(30)
    await page.locator('.cf-up').first().click()
    const upstreamSheet = page.getByRole('dialog', { name: '上游 alidns' })
    await expect(upstreamSheet.getByLabel('地址', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    await upstreamSheet.getByRole('button', { name: '取消', exact: true }).click()
    await expect(upstreamSheet).toHaveCount(0)

    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae', platform: 'linux-amd64', ready: true, present: true,
            version: 'dae version v2.0.0',
            managed: { source: 'kdae', ref: '200', label: 'v2.0.0', installedAt: '2026-07-30T00:00:00Z', sha256: 'e2e' },
            rollbackAvailable: true, serviceActive: true,
          },
          job: { phase: 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ versions: [{
        source: 'kdae', ref: '200', label: 'v2.0.0', description: '稳定版本',
        publishedAt: '2026-07-30T00:00:00Z', installable: true, cached: true,
        cachedBytes: 33554432, cachedAt: '2026-07-30T00:00:00Z',
      }] }),
    }))
    await page.goto('/versions')
    await expect(page.getByRole('button', { name: '检查更新', exact: true })).toBeVisible()
    const versionMenu = page.getByRole('button', { name: 'dae 版本操作', exact: true })
    await expect(versionMenu).toBeVisible()
    await versionMenu.click()
    await expect(page.getByRole('menuitem', { name: '回退到上一版', exact: true })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: '卸载 dae', exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    const mobileVersionRow = page.locator('.cf-row.sr').filter({ hasText: 'v2.0.0' })
    await expect(mobileVersionRow).toContainText('使用中')
    await expect(mobileVersionRow.getByText('已下载', { exact: true })).toHaveCount(0)
    await expect(mobileVersionRow.getByRole('button', { name: '删除已下载的 v2.0.0' })).toHaveCount(0)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')

    await page.route('**/api/v1/config/backups', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([{
        id: 'mobile-e2e', name: '手机端备份', note: '验证长备注在窄屏内正常换行',
        createdAt: '2026-07-30T00:00:00Z', hash: '0123456789abcdef', size: 4096, sourcePath: '/etc/dae/config.dae', dnsVersions: 0, routingVersions: 0,
      }]),
    }))
    await page.goto('/config/backups')
    const mobileBackups = page.locator('.bk-row', { hasText: '手机端备份' })
    await expect(mobileBackups).toBeVisible()
    await expect(mobileBackups).toContainText('验证长备注在窄屏内正常换行')
    const mobileBackupAdd = page.getByRole('button', { name: '备份现在的配置', exact: true })
    expect(await mobileBackupAdd.evaluate((element) => getComputedStyle(element).borderTopWidth)).not.toBe('0px')
    await expect(page.locator('.shell-section-tabs').getByRole('tab', { name: '配置文件', exact: true })).toHaveAttribute('aria-selected', 'true')
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: '更多备份操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '选择多份删除', exact: true }).click()
    await mobileBackups.locator('input[type=checkbox]').check()
    await expect(page.getByRole('button', { name: '删除 1 份', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '取消', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '取消', exact: true }).click()
    await page.unroute('**/api/v1/config/backups')

    await page.goto('/diagnostics')
    await expect(page.getByRole('heading', { name: '诊断', level: 1, exact: true })).toBeVisible()
    await expect(page.getByRole('list', { name: '诊断项' }).locator(':scope > [role="listitem"]')).toHaveCount(6)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/diagnostics/report')

    await page.route('**/api/v1/logs?*', (route) => {
      if (new URL(route.request().url()).searchParams.has('after')) return route.fulfill({ contentType: 'application/json', body: '[]' })
      return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify([
        { timestamp: '2026-07-30T10:00:00Z', priority: 3, level: 'error', message: '较早的错误', cursor: '2026-07-30T10:00:00Z', pid: '101' },
        { timestamp: '2026-07-30T10:01:00Z', priority: 6, level: 'info', message: '中间的信息', cursor: '2026-07-30T10:01:00Z', pid: '101' },
        { timestamp: '2026-07-30T10:02:00Z', priority: 7, level: 'debug', message: '最新的调试', cursor: '2026-07-30T10:02:00Z', pid: '101' },
      ]),
    }) })
    await page.goto('/logs')
    await expect(page.getByRole('heading', { name: '日志', level: 1, exact: true })).toBeVisible()
    await expect(page.getByRole('list', { name: '日志列表' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByRole('list', { name: '日志列表' }).getByRole('listitem').first()).toContainText('最新的调试')
    await page.getByRole('group', { name: '日志级别', exact: true }).getByRole('button', { name: '调试', exact: true }).click()
    await expect(page.getByRole('list', { name: '日志列表' }).getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('list', { name: '日志列表' }).getByRole('listitem').first()).toContainText('最新的调试')
    await page.goto('/dashboard')
    await page.goto('/logs')
    await expect(page.getByRole('group', { name: '日志级别', exact: true }).getByRole('button', { name: '调试', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('list', { name: '日志列表' }).getByRole('listitem')).toHaveCount(1)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/logs?*')

    const longDescription = '用于验证移动端能够完整展示由当前 dae 导出的具体字段说明，即使说明包含连续地址 https://resolver.example.com/dns-query?client=mobile-with-a-very-long-identifier 也不能被裁掉。'
    await page.goto('/rules')
    const mobileRule = page.locator('button.cf-row').first()
    await mobileRule.click()
    const mobileRuleSheet = page.getByRole('dialog', { name: '第 1 条规则' })
    expect(await mobileRuleSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileRuleSheet.getByLabel('域名', { exact: true }).fill('geosite:mobile')
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]', { hasText: '放弃没填完的修改？' }).getByRole('button', { name: '继续编辑' }).click()
    await mobileRuleSheet.getByRole('button', { name: '完成', exact: true }).click()
    await expect(mobileRuleSheet).toHaveCount(0)
    await expect(mobileRule).toContainText('geosite:mobile')
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    await page.route('**/api/v1/dae/outline', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        version: 'mobile-e2e',
        leaves: ['string', 'bool', 'config.KeyableString'],
        structure: [{
          name: 'Routing', mapping: 'routing', desc: '路由设置',
          structure: [{
            name: 'DomainResolver',
            mapping: 'routing_domain_resolver_with_a_very_long_mapping_name',
            type: 'config.KeyableString',
            desc: longDescription,
            defaultValue: 'https://resolver.example.com/dns-query?client=mobile-with-a-very-long-identifier',
          }],
        }],
      }),
    }))
    // 手机上先列分组，系统返回键能从一组设置回到列表
    await page.goto('/global')
    const mobileGroups = page.locator('.set-group')
    await expect(mobileGroups).toHaveCount(5)
    await expect(mobileGroups.first()).toContainText('局域网 eth0 · 广域网自动识别')
    await expect(page.locator('.ui-setrow')).toHaveCount(0)
    await mobileGroups.filter({ hasText: '日志与端口' }).click()
    await expect(page).toHaveURL(/\/global\?group=log$/)
    await expect(page.locator('.ui-setrow').first()).toBeVisible()
    await page.goBack()
    await expect(mobileGroups).toHaveCount(5)
    await mobileGroups.filter({ hasText: '网络接口' }).click()
    await page.getByRole('button', { name: '全部设置', exact: true }).click()
    await expect(page).toHaveURL(/\/global$/)
    await expect(mobileGroups).toHaveCount(5)

    await page.goto('/config/fields')
    const schemaDescription = page.locator('.cf-field__desc').filter({ hasText: longDescription })
    await expect(schemaDescription).toHaveText(longDescription)
    await expect(page.locator('.shell-section-tabs')).toBeVisible()
    await expect(page.locator('.shell-section-tabs').getByRole('tab', { name: '配置文件', exact: true })).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('.mobile-nav a[aria-current="page"]')).toContainText('配置')
    const searchBox = await page.locator('.cf-search').boundingBox()
    const sectionBox = await page.locator('.cf-section').boundingBox()
    expect(searchBox && sectionBox).toBeTruthy()
    expect(Math.abs(searchBox!.y - sectionBox!.y)).toBeLessThanOrEqual(1)
    expect(sectionBox!.width).toBeGreaterThan(110)
    expect(sectionBox!.width).toBeLessThan(130)
    expect(await schemaDescription.evaluate((element) => {
      const style = getComputedStyle(element)
      return element.getBoundingClientRect().height / Number.parseFloat(style.lineHeight)
    })).toBeGreaterThan(2)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/dae/outline')

    await page.setViewportSize({ width: 430, height: 932 })
    await page.goto('/config')
    const mobileEditor = page.locator('.cf-input')
    const mobileOriginal = await mobileEditor.inputValue()
    const mobileSavebar = page.locator('.cf-save-dock .ui-savebar')
    await mobileEditor.fill(`${mobileOriginal}\n# 手机保存栏\n`)
    await expect(mobileSavebar).toBeVisible()
    const normalBar = await mobileSavebar.evaluate((element) => {
      const parts = [...element.children].map((child) => child.getBoundingClientRect())
      return { tops: parts.map((box) => box.top), height: element.getBoundingClientRect().height }
    })
    expect(normalBar.tops).toHaveLength(2)
    expect(Math.abs(normalBar.tops[0] - normalBar.tops[1])).toBeLessThanOrEqual(1)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    await mobileEditor.evaluate((element) => {
      const field = element as HTMLTextAreaElement
      field.focus()
      field.setSelectionRange(field.value.length, field.value.length)
    })
    for (let index = 0; index < 25; index += 1) await page.keyboard.press('Enter')
    await page.keyboard.type('# 手机末尾')
    await expect(mobileSavebar).toContainText('已修改')
    const mobileGeometry = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('.cf-code__row')]
      const last = rows.at(-1)?.getBoundingClientRect()
      const bar = document.querySelector('.cf-save-dock .ui-savebar')?.getBoundingClientRect()
      const field = document.querySelector<HTMLTextAreaElement>('.cf-input')
      return { lastBottom: last?.bottom ?? 0, barTop: bar?.top ?? 0, ended: field?.value.endsWith('# 手机末尾') ?? false }
    })
    expect(mobileGeometry.ended).toBe(true)
    expect(mobileGeometry.lastBottom).toBeLessThanOrEqual(mobileGeometry.barTop + 0.5)
    await mobileEditor.fill(mobileOriginal)
    await expect(page.locator('.cf-save-dock .ui-savebar')).toHaveCount(0)

    let mobileSuspended = true
    await page.route('**/api/v1/service', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        name: 'dae.service', activeState: 'active', subState: 'running', mainPid: 1487,
        suspended: mobileSuspended,
      }),
    }))
    await page.route('**/api/v1/service/actions/reload', (route) => {
      mobileSuspended = false
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok', action: 'reload', suspended: false }),
      })
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
    const suspendedAlert = page.locator('.ui-notice').filter({ hasText: '代理流量已停止处理，dae 进程还在运行。' })
    await expect(suspendedAlert).toBeVisible()
    await expect(suspendedAlert).toHaveText('代理流量已停止处理，dae 进程还在运行。')
    expect(await suspendedAlert.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    // 已经是暂停态：主按钮变成恢复运行，菜单里不再出现「暂停」
    await expect(page.getByRole('button', { name: '恢复运行' })).toBeVisible()
    await page.getByRole('button', { name: '更多操作' }).click()
    await expect(page.getByRole('menu').getByRole('menuitem', { name: '暂停', exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '恢复运行' }).click()
    await expect(suspendedAlert).toHaveCount(0)
    overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/service/actions/reload')
    await page.unroute('**/api/v1/service')
  })

  await test.step('外框更新提示：发布说明，去设置页更新', async () => {
    const targetPanelVersion = 'v1.0.0'
    await page.route('**/api/v1/panel/update', (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          check: { current: 'v0.9.6', latest: targetPanelVersion, updateAvailable: true, checkedAt: '2026-07-30T00:00:00Z' },
          status: { current: 'v0.9.6', binaryPath: '/usr/bin/kdae-panel', platform: 'linux/amd64', enabled: true, updatable: true, channel: 'stable' },
        }),
      })
    })
    for (const viewport of [{ width: 1600, height: 1120 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport)
      await page.goto('/')
      const bell = page.getByRole('button', { name: '面板有新版本', exact: true })
      await expect(bell).toBeVisible()
      await bell.click()
      const popover = page.locator('#update-popover')
      await expect(popover).toBeVisible()
      await expect(popover).toContainText(`面板有新版本 ${targetPanelVersion}`)
      await expect(popover).toContainText('现在是 v0.9.6')
      await expect(popover.getByRole('link', { name: '发布说明', exact: true }))
        .toHaveAttribute('href', 'https://github.com/tuoro/kdae-panel/releases/tag/v1.0.0')
      await popover.getByRole('link', { name: '去更新', exact: true }).click()
      await expect(page).toHaveURL(/\/settings$/)
      await expect(popover).not.toBeVisible()
      await page.locator('.sys').getByRole('button', { name: '更新', exact: true }).click()
      const dialog = page.locator('dialog.confirm[open]')
      await expect(dialog).toContainText(`更新面板到 ${targetPanelVersion}`)
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
    }
    await page.unroute('**/api/v1/panel/update')
    await page.setViewportSize({ width: 1600, height: 1120 })
  })

  await test.step('外观默认跟随系统，选过的留在这台设备上', async () => {
    const look = () => page.evaluate(() => ({
      chosen: document.documentElement.dataset.theme,
      scheme: getComputedStyle(document.body).colorScheme,
      bar: [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].filter((meta) => matchMedia(meta.media).matches).map((meta) => meta.dataset.theme),
    }))
    const choose = async (label: string) => {
      await page.getByRole('button', { name: '外观', exact: true }).click()
      await page.getByRole('menuitemradio', { name: label, exact: true }).click()
    }
    for (const scheme of ['dark', 'light'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      expect(await look()).toEqual({ scheme, bar: [scheme] })
    }
    await choose('深色')
    await page.reload()
    await page.getByRole('button', { name: '外观', exact: true }).click()
    await expect(page.getByRole('menuitemradio', { checked: true })).toHaveText('深色')
    await page.keyboard.press('Escape')
    expect(await look()).toEqual({ chosen: 'dark', scheme: 'dark', bar: ['dark'] })
    await choose('跟随系统')
    expect(await look()).toEqual({ scheme: 'light', bar: ['light'] })
  })

  await test.step('退出后凭密码重新登录并回到站内 redirect', async () => {
    await page.getByRole('button', { name: /^账户：/ }).click()
    await page.getByRole('button', { name: '退出登录' }).click()
    await expect(page.getByRole('heading', { name: '登录面板', exact: true })).toBeVisible()
    await page.goto('/login?redirect=/connections')
    await page.getByLabel('用户名', { exact: true }).fill('admin')
    await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await expect(page).toHaveURL(/\/connections$/)
    await expect(page.getByRole('heading', { name: '连接', level: 1, exact: true })).toBeVisible()
  })

  await test.step('会话过期返回登录页并提示', async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('kdae-panel:auth-expired')))
    await expect(page.getByRole('heading', { name: '登录面板', exact: true })).toBeVisible()
    await expect(page.getByText('登录已过期，请重新登录。', { exact: true })).toBeVisible()
  })

  await test.step('会话过期时配置草稿仍可取消离开并保留', async () => {
    await page.getByLabel('用户名', { exact: true }).fill('admin')
    await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
    await page.goto('/config')
    const editor = page.locator('.cf-input')
    await expect(editor).toHaveValue(/global \{/)
    const original = await editor.inputValue()
    await editor.fill(`${original}\n# 会话过期保留\n`)
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('kdae-panel:auth-expired')))
    await expect(page.getByRole('alertdialog')).toContainText('离开配置？')
    await page.getByRole('alertdialog').getByRole('button', { name: '继续编辑', exact: true }).click()
    await expect(page).toHaveURL(/\/config$/)
    await expect(editor).toHaveValue(/# 会话过期保留/)
    await editor.fill(original)
  })
})

test('面板下载的订阅：放弃修改仍认得出，取消下载不写配置', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('用户名', { exact: true }).fill('admin')
  await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()

  const oldItem = {
    tag: 'main_sub', url: 'https://feed.example.net/sub?token=secret', userAgent: 'clash-verge',
    localUrl: 'file://managed.d/main_sub-old', updatedAt: '2026-08-01T00:00:00Z',
  }
  const content = `group {\n}\nsubscription {\n  main_sub: '${oldItem.localUrl}'\n}\nrouting {\n  fallback: direct\n}\n`
  let managed = [oldItem]
  let saved = 0
  const pending: Array<() => void> = []
  await page.route('**/api/v1/config', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ path: '/etc/dae/config.dae', content, hash: 'h1', size: content.length, mode: '-rw-------', modifiedAt: '2026-08-01T00:00:00Z' }) })
    } else {
      saved += 1
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ hash: 'h2', savedAt: '2026-08-01T00:00:00Z' }) })
    }
  })
  await page.route('**/api/v1/subscriptions/managed', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ subscriptions: managed }) }))
  await page.route('**/api/v1/subscriptions/managed/prepare', async (route) => {
    const body = route.request().postDataJSON() as { tag: string; url: string; userAgent: string }
    await new Promise<void>((resolve) => pending.push(resolve))
    const localUrl = `file://managed.d/${body.tag}-${pending.length}`
    const item = { ...body, localUrl, updatedAt: '2026-08-02T00:00:00Z' }
    managed = [item, ...managed]
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify(item) }).catch(() => {})
  })
  await page.goto('/nodes/subscriptions')
  const row = page.locator('.nr').filter({ hasText: 'main_sub' })
  await expect(row).toBeVisible()
  await row.click()
  const editor = page.locator('form.ed')
  await expect(editor.getByLabel('下载方式', { exact: true })).toHaveValue('clash-verge')
  await expect(editor.getByLabel('地址', { exact: true })).toHaveValue(oldItem.url)

  // 改了名称并下载完成，配置草稿里先换成新订阅；放弃修改后旧订阅仍认得出是面板下载的。
  await editor.getByLabel('名称', { exact: true }).fill('main_new')
  await editor.getByRole('button', { name: '完成', exact: true }).click()
  await expect(editor.getByRole('button', { name: '下载中…', exact: true })).toBeDisabled()
  pending[0]()
  await expect(page.locator('.nr').filter({ hasText: 'main_new' })).toBeVisible()
  await page.locator('.cf-save-dock').getByRole('button', { name: '放弃修改', exact: true }).click()
  await page.locator('dialog.confirm[open]', { hasText: '放弃修改？' }).getByRole('button', { name: '放弃修改', exact: true }).click()
  const oldRow = page.locator('.nr').filter({ hasText: 'main_sub' })
  await expect(oldRow).toBeVisible()
  await oldRow.click()
  await expect(page.locator('form.ed').getByLabel('下载方式', { exact: true })).toHaveValue('clash-verge')
  await page.locator('form.ed').getByRole('button', { name: '取消', exact: true }).click()

  // 下载还没回来就取消并放弃：迟到的结果不能写进配置。
  await oldRow.click()
  const cancelEditor = page.locator('form.ed')
  await cancelEditor.getByLabel('名称', { exact: true }).fill('main_cancel')
  await cancelEditor.getByRole('button', { name: '完成', exact: true }).click()
  await expect(cancelEditor.getByRole('button', { name: '下载中…', exact: true })).toBeDisabled()
  await cancelEditor.getByRole('button', { name: '取消', exact: true }).click()
  await page.locator('dialog[open]', { hasText: '放弃没填完的修改？' }).getByRole('button', { name: '放弃', exact: true }).click()
  pending[1]()
  await page.waitForTimeout(300)
  await expect(page.locator('.nr').filter({ hasText: 'main_sub' })).toBeVisible()
  await expect(page.locator('.nr').filter({ hasText: 'main_cancel' })).toHaveCount(0)
  await expect.poll(() => saved).toBe(0)
  await oldRow.click()
  await expect(page.locator('form.ed').getByLabel('下载方式', { exact: true })).toHaveValue('clash-verge')
})

test('节点页切换、固定与取消固定', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('用户名', { exact: true }).fill('admin')
  await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()

  const nodes = [
    { id: 'n1', name: '香港 01', protocol: 'shadowsocks', subscription: 'sub', tcp: { state: 'healthy', latencyMs: 20, at: 1797931096 }, udp: { state: 'unavailable', latencyMs: null, at: 1797931096 } },
    { id: 'n2', name: '日本 02', protocol: 'vless', subscription: 'sub', tcp: { state: 'healthy', latencyMs: 10, at: 1797931096 }, udp: { state: 'healthy', latencyMs: 12, at: 1797931096 } },
  ]
  const groups = [
    { id: 'g_select', name: '选择', policy: 'select(0)', kind: 'select', tcp: 'n1', udp: 'n1', pinned: false, members: ['n1', 'n2'] },
    { id: 'g_pin', name: '自动', policy: 'min_moving_avg', kind: 'pin', tcp: 'n1', udp: 'n1', pinned: false, members: ['n1', 'n2'] },
  ]
  let putRequests = 0
  let deleteRequests = 0
  await page.route('**/api/v1/dae/groups**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const method = request.method()
    if (method === 'GET' && path === '/api/v1/dae/groups') {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ groups, nodes }) })
      return
    }
    if (method === 'PUT' && path.endsWith('/selection')) {
      putRequests += 1
      const member = (request.postDataJSON() as { member: string }).member
      const id = path.split('/')[5]
      const target = groups.find((group) => group.id === id)
      if (target) {
        target.tcp = member
        target.udp = member
        if (target.id === 'g_pin') target.pinned = true
      }
      await route.fulfill({ status: 204, body: '' })
      return
    }
    if (method === 'DELETE' && path.endsWith('/selection')) {
      deleteRequests += 1
      const id = path.split('/')[5]
      const target = groups.find((group) => group.id === id)
      if (target) target.pinned = false
      await route.fulfill({ status: 204, body: '' })
      return
    }
    await route.continue()
  })

  const nodeTestConfig = "group {\n  选择 {\n    policy: select(0)\n  }\n  自动 {\n    policy: min_moving_avg\n  }\n}\nnode {\n  pending_node: 'ss://198.51.100.10:443#pending_node'\n}\nrouting {\n  fallback: 选择\n}\n"
  await page.route('**/api/v1/config', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ path: '/etc/dae/config.dae', content: nodeTestConfig, hash: 'node-test', size: nodeTestConfig.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z' }),
  }))
  await page.goto('/nodes')
  await expect(page.getByRole('heading', { name: '节点', exact: true })).toBeVisible()
  await expect(page.locator('.nodes-page')).toContainText('选择')

  const selectCard = page.locator('.nd-card', { hasText: '选择' })
  const selectNodes = selectCard.locator('.nd-list .ui-node')
  await expect(selectNodes).toHaveCount(2)
  const japan = selectNodes.filter({ hasText: '日本 02' })
  await expect(japan).toHaveAttribute('aria-pressed', 'false')
  await japan.click()
  await expect.poll(() => putRequests).toBe(1)
  await expect(japan).toHaveAttribute('aria-pressed', 'true')
  await expect(selectNodes.filter({ hasText: '香港 01' })).toHaveAttribute('aria-pressed', 'false')

  const autoCard = page.locator('.nd-card', { hasText: '自动' })
  await autoCard.locator('.nd-toggle').click()
  const autoNodes = autoCard.locator('.nd-list .ui-node')
  await expect(autoNodes).toHaveCount(2)
  await autoNodes.filter({ hasText: '日本 02' }).click()
  await expect.poll(() => putRequests).toBe(2)
  await expect(autoCard).toContainText('已固定')
  const unpin = autoCard.getByRole('button', { name: '取消固定' })
  await expect(unpin).toBeVisible()
  await unpin.click()
  await expect.poll(() => deleteRequests).toBe(1)
  await expect(autoCard).not.toContainText('已固定')
  await expect(unpin).toHaveCount(0)

  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  }
  await expect(page.locator('.ui-facts')).toContainText('2 个分组')
  // 只保存没重载：有效链接但 dae 里还没有这个节点，不能报「不支持的链接」。
  await page.getByRole('tab', { name: '手动节点', exact: true }).click()
  const pendingRow = page.locator('.nr').filter({ hasText: 'pending_node' })
  await expect(pendingRow).toBeVisible()
  await expect(pendingRow).toContainText('dae 没有加载')
  await expect(pendingRow).not.toContainText('不支持的链接')
  await page.getByRole('tab', { name: '分组', exact: true }).click()
  await expect(page.locator('.ui-facts')).toContainText('2 个节点')
  const mobileNav = page.locator('.mobile-nav')
  await expect(mobileNav).toContainText('概览')
  await expect(mobileNav).toContainText('节点')
  await expect(mobileNav).toContainText('连接')
  await expect(mobileNav).toContainText('配置')
  await expect(mobileNav).toContainText('系统')
  await mobileNav.getByText('系统', { exact: true }).click()
  await expect(page).toHaveURL(/\/versions$/)
  await expect(page.locator('.shell-section-tabs')).toContainText('日志')
  await expect(page.locator('.shell-section-tabs')).toContainText('诊断')
})

async function e2eLogin(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('用户名', { exact: true }).fill('admin')
  await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '概览', exact: true })).toBeVisible()
}

test('规则测试从输入到高亮到打开规则（电脑和手机）', async ({ page }) => {
  await e2eLogin(page)
  const config = [
    'global { log_level: info }',
    'group {',
    '  media { policy: min_moving_avg }',
    '}',
    'routing {',
    '  domain(example.com) -> media',
    '  dport(443) -> direct',
    '  fallback: direct',
    '}',
    'dns {',
    '  upstream {',
    "    googledns: 'udp://192.0.2.53'",
    '  }',
    '}',
  ].join('\n')
  const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
  await page.route('**/api/v1/config', (route) => route.fulfill(json({
    path: '/etc/dae/config.dae', content: config, hash: 'rules-test', size: config.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z',
  })))
  await page.route('**/api/v1/dae/trace', (route) => route.fulfill(json({
    results: [{
      address: '192.0.2.1', outbound: 'media', missing: [],
      rules: [
        { index: 0, text: 'domain(example.com) -> media', matched: true },
        { index: -1, text: 'fallback: direct', matched: false },
      ],
    }],
    lookups: [{ type: 'A', status: 'NOERROR', upstream: 'udp://192.0.2.53:53', addresses: ['192.0.2.1'] }],
  })))
  await page.route('**/api/v1/dae/groups', (route) => route.fulfill(json({
    groups: [{ id: 'g_media', name: 'media', policy: 'select(0)', kind: 'select', tcp: 'n1', udp: 'n1', pinned: false, members: ['n1'] }],
    nodes: [{ id: 'n1', name: '日本 01', protocol: 'ss', subscription: '', tcp: { state: 'healthy', latencyMs: 62, at: 1 }, udp: null }],
    subscriptions: [],
  })))

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto('/rules')
    await expect(page.getByRole('heading', { name: '分流规则', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '规则测试', exact: true }).click()
    const input = page.getByPlaceholder('域名、网址或 IP')
    await input.fill('example.com')
    await page.getByRole('button', { name: '测试', exact: true }).click()
    await expect(page.locator('.tr-go')).toContainText('media')
    await expect(page.locator('.tr-go')).toContainText('日本 01 · 62 ms')
    await expect(page.locator('.tr-facts')).toContainText('来自上游 googledns')
    await expect(page.locator('.cf-row.hit')).toHaveCount(1)
    if (width === 390) {
      await page.getByRole('dialog', { name: '规则测试' }).getByRole('button', { name: '关闭', exact: true }).click()
    }
    await page.locator('.cf-row.hit').click()
    await expect(page.getByRole('heading', { name: '第 1 条规则', exact: true })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  }
})

test('查询日志从列表到详情到解析测试到清空缓存（电脑和手机）', async ({ page }) => {
  await e2eLogin(page)
  const config = [
    'global { log_level: info }',
    'dns {',
    '  upstream {',
    "    alidns: 'udp://192.0.2.53'",
    "    googledns: 'tcp+udp://192.0.2.54:53'",
    '  }',
    '}',
    'routing { fallback: direct }',
  ].join('\n')
  const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
  const records = [
    {
      id: '2026-12-23T23:15:56Z:dl_3', at: '2026-12-23T23:15:56Z', name: 'example.com', type: 'A', client: '192.0.2.10',
      status: 'NOERROR', cached: false, upstream: 'tcp+udp://192.0.2.54:53', elapsedMs: 38,
      answers: [
        { type: 'CNAME', ttl: 60, data: 'a.example.com' },
        { type: 'A', ttl: 60, data: '192.0.2.1' },
        { type: 'A', ttl: 60, data: '192.0.2.2' },
        { type: 'A', ttl: 60, data: '192.0.2.3' },
      ],
    },
    {
      id: '2026-12-23T23:15:55Z:dl_2', at: '2026-12-23T23:15:55Z', name: 'fail.example.com', type: 'AAAA', client: '192.0.2.11',
      status: 'TIMEOUT', cached: false, upstream: 'udp://192.0.2.53:53', elapsedMs: 5000, answers: [],
    },
  ]
  let logCalls = 0
  let entries = 342
  let cacheReads = 0
  await page.route('**/api/v1/config', (route) => route.fulfill(json({
    path: '/etc/dae/config.dae', content: config, hash: 'dns-log', size: config.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z',
  })))
  await page.route('**/api/v1/dae/dns/log**', (route) => {
    logCalls += 1
    return route.fulfill(json(logCalls === 1 ? { reset: true, records } : { reset: false, records: [] }))
  })
  await page.route('**/api/v1/dae/dns/cache', (route) => {
    if (route.request().method() === 'DELETE') {
      const deleted = entries
      entries = 0
      return route.fulfill(json({ deleted }))
    }
    cacheReads += 1
    return route.fulfill(json({ entries }))
  })
  await page.route('**/api/v1/dae/dns/query', async (route) => {
    const body = route.request().postDataJSON() as { upstream?: string }
    const upstream = body.upstream ?? ''
    const result = (type: string, url: string, elapsed: number, addresses: string[]) => ({
      type, status: 'NOERROR', upstream: url, elapsed_ms: elapsed, elapsedMs: elapsed,
      answers: addresses.map((data) => ({ type, ttl: 60, data })),
    })
    if (upstream === 'alidns') {
      return route.fulfill(json({ results: [
        result('A', 'udp://192.0.2.53:53', 15, ['192.0.2.53']),
        result('AAAA', 'udp://192.0.2.53:53', 12, ['2001:db8::53']),
      ] }))
    }
    if (upstream === 'googledns') {
      return route.fulfill(json({ results: [
        result('A', 'tcp+udp://192.0.2.54:53', 38, ['192.0.2.1', '192.0.2.2', '192.0.2.3', '192.0.2.4', '192.0.2.5']),
        result('AAAA', 'tcp+udp://192.0.2.54:53', 41, ['2001:db8::54']),
      ] }))
    }
    return route.fulfill(json({ results: [
      result('A', 'tcp+udp://192.0.2.54:53', 30, ['192.0.2.1']),
      result('AAAA', 'tcp+udp://192.0.2.54:53', 30, ['2001:db8::54']),
      { type: 'A', status: 'ASIS_UNAVAILABLE', upstream: 'asis', elapsed_ms: 0, elapsedMs: 0, answers: [] },
    ] }))
  })

  for (const width of [1440, 390]) {
    logCalls = 0
    entries = 342
    cacheReads = 0
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto('/dns/log')
    await expect(page.getByRole('heading', { name: 'DNS', exact: true })).toBeVisible()
    await expect(page.locator('.ql .cn-row')).toHaveCount(2)
    if (width === 1440) {
      const rows = page.locator('.ql .cn-row')
      await rows.first().focus()
      await page.keyboard.press('ArrowDown')
      await expect(rows.nth(1)).toBeFocused()
      await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true')
      await page.keyboard.press('ArrowUp')
      await expect(rows.first()).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(rows.first()).toBeFocused()
      await expect(rows.first()).not.toHaveAttribute('aria-current', 'true')
    }
    await expect(page.locator('.ui-facts')).toContainText('失败')
    await expect(page.locator('.ui-facts')).toContainText('缓存')
    if (width === 390) {
      await expect(page.locator('.ui-fact__lead').filter({ hasText: '缓存命中' })).toBeVisible()
      await expect(page.locator('.ui-fact__lead').filter({ hasText: '失败' })).toBeVisible()
    }
    await page.locator('#dns-actions').getByRole('button', { name: '解析测试', exact: true }).click()
    const emptyResolve = page.getByRole('dialog', { name: '解析测试' })
    await expect(emptyResolve.locator('input')).toBeFocused()
    await emptyResolve.getByRole('button', { name: '关闭', exact: true }).click()
    await page.locator('.ql .cn-row').first().click()
    const detail = width === 390 ? page.getByRole('dialog', { name: '查询详情' }) : page.locator('.cn-detail')
    await expect(detail).toContainText('192.0.2.1')
    await expect(detail).toContainText('192.0.2.2、192.0.2.3')
    await expect(detail).toContainText('经过 a.example.com')
    await expect(detail).toContainText('googledns')
    await expect(detail).toContainText('tcp+udp://192.0.2.54:53')
    await expect(detail).toContainText('缓存 60 秒')
    await detail.getByRole('button', { name: '解析测试', exact: true }).click()
    const resolve = page.getByRole('dialog', { name: '解析测试' })
    await expect(resolve.locator('input')).not.toBeFocused()
    await expect(resolve).toContainText('alidns')
    await expect(resolve).toContainText('googledns')
    await expect(resolve).toContainText('按规则使用')
    await expect(resolve).toContainText('192.0.2.53')
    await expect(resolve).toContainText('2001:db8::53')
    const banner = resolve.locator('.ui-notice--off')
    await expect(banner).toBeVisible()
    await expect(banner.locator('svg')).toBeVisible()
    await expect(banner.locator('span')).toContainText('DNS 请求规则把这个域名交给设备原来的 DNS 服务器')
    if (width === 390) {
      const lines = await banner.locator('span').evaluate((el) => {
        const style = getComputedStyle(el)
        return el.getBoundingClientRect().height / parseFloat(style.lineHeight)
      })
      expect(lines).toBeLessThanOrEqual(2.1)
    }
    await resolve.getByRole('button', { name: '关闭', exact: true }).click()
    if (width === 390) {
      await detail.getByRole('button', { name: '关闭详情', exact: true }).click()
    }
    await page.locator('#dns-actions').getByRole('button', { name: '解析测试', exact: true }).click()
    const resolveAgain = page.getByRole('dialog', { name: '解析测试' })
    await expect(resolveAgain.locator('input')).toHaveValue('example.com')
    await expect(resolveAgain.locator('input')).not.toBeFocused()
    await expect(resolveAgain.locator('.ql-rows')).toHaveCount(0)
    await expect(resolveAgain.locator('.ui-notice--off')).toHaveCount(0)
    await resolveAgain.getByRole('button', { name: '关闭', exact: true }).click()
    await page.getByRole('button', { name: '清空缓存', exact: true }).click()
    await expect(page.getByText('清空 DNS 缓存？', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: '清空', exact: true }).click()
    await expect(page.getByText('已清空', { exact: true })).toBeVisible()
    await expect(page.getByText('已清空 342 条', { exact: true })).toHaveCount(0)
    await expect.poll(() => cacheReads).toBeGreaterThanOrEqual(2)
    await expect(page.locator('.ui-facts')).toContainText('0 条')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    if (width === 1440) {
      const overflowY = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
      expect(overflowY).toBeLessThanOrEqual(1)
    }
  }
})

test('查询日志没开 API 时页头留空，dae 没运行时给去概览启动', async ({ page }) => {
  await e2eLogin(page)
  const config = [
    'global { log_level: info }',
    'dns { upstream { alidns: \'udp://192.0.2.53\' } }',
    'routing { fallback: direct }',
  ].join('\n')
  const json = (body: unknown) => ({ contentType: 'application/json', body: JSON.stringify(body) })
  let running = true
  let code = 'dae_api_disabled'
  await page.route('**/api/v1/config', (route) => route.fulfill(json({
    path: '/etc/dae/config.dae', content: config, hash: 'dns-no-api', size: config.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z',
  })))
  await page.route('**/api/v1/connections*', (route) => route.fulfill(json({
    serviceRunning: running, source: 'log', nativeApi: { supported: true, enabled: false, reachable: false },
  })))
  await page.route('**/api/v1/dae/dns/log**', (route) => route.fulfill({
    status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code, message: 'dae API 没有开启' } }),
  }))
  await page.route('**/api/v1/dae/dns/cache', (route) => route.fulfill(json({ entries: 0 })))

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/dns/log')
  await expect(page.getByText('查询日志还看不到', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '开启 API', exact: true })).toBeVisible()
  await expect(page.locator('.ui-ph__meta')).toBeHidden()
  await expect(page.locator('.ui-ph__actions')).toBeHidden()

  running = false
  code = 'dae_api_unreachable'
  await page.goto('/dns/log')
  await expect(page.getByText('dae 没有运行', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '去概览启动' })).toBeVisible()
  await expect(page.locator('.ui-ph__meta')).toBeHidden()
  await expect(page.locator('.ui-ph__actions')).toBeHidden()

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/dns/log')
  await expect(page.getByText('dae 没有运行', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: '去概览启动' })).toBeVisible()
  await expect(page.locator('.ui-ph__meta')).toBeHidden()
  await expect(page.locator('.ui-ph__actions')).toBeHidden()
})

test('连接详情在手机上仍是单列', async ({ page }) => {
  await e2eLogin(page)
  const row = {
    id: 'c_mobile', state: 'active', at: '2026-12-23T23:15:56Z', network: 'tcp', client: '192.0.2.10',
    host: 'example.com', port: 443, address: '192.0.2.1:443', group: 'media', node: '日本 01',
    upload: 100, download: 200, uploadRate: 0, downloadRate: 0,
  }
  await page.route('**/api/v1/connections?*', (route) => {
    const id = new URL(route.request().url()).searchParams.get('id')
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        serviceRunning: true, source: 'api', nativeApi: { supported: true, enabled: true, reachable: true },
        logsOk: true, logLevel: 'debug', requiredLogLevel: 'debug', interfaceBound: true,
        summary: { windowEvents: 1, windowClients: 1, windowTargets: 1, activeConnections: 1 },
        facets: { clients: [], targets: [] }, groups: ['media'], entries: [row], matched: 1,
        ...(id ? { selected: row } : {}),
      }),
    })
  })
  await page.route('**/api/v1/dae/trace', (route) => route.fulfill({
    contentType: 'application/json', body: JSON.stringify({ results: [], lookups: [] }),
  }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/connections')
  await page.locator('.cn-row').first().click()
  const sheet = page.getByRole('dialog', { name: '连接详情' })
  await expect(sheet).toBeVisible()
  await expect(sheet.locator('.cn-detail__facts.is-4')).toBeVisible()
  await expect.poll(async () => sheet.locator('.cn-detail__facts').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length)).toBe(1)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})
