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
const UPDATE_SCREENSHOTS = process.env.UPDATE_README_SCREENSHOTS === 'true'

async function capture(page: import('@playwright/test').Page, name: string, width: number, height: number) {
  if (!UPDATE_SCREENSHOTS) return
  await page.setViewportSize({ width, height })
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    document.scrollingElement?.scrollTo(0, 0)
  })
  await expect(page.locator('.n-message:visible')).toHaveCount(0, { timeout: 6_000 })
  await page.screenshot({
    path: join(here, '..', 'docs', 'screenshots', name),
    animations: 'disabled',
  })
}

async function maskConfigPathForScreenshot(route: import('@playwright/test').Route) {
  if (route.request().method() !== 'GET') return route.continue()
  const response = await route.fetch()
  const body = await response.json()
  await route.fulfill({
    response,
    json: { ...body, path: '/etc/dae/config.dae' },
  })
}

async function mockInstalledGeoForScreenshot(route: import('@playwright/test').Route) {
  if (route.request().method() !== 'GET') return route.continue()
  const response = await route.fetch()
  const body = await response.json()
  const files = body.status.files.map((file: { name: string }) => ({
    ...file,
    present: true,
    path: `/etc/dae/${file.name}`,
    targetPath: `/etc/dae/${file.name}`,
    size: file.name === 'geoip.dat' ? 24_371_200 : 47_923_712,
    modTime: '2026-08-01T08:00:00Z',
    shadowed: [],
  }))
  await route.fulfill({
    response,
    json: {
      ...body,
      status: {
        ...body.status,
        files,
        targetDir: '/etc/dae',
        managed: {
          source: 'loyalsoldier',
          repositories: ['Loyalsoldier/geoip', 'Loyalsoldier/v2ray-rules-dat'],
          tag: '20260801',
          updatedAt: '2026-08-01T08:00:00Z',
        },
        problem: undefined,
        warnings: [],
        serviceState: 'active',
      },
    },
  })
}

async function clickVisibleOption(page: import('@playwright/test').Page, text: string) {
  const option = page.locator('.n-base-select-option:visible', { hasText: text })
  await option.waitFor({ state: 'visible' })
  // Naive UI 的选项会随下拉动画移动，DOM 点击可避免 Playwright 在稳定性等待期间错过它。
  await option.evaluate((element) => (element as HTMLElement).click())
}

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

async function expectColumnsAligned(locator: import('@playwright/test').Locator) {
  await expect.poll(async () => {
    const bottoms = await locator.evaluateAll((columns) => columns.map((column) => column.getBoundingClientRect().bottom))
    if (bottoms.length < 2) return Number.POSITIVE_INFINITY
    return Math.max(...bottoms) - Math.min(...bottoms)
  }).toBeLessThanOrEqual(1)
}

// 一条链路走完初始化 → 概览 → 编排保存 → 退出重登：
// 这是唯一同时压到路由守卫、CSRF、配置事务与 dae 校验桩的测试，
// 步骤之间共享账号与磁盘状态，因此收在一个用例里按序执行。
test('首次初始化到编排保存的完整链路', async ({ page }) => {
  test.setTimeout(UPDATE_SCREENSHOTS ? 150_000 : 120_000)
  await test.step('通过一次性链接初始化管理员', async () => {
    await page.goto('/setup#bootstrap=e2e-bootstrap')
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg')
    expect((await page.request.get('/favicon.svg')).status()).toBe(200)
    await expect(page.getByRole('heading', { name: '创建管理员', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '完成初始化' })).toBeVisible()
    await capture(page, 'setup.png', 1600, 900)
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
    await expect(page.getByRole('heading', { name: 'Geo 数据', level: 2 })).toBeVisible()
    await expect(geoLink).toHaveAttribute('aria-current', 'page')
    await expect(dashboardLink).not.toHaveAttribute('aria-current', 'page')
    await expect(geoLink).toBeFocused()
    await expect(page.getByText('geoip.dat', { exact: true })).toBeVisible()
    await expect(page.getByText('geosite.dat', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: '来源管理' }).click()
    const manager = page.locator('.n-modal', { hasText: 'Geo 数据来源' })
    await manager.getByRole('button', { name: '添加来源' }).click()
    const editor = page.locator('.n-modal', { hasText: '添加自定义来源' })
    await editor.getByPlaceholder('例如：自建规则集').fill('E2E 自建规则')
    await editor.getByPlaceholder('https://…/geoip.dat', { exact: true }).fill('https://assets.example.com/geoip.dat')
    await editor.getByPlaceholder('https://…/geoip.dat.sha256sum', { exact: true }).fill('https://checks.example.com/geoip.dat.sha256sum')
    await editor.getByPlaceholder('https://…/geosite.dat', { exact: true }).fill('https://assets.example.com/geosite.dat')
    await editor.getByPlaceholder('https://…/geosite.dat.sha256sum', { exact: true }).fill('https://checks.example.com/geosite.dat.sha256sum')
    await editor.getByRole('button', { name: '保存来源' }).click()
    await expect(manager.getByText('E2E 自建规则')).toBeVisible()
    await manager.locator('.n-base-close').click()

    await page.reload()
    await page.getByRole('button', { name: '来源管理' }).click()
    const reopenedManager = page.locator('.n-modal', { hasText: 'Geo 数据来源' })
    const sourceRow = reopenedManager.locator('.geo-custom-source-row', { hasText: 'E2E 自建规则' })
    await expect(sourceRow).toContainText('assets.example.com')
    await reopenedManager.locator('.n-base-close').click()
    await expect(reopenedManager).toBeHidden()

    if (UPDATE_SCREENSHOTS) {
      await page.route('**/api/v1/dae/geo', mockInstalledGeoForScreenshot)
      await page.reload()
      await expect(page.getByText('/etc/dae/geoip.dat')).toBeVisible()
      await expect(page.getByText('Loyalsoldier 规则集', { exact: true })).toBeVisible()
    }
    await capture(page, 'geo.png', 1600, 1000)
    if (UPDATE_SCREENSHOTS) {
      await page.unroute('**/api/v1/dae/geo', mockInstalledGeoForScreenshot)
      await page.reload()
    }

    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: '来源管理' }).click()
    const mobileManager = page.locator('.n-modal', { hasText: 'Geo 数据来源' })
    await expect(mobileManager.getByText('E2E 自建规则')).toBeVisible()
    const modalBox = await mobileManager.boundingBox()
    expect(modalBox).not.toBeNull()
    expect(modalBox!.x).toBeGreaterThanOrEqual(0)
    expect(modalBox!.x + modalBox!.width).toBeLessThanOrEqual(390)
    expect(await mobileManager.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    await mobileManager.locator('.n-base-close').click()
    await expect(mobileManager).toBeHidden()

    await page.setViewportSize({ width: 1600, height: 900 })
    await page.getByRole('button', { name: '来源管理' }).click()
    const cleanupManager = page.locator('.n-modal', { hasText: 'Geo 数据来源' })
    const cleanupRow = cleanupManager.locator('.geo-custom-source-row', { hasText: 'E2E 自建规则' })
    await expect(cleanupRow).toBeVisible()
    await cleanupRow.getByRole('button', { name: '删除来源' }).click()
    await page.locator('.n-dialog').getByRole('button', { name: '删除来源' }).click()
    await expect(cleanupRow).toHaveCount(0)
    await expect(cleanupManager.getByText('尚未添加自定义来源')).toBeVisible()
    await cleanupManager.locator('.n-base-close').click()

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
              {
                path: '/etc/dae/geosite.dat.kdae-panel-previous',
                kind: 'rollback',
                size: 47_923_712,
                modTime: '2026-08-01T07:00:00Z',
                targetPath: '/etc/dae/geosite.dat',
                restorable: true,
                deletable: false,
              },
              {
                path: '/etc/dae/.kdae-panel-geo-abandoned-transaction-file-with-a-long-name',
                kind: 'temporary',
                size: 24_371_200,
                modTime: '2026-08-01T06:00:00Z',
                restorable: false,
                deletable: true,
              },
            ],
          },
        },
      })
    }
    await page.route('**/api/v1/dae/geo', residualRoute)
    await page.reload()
    await expect(page.getByRole('button', { name: '恢复缺失文件' })).toBeVisible()
    await expect(page.getByRole('button', { name: '清理安全残留' })).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
    await page.unroute('**/api/v1/dae/geo', residualRoute)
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
    await page.goto('/proxy')
    await expect(page.locator('.cf-save-dock')).toContainText('配置里没有 dns，已加入默认设置')
    // 订阅与分组不再强制等高：订阅通常只有一两行，被撑到与分组齐平后下半是
    // 空的。两张卡仍应在同一行起始，高度则各随内容。
    const [subscriptionBox, groupBox] = await Promise.all([
      page.getByTestId('subscriptions-card').boundingBox(),
      page.getByTestId('groups-card').boundingBox(),
    ])
    expect(subscriptionBox).not.toBeNull()
    expect(groupBox).not.toBeNull()
    expect(Math.abs(subscriptionBox!.y - groupBox!.y)).toBeLessThanOrEqual(1)
    for (const [toolbar, content] of [
      ['subscription-add', 'subscription-list'],
      ['group-add', 'group-list'],
    ] as const) {
      const positions = await Promise.all([
        page.getByTestId(toolbar).evaluate((element) => element.getBoundingClientRect().top),
        page.getByTestId(content).first().evaluate((element) => element.getBoundingClientRect().top),
      ])
      expect(positions[0], `${toolbar} 应固定在内容区上方`).toBeLessThan(positions[1])
    }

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
    await page.locator('.desktop-nav a').filter({ hasText: '代理配置' }).click()
    await expect(page).toHaveURL(/\/proxy$/)

    const dns = page.getByTestId('dns-card')
    // 收起时那一行摘要必须说清里面有什么，否则用户不敢不展开
    await expect(dns).toContainText('2 个上游 · 4 条规则')
    await dns.locator('.fold-card-toggle').click()

    // 手机上展开后，卡片头必须拆成标题行与动作行。挤在一行会溢出视口，
    // 而 html/body 是 overflow-x: clip，溢出的部分不会有滚动条、直接被裁掉：
    // DNS 的「编辑」曾整个跑到视口外，收起用的箭头也被挤没。
    await page.setViewportSize({ width: 390, height: 844 })
    for (const card of [dns]) {
      const head = card.locator('.fold-card-head')
      expect(await head.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
      await expect(card.locator('.fold-card-chevron')).toBeVisible()
      const edit = card.locator('.fold-card-actions').getByRole('button', { name: '编辑' })
      const box = await edit.boundingBox()
      expect(box, '「编辑」应在视口内').not.toBeNull()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(390)
    }
    await page.setViewportSize({ width: 1600, height: 900 })

    await dns.locator('.fold-card-actions').getByRole('button', { name: '编辑' }).click()
    const dnsModal = page.getByTestId('dns-editor-modal')
    const dnsSimpleTab = dnsModal.locator('.n-tabs-tab', { hasText: '简单模式' })
    const dnsAdvancedTab = dnsModal.locator('.n-tabs-tab', { hasText: '进阶模式' })
    await expect(dnsSimpleTab).toHaveClass(/n-tabs-tab--active/)
    await expect.poll(async () => (await dnsModal.boundingBox())?.height || 0).toBeGreaterThan(600)
    const dnsModalLayout = await dnsModal.evaluate((element) => {
      const content = element.querySelector<HTMLElement>(':scope > .n-card-content')
      const footer = element.querySelector<HTMLElement>(':scope > .n-card__footer')
      const modalRect = element.getBoundingClientRect()
      const contentRect = content?.getBoundingClientRect()
      const footerRect = footer?.getBoundingClientRect()
      return {
        background: getComputedStyle(element).backgroundColor,
        height: modalRect.height,
        overflow: getComputedStyle(element).overflow,
        contentOverflowY: content ? getComputedStyle(content).overflowY : '',
        contentInside: !!contentRect && contentRect.bottom <= modalRect.bottom + 1,
        footerInside: !!footerRect && footerRect.bottom <= modalRect.bottom + 1,
      }
    })
    expect(dnsModalLayout).toMatchObject({
      background: 'rgb(44, 44, 50)',
      overflow: 'hidden',
      contentOverflowY: 'auto',
      contentInside: true,
      footerInside: true,
    })
    expect(dnsModalLayout.height).toBeGreaterThan(600)
    const ipPreferenceSelect = dnsModal.locator('.dns-settings-grid label', { hasText: 'IP 版本偏好' }).locator('.n-base-selection')
    await ipPreferenceSelect.click()
    const dnsSelectMenu = page.locator('.n-base-select-menu:visible')
    await expect(dnsSelectMenu).toBeVisible()
    await expect.poll(() => dnsSelectMenu.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(23, 26, 34)')
    await clickVisibleOption(page, '跟随请求（默认）')
    const simpleUpstream = dnsModal.getByTestId('dns-upstreams-editor').getByLabel('上游地址').first().locator('input')
    await simpleUpstream.fill('udp://1.1.1.1:53')
    await dnsAdvancedTab.click()
    const dnsSource = dnsModal.locator('textarea')
    const originalDNSBody = await dnsSource.inputValue()
    await expect(originalDNSBody).toContain("alidns: 'udp://223.5.5.5:53'")
    const advancedDNSDraft = `${originalDNSBody}\n# 仅保留在进阶草稿`
    await dnsSource.fill(advancedDNSDraft)
    await dnsSimpleTab.click()
    await expect(simpleUpstream).toHaveValue('udp://1.1.1.1:53')
    await dnsAdvancedTab.click()
    await expect(dnsSource).toHaveValue(advancedDNSDraft)
    await dnsModal.getByRole('button', { name: '取消' }).click()

    // 取消后两份草稿都应丢弃；重开看到的仍是配置正文，而不是任一未应用草稿。
    await dns.locator('.fold-card-actions').getByRole('button', { name: '编辑' }).click()
    const reopenedDNSModal = page.getByTestId('dns-editor-modal')
    await reopenedDNSModal.locator('.n-tabs-tab', { hasText: '进阶模式' }).click()
    await expect(reopenedDNSModal.locator('textarea')).toHaveValue(originalDNSBody)
    await reopenedDNSModal.locator('.n-tabs-tab', { hasText: '简单模式' }).click()
    await reopenedDNSModal.getByTestId('dns-upstreams-editor').getByLabel('上游地址').first().locator('input').fill('udp://1.1.1.1:53')
    const requestRules = reopenedDNSModal.getByTestId('dns-request-rules-editor')
    await requestRules.getByRole('button', { name: '添加规则' }).click()
    const nodeDNSRule = requestRules.locator('.dns-rule-row').last()
    await nodeDNSRule.getByLabel('DNS 条件类型').click()
    await clickVisibleOption(page, '节点解析 · node')
    await nodeDNSRule.getByLabel('DNS 条件字段').click()
    await clickVisibleOption(page, '节点名称包含')
    await nodeDNSRule.getByLabel('DNS 条件值').locator('input').fill('hk')
    await expect(nodeDNSRule.getByLabel('DNS 规则目标').locator('.n-base-selection')).toContainText('alidns')
    await reopenedDNSModal.getByRole('button', { name: '应用到配置' }).click()
    await expect(page.getByText('DNS 设置已应用到配置，保存并重载后生效')).toBeVisible()

    // 自定义 DNS 原文不应在卡片外常驻显示大段风险提示；只有准备从进阶模式
    // 转为简单模式时才提示，并要求再次确认。
    await dns.locator('.fold-card-actions').getByRole('button', { name: '编辑' }).click()
    const advancedDNSModal = page.getByTestId('dns-editor-modal')
    await advancedDNSModal.locator('.n-tabs-tab', { hasText: '进阶模式' }).click()
    const safeDNSBody = await advancedDNSModal.locator('textarea').inputValue()
    await advancedDNSModal.locator('textarea').fill(`${safeDNSBody}\n# 自定义 DNS 原文`)
    await advancedDNSModal.getByRole('button', { name: '应用到配置' }).click()
    await expect(dns.getByText('进阶配置', { exact: true })).toBeVisible()
    await expect(dns.getByText('当前 DNS 包含结构化编辑器未覆盖的内容')).toHaveCount(0)

    await dns.locator('.fold-card-actions').getByRole('button', { name: '编辑' }).click()
    const guardedDNSModal = page.getByTestId('dns-editor-modal')
    const guardedAdvancedTab = guardedDNSModal.locator('.n-tabs-tab', { hasText: '进阶模式' })
    const guardedSimpleTab = guardedDNSModal.locator('.n-tabs-tab', { hasText: '简单模式' })
    await expect(guardedAdvancedTab).toHaveClass(/n-tabs-tab--active/)
    await guardedSimpleTab.click()
    await expect(guardedDNSModal.getByText('当前 DNS 使用了简单模式无法表达的内容')).toBeVisible()
    await guardedDNSModal.getByRole('button', { name: '应用到配置' }).click()
    const dnsRebuildDialog = page.locator('.n-dialog', { hasText: '确认改用简单模式' })
    await expect(dnsRebuildDialog.getByRole('button', { name: '重建并应用' })).toBeVisible()
    await dnsRebuildDialog.getByRole('button', { name: '继续使用进阶模式' }).click()
    await expect(guardedAdvancedTab).toHaveClass(/n-tabs-tab--active/)
    await guardedDNSModal.locator('textarea').fill(safeDNSBody)
    await guardedDNSModal.getByRole('button', { name: '应用到配置' }).click()
    await expect(dns.getByText('进阶配置', { exact: true })).toHaveCount(0)

    await dns.getByRole('button', { name: '另存为' }).click()
    const dnsVersionModal = page.locator('.n-modal', { hasText: '保存 DNS 版本' })
    await dnsVersionModal.getByPlaceholder('例如：家庭网络').fill('家庭网络')
    await dnsVersionModal.getByRole('button', { name: '保存版本' }).click()
    await expect(dns).toContainText('家庭网络')

    const groups = page.getByTestId('groups-card')
    await groups.getByPlaceholder('新分组名，如 proxy').fill('proxy')
    await groups.getByRole('button', { name: '新建' }).click()

    await page.getByRole('button', { name: '导入节点' }).click()
    await page.getByPlaceholder(/vmess/).fill(NODE_LINKS)
    await expect(page.getByTestId('import-node-groups')).toContainText('proxy')
    await page.getByRole('button', { name: '加入配置' }).click()
    await expect(page.getByText('e2e-node.example.com').first()).toBeVisible()
    const groupItem = groups.locator('.group-item', { hasText: 'proxy' })
    await groupItem.locator('.group-row').first().locator('.n-base-selection').first().click()
    await clickVisibleOption(page, '固定节点')
    const fixedGroupModal = page.getByTestId('group-editor-modal')
    await expect(fixedGroupModal.getByRole('spinbutton')).toHaveCount(0)
    await fixedGroupModal.getByTestId('group-fixed-node-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'SG-01')
    await fixedGroupModal.getByRole('button', { name: '应用到配置' }).click()
    await expect(groupItem.getByText('SG-01', { exact: true })).toBeVisible()
    // 原文编辑收进溢出菜单：它是高级逃生口，不该和"导入节点"抢卡片头的位置
    await page.getByTestId('nodes-card').getByRole('button', { name: '更多节点操作' }).click()
    await page.locator('.n-dropdown-option').filter({ hasText: '编辑原文' }).click()
    const nodeSourceModal = page.locator('.n-modal', { hasText: '编辑节点原文' })
    await expect(nodeSourceModal).toBeVisible()
    await expect(page).toHaveURL(/\/proxy$/)
    await nodeSourceModal.getByRole('button', { name: '取消' }).click()

    const subscriptions = page.getByTestId('subscriptions-card')
    await subscriptions.getByPlaceholder('标签(可选)').fill('e2e_sub')
    await subscriptions.getByPlaceholder('https://example.com/subscription').fill('https://example.com/e2e')
    await subscriptions.getByRole('button', { name: '添加', exact: true }).click()
    const subscriptionRow = subscriptions.locator('tr', { hasText: 'e2e_sub' })
    await expect(subscriptionRow).toBeVisible()
    await subscriptionRow.getByRole('button', { name: '编辑' }).click()
    const subscriptionModal = page.locator('.n-modal', { hasText: '编辑订阅' })
    await subscriptionModal.getByPlaceholder('https://example.com/subscription').fill('https-file://example.com/e2e-updated')
    await subscriptionModal.getByRole('button', { name: '确定' }).click()
    await expect(subscriptionRow).toContainText('e2e-updated')

    await groupItem.getByRole('button', { name: '编辑' }).click()
    const groupModal = page.getByTestId('group-editor-modal')
    await groupModal.getByTestId('group-policy-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'min_moving_avg')
    await groupModal.getByRole('button', { name: '选择节点' }).click()
    await groupModal.getByTestId('group-node-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'E2E-01')
    await groupModal.getByRole('button', { name: '订阅节点' }).click()
    await groupModal.getByTestId('group-subscription-node-source').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'e2e_sub')
    await groupModal.getByTestId('group-subscription-node-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'SUB-HK')
    await groupModal.getByRole('button', { name: '整份订阅' }).click()
    await groupModal.getByTestId('group-subscription-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, 'e2e_sub')
    await groupModal.getByRole('button', { name: '应用到配置' }).click()
    await expect(groupItem).toContainText('节点：E2E-01')
    await expect(groupItem).toContainText('订阅 e2e_sub：SUB-HK')
    await expect(groupItem).toContainText('订阅：e2e_sub')

    await page.setViewportSize({ width: 390, height: 844 })
    await groupItem.getByRole('button', { name: '编辑', exact: true }).click()
    const mobileGroupModal = page.getByTestId('group-editor-modal')
    const mobileNodePicker = mobileGroupModal.getByTestId('group-node-picker-mobile')
    await expect(mobileNodePicker).toHaveText('已选择 1 个节点')
    await mobileNodePicker.click()
    const mobileNodeDrawer = page.locator('.mobile-node-picker-drawer')
    await expect(mobileNodeDrawer).toBeVisible()
    await mobileNodeDrawer.getByPlaceholder('搜索节点名称、协议或地址').fill('E2E')
    await expect(mobileNodeDrawer.locator('.mobile-node-picker-option')).toHaveCount(1)
    await expect(mobileNodeDrawer).toContainText('E2E-01')
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)
    await mobileNodeDrawer.getByRole('button', { name: '完成' }).click()
    await mobileGroupModal.getByRole('button', { name: '取消' }).click()
    await page.setViewportSize({ width: 1600, height: 900 })

    await page.getByRole('link', { name: '分流规则', exact: true }).click()
    await expect(page).toHaveURL(/\/rules$/)
    const rulesCard = page.locator('.rules-card')
    await rulesCard.getByRole('button', { name: '添加规则', exact: true }).click()
    const ruleEditor = page.locator('.ed')
    await ruleEditor.locator('.ed-cond textarea').first().fill('geosite:gfw')
    await ruleEditor.getByLabel('去向', { exact: true }).selectOption('proxy')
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
    expect(saved).toContain('filter: name(E2E-01)')
    expect(saved).toContain('filter: subtag(e2e_sub)')
    expect(saved).toContain('filter: subtag(e2e_sub) && name(SUB-HK)')
    expect(saved).toContain('domain(geosite:gfw) -> proxy')
    expect(saved).toContain('log_level: debug')
    expect(saved).toContain('lan_interface: eth0')
    expect(saved).toContain('wan_interface: auto')
    expect(saved).toContain("alidns: 'udp://1.1.1.1:53'")
    expect(saved).toContain('node(name_keyword: hk) -> alidns')
    expect(saved).not.toContain('仅保留在进阶草稿')

    await capture(page, 'orchestration.png', 1600, 1120)
    const capabilityPattern = '**/api/v1/dae/capabilities'
    const maskCapabilityPath = async (route: import('@playwright/test').Route) => {
      const response = await route.fetch()
      const body = await response.json()
      await route.fulfill({ response, json: { ...body, binary: '/usr/bin/dae' } })
    }
    if (UPDATE_SCREENSHOTS) {
      await page.route(capabilityPattern, maskCapabilityPath)
    }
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
    await capture(page, 'dashboard.png', 1600, 900)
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
    if (UPDATE_SCREENSHOTS) {
      await page.unroute(capabilityPattern, maskCapabilityPath)
    }
  })

  await test.step('配置文件页：保存栏状态、差异、错误行、页签保留、重定向与字段说明', async () => {
    if (UPDATE_SCREENSHOTS) {
      await page.route('**/api/v1/config', maskConfigPathForScreenshot)
    }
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
    await expect(savebar).not.toContainText('没有保存成功')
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
    await expect(savebar).toContainText('没有通过 dae 的校验')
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
    await expect(savebar).toContainText('没有保存成功')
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
    await expect(page.locator('.cf-field')).toContainText('越往后记得越细。')
    await page.getByLabel('搜索字段').fill('')
    await expect(page.locator('.cf-fields-foot')).toContainText('由当前安装的 dae 给出 · v9.9.9')
    await page.getByRole('button', { name: '重新探测', exact: true }).click()
    await expect.poll(() => outlineCalls).toBeGreaterThan(1)
    await page.unroute('**/api/v1/dae/outline')
    await capture(page, 'schema.png', 1600, 1120)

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
    if (UPDATE_SCREENSHOTS) await page.unroute('**/api/v1/config', maskConfigPathForScreenshot)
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
    const length = row('每片多长').getByRole('textbox')
    await length.fill('100-50')
    await length.blur()
    await expect(length).toHaveAttribute('aria-invalid', 'true')
    await expect(length).toHaveValue('100-50')
    await expect(row('每片多长').getByRole('alert')).toContainText('没有写进配置：')
    await expect(savebar).toContainText('已修改 1 处')
    await length.fill('60-80')
    await length.blur()
    await expect(row('每片多长').getByRole('alert')).toHaveCount(0)
    await expect(savebar).toContainText('已修改 2 处')

    // 恢复默认；默认值以当前的 dae 为准
    await openGroup('日志与端口')
    await expect(row('连接表容量').getByRole('textbox')).toHaveAttribute('placeholder', '262144')
    await row('日志级别').getByRole('button', { name: '日志级别恢复默认' }).click()
    await expect(row('日志级别').getByRole('combobox')).toHaveValue('info')
    await expect(row('日志级别')).toContainText('默认')
    await expect(row('日志级别').getByLabel('改过，还没保存')).toBeVisible()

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
    await expect(row('局域网接口').getByRole('alert')).toContainText('没有写进配置：')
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
    await expect(page.locator('.set-others')).toContainText('还有 2 项在这里改不了：future_key、第 ')
    await page.locator('.set-others').getByRole('button', { name: '去原文改' }).click()
    await expectLine('future_key: 1')
    await openGroup('连接与 TLS')
    await row('每片隔多久').getByRole('button', { name: '去原文改' }).click()
    await expectLine('tls_fragment_interval: 10-20')
    await page.unroute('**/api/v1/dae/outline')
    await page.unroute('**/api/v1/config')
  })

  await test.step('分流规则：列表筛选、表单校验、原文、移动、模板和方案', async () => {
    const ruleContent = [
      'global {', '  log_level: info', '}', '',
      'group {', '  proxy {', '    policy: min_moving_avg', '  }', '  other {', '    policy: min_moving_avg', '  }', '}', '',
      'routing {',
      '  # 固定注释',
      '  domain(geosite:test-ads) -> block # 广告',
      '  dip(geoip:cn) -> proxy(must, mark: 0x800) # 代理',
      '  domain(full:site.test) -> other',
      '  fallback: direct',
      '}', '',
      'dns {', '  upstream {', "    alidns: 'udp://198.51.100.53:53'", '  }', '}', '',
    ].join('\n')
    let plans = [{ id: 'old-plan', kind: 'routing', name: '旧方案', content: 'fallback: direct', hash: 'old', createdAt: '2026-07-30T00:00:00Z', updatedAt: '2026-07-30T00:00:00Z' }]
    const configHandler = (route: import('@playwright/test').Route) => {
      if (route.request().method() !== 'GET') return route.continue()
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ path: '/etc/dae/config.dae', content: ruleContent, hash: 'rules-e2e', size: ruleContent.length, mode: '-rw-------', modifiedAt: '2026-07-30T00:00:00Z' }) })
    }
    const plansHandler = (route: import('@playwright/test').Route) => {
      const request = route.request(); const url = new URL(request.url()); const method = request.method(); const path = url.pathname
      if (path.endsWith('/section-versions') && method === 'GET') return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ schemaVersion: 1, versions: plans }) })
      const body = method === 'GET' || method === 'DELETE' ? {} : request.postDataJSON() as { kind?: string; name?: string; content?: string }
      if (path.endsWith('/section-versions') && method === 'POST') {
        const saved = { id: 'new-plan', kind: body.kind || 'routing', name: body.name || '', content: body.content || '', hash: 'new', createdAt: '2026-07-30T00:00:00Z', updatedAt: '2026-07-30T00:00:00Z' }
        plans = [...plans, saved]; return route.fulfill({ contentType: 'application/json', body: JSON.stringify(saved) })
      }
      const id = path.split('/').pop() || ''
      if (plans.some((plan) => plan.id === id)) {
        if (method === 'PUT') {
          const index = plans.findIndex((plan) => plan.id === id)
          plans[index] = { ...plans[index], name: body.name ?? plans[index].name, content: body.content ?? plans[index].content }
          return route.fulfill({ contentType: 'application/json', body: JSON.stringify(plans[index]) })
        }
        if (method === 'DELETE') { plans = plans.filter((plan) => plan.id !== id); return route.fulfill({ status: 204, body: '' }) }
      }
      return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { message: 'not found' } }) })
    }
    await page.route('**/api/v1/config', configHandler)
    await page.route('**/api/v1/config/section-versions**', plansHandler)
    await page.goto('/rules')
    const rules = page.locator('.rules-card')
    const editor = page.locator('.ed')
    await expect(page.getByRole('heading', { name: '分流规则', level: 1, exact: true })).toBeVisible()
    await expect(page.locator('.desktop-nav a[aria-current="page"]')).toContainText('分流规则')
    await expect(page.locator('.rules-card .rule-row:not(.rule-rest)')).toHaveCount(3)
    await expect(rules).toContainText('域名 geosite:test-ads')
    await expect(rules).toContainText('目标地址 geoip:cn')
    await expect(rules).toContainText('标记 0x800')
    await expect(rules).toContainText('不接管 DNS')

    const search = page.getByLabel('搜索规则')
    await search.fill('测试')
    await search.fill('test-ads')
    await expect(rules.locator('.rule-row:not(.rule-rest)')).toHaveCount(1)
    await expect(rules.locator('.rule-row:not(.rule-rest)')).toContainText('1')
    await search.fill('')
    await page.getByLabel('按去向筛选').selectOption('block')
    await expect(rules.locator('.rule-row:not(.rule-rest)')).toHaveCount(1)
    await expect(rules.locator('.rule-row.rule-rest')).toBeVisible()
    await page.getByLabel('按去向筛选').selectOption('')
    await search.fill('没有这种规则')
    await expect(page.getByText('没有找到匹配的规则', { exact: true })).toBeVisible()
    await search.fill('')

    // 填错不写草稿；修好后可以写入，并开启不接管 DNS
    await rules.locator('.rule-row:not(.rule-rest)', { hasText: 'test-ads' }).click()
    await expect(editor.getByRole('heading', { name: '第 1 条规则', exact: true })).toBeVisible()
    const domainBox = editor.getByLabel('域名', { exact: true })
    await domainBox.fill('*.site.test')
    await editor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(editor.locator('.ui-field-error')).toContainText('通配符')
    await expect(page.locator('.cf-save-dock .ui-savebar')).toHaveCount(0)
    await domainBox.fill('geosite:new-ads')
    await editor.getByRole('switch', { name: '不接管 DNS', exact: true }).check()
    await editor.getByRole('button', { name: '完成', exact: true }).click()
    await expect(rules.locator('.rule-row:not(.rule-rest)').first()).toContainText('geosite:new-ads')
    await expect(rules.locator('.rule-row:not(.rule-rest)').first()).toContainText('不接管 DNS')
    await expect(rules.locator('.rule-row:not(.rule-rest)').first().locator('.ui-dot--ink')).toBeVisible()

    // 流量标记只在写了 mark 时出现；清空不写，未完成时切换/取消要确认
    await rules.locator('.rule-row:not(.rule-rest)', { hasText: 'geoip:cn' }).click()
    const markInput = editor.getByLabel('流量标记', { exact: true })
    await expect(markInput).toHaveValue('0x800')
    await markInput.fill('')
    await expect(markInput).toHaveCount(0)
    await rules.locator('.rule-row:not(.rule-rest)', { hasText: 'site.test' }).click()
    const discardDialog = page.locator('dialog[open]', { hasText: '放弃还没完成的修改？' })
    await expect(discardDialog).toBeVisible()
    await discardDialog.getByRole('button', { name: '继续编辑', exact: true }).click()
    await editor.getByRole('button', { name: '取消', exact: true }).click()
    await expect(discardDialog).toBeVisible()
    await discardDialog.getByRole('button', { name: '放弃修改', exact: true }).click()
    await expect(editor).toHaveCount(0)
    await expect(rules.locator('.rule-row:not(.rule-rest)', { hasText: 'geoip:cn' })).toContainText('标记 0x800')

    // 编辑原文：特殊语法可保存，表单改回不可用
    await rules.locator('.rule-row:not(.rule-rest)', { hasText: 'site.test' }).click()
    await editor.getByRole('button', { name: '规则操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '编辑原文', exact: true }).click()
    const rawRule = editor.getByLabel('规则原文', { exact: true })
    await rawRule.fill("domain('geosite:cn') -> direct")
    await editor.getByRole('button', { name: '完成', exact: true }).click()
    const specialRow = rules.locator('.rule-row.is-raw', { hasText: "domain('geosite:cn') -> direct" })
    await expect(specialRow).toBeVisible()
    await specialRow.click()
    await expect(editor.getByLabel('规则原文', { exact: true })).toHaveValue("domain('geosite:cn') -> direct")
    await editor.getByRole('button', { name: '规则操作', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: '用表单改', exact: true })).toBeDisabled()
    await page.keyboard.press('Escape')
    await editor.getByRole('button', { name: '取消', exact: true }).click()

    // 移动后编辑栏仍选中同一条，正在填的内容不丢
    await rules.locator('.rule-row:not(.rule-rest)', { hasText: 'geoip:cn' }).click()
    await expect(editor.getByLabel('去向', { exact: true })).toHaveValue('proxy')
    await editor.getByRole('button', { name: '规则操作', exact: true }).click()
    await page.getByRole('menuitem', { name: '上移', exact: true }).click()
    await expect(editor.getByRole('heading', { name: '第 1 条规则', exact: true })).toBeVisible()
    await expect(editor.getByLabel('去向', { exact: true })).toHaveValue('proxy')
    await expect(rules.locator('.rule-row:not(.rule-rest)').first()).toContainText('geoip:cn')
    await editor.getByRole('button', { name: '取消', exact: true }).click()

    // 常用模板：只代理指定设备，不再附带中国直连两行
    await page.getByRole('button', { name: '常用模板', exact: true }).click()
    const templateSheet = page.getByRole('dialog', { name: '常用模板' })
    await templateSheet.getByText('只代理指定设备', { exact: true }).click()
    await templateSheet.getByLabel('设备 MAC 地址').fill('02:42:ac:11:00:02')
    await templateSheet.getByRole('button', { name: '替换规则', exact: true }).click()
    await expect(rules.locator('.rule-row:not(.rule-rest)')).toHaveCount(3)
    await expect(rules.locator('.rule-row:not(.rule-rest)', { hasText: '来源设备' })).toContainText('02:42:ac:11:00:02')
    await expect(rules).not.toContainText('geosite:cn')

    // 方案另存、改动墨点、更新、换方案确认
    await page.getByRole('button', { name: '方案', exact: true }).click()
    await page.getByRole('menuitem', { name: '另存为方案', exact: true }).click()
    const planSheet = page.getByRole('dialog', { name: '另存为方案' })
    await planSheet.getByLabel('方案名称').fill('测试方案')
    await planSheet.getByRole('button', { name: '保存', exact: true }).click()
    await expect(page.getByRole('button', { name: '方案：测试方案', exact: true })).toBeVisible()
    await page.getByLabel('其余流量去向').selectOption('proxy')
    await page.getByRole('button', { name: /方案：测试方案/ }).click()
    await expect(page.getByRole('menuitem', { name: '更新「测试方案」', exact: true })).toBeVisible()
    await page.getByRole('menuitem', { name: '更新「测试方案」', exact: true }).click()
    await expect(page.getByRole('button', { name: '方案：测试方案', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '方案：测试方案', exact: true }).click()
    await page.getByRole('menuitem', { name: '旧方案', exact: true }).click()
    const switchDialog = page.locator('dialog[open]', { hasText: '切换方案？' })
    await expect(switchDialog).toContainText('会替换现在的')
    await expect(switchDialog).toContainText('保存之前可以放弃修改。')
    await switchDialog.getByRole('button', { name: '取消', exact: true }).click()
    await page.getByRole('button', { name: '方案：测试方案', exact: true }).click()
    await page.getByRole('menuitem', { name: '旧方案', exact: true }).click()
    await page.locator('dialog[open]', { hasText: '切换方案？' }).getByRole('button', { name: '替换规则', exact: true }).click()
    await expect(page.getByText('还没有规则，所有连接都按「其余流量」走', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '方案：旧方案', exact: true })).toBeVisible()

    // 没点完成就离开页面要确认
    await page.getByRole('button', { name: '添加规则', exact: true }).first().click()
    await editor.getByLabel('域名', { exact: true }).fill('geosite:leave')
    await page.locator('.desktop-nav a').filter({ hasText: '全局设置' }).click()
    const leaveDialog = page.locator('dialog[open]', { hasText: '放弃还没完成的修改？' })
    await expect(leaveDialog).toBeVisible()
    await leaveDialog.getByRole('button', { name: '继续编辑', exact: true }).click()
    await expect(page).toHaveURL(/\/rules$/)
    await page.locator('.desktop-nav a').filter({ hasText: '全局设置' }).click()
    await page.locator('dialog[open]', { hasText: '放弃还没完成的修改？' }).getByRole('button', { name: '离开', exact: true }).click()
    await expect(page).toHaveURL(/\/global$/)
    await page.unroute('**/api/v1/config', configHandler)
    await page.unroute('**/api/v1/config/section-versions**', plansHandler)
  })

  await test.step('设置页左右列保持同一底边', async () => {
    const targetPanelVersion = 'v1.0.0'
    let upgradeStarted = false
    let updateChannel: 'stable' | 'preview' = 'stable'
    await page.route('**/api/v1/panel/update/check', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        check: {
          current: 'v0.9.6',
          latest: targetPanelVersion,
          updateAvailable: true,
          checkedAt: '2026-07-30T00:00:00Z',
        },
        status: {
          current: 'v0.9.6',
          binaryPath: '/usr/bin/kdae-panel',
          platform: 'linux/amd64',
          enabled: true,
          updatable: true,
          channel: updateChannel,
        },
        job: { phase: 'idle' },
      }),
    }))
    await page.route('**/api/v1/panel/update/preference', async (route) => {
      if (route.request().method() !== 'PUT') return route.continue()
      const body = route.request().postDataJSON() as { channel?: 'stable' | 'preview'; enabled?: boolean }
      if (!body.channel) return route.continue()
      updateChannel = body.channel
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            current: 'v0.9.6',
            binaryPath: '/usr/bin/kdae-panel',
            platform: 'linux/amd64',
            enabled: true,
            updatable: true,
            channel: updateChannel,
          },
        }),
      })
    })
    await page.route('**/api/v1/panel/update', async (route) => {
      if (route.request().method() !== 'POST') return route.continue()
      upgradeStarted = true
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({ job: { phase: 'downloading' } }),
      })
    })
    await page.route('**/api/v1/health', (route) => {
      if (!upgradeStarted) return route.continue()
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ status: 'ok', version: targetPanelVersion }),
      })
    })

    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: '面板设置', level: 2 })).toBeVisible()
    await expectColumnsAligned(page.locator('.settings-page .equal-height-grid > *'))

    const githubCard = page.locator('.settings-github')
    await expect(githubCard.getByText('匿名访问')).toBeVisible()
    await githubCard.getByPlaceholder('github_pat_...').fill('github_pat_e2e0123456789abcdefghijklmnop')
    await githubCard.getByRole('button', { name: '保存 Token' }).click()
    await expect(githubCard.getByText('已配置')).toBeVisible()
    await expect(githubCard.getByPlaceholder('github_pat_...')).toHaveValue('')
    await githubCard.getByRole('button', { name: '清除' }).click()
    await page.locator('.n-dialog').getByRole('button', { name: '清除' }).click()
    await expect(githubCard.getByText('匿名访问')).toBeVisible()

    const forcedPanelCheck = page.waitForResponse((response) =>
      response.url().endsWith('/api/v1/panel/update/check') && response.request().method() === 'POST')
    await page.getByRole('button', { name: '立即检查' }).click()
    expect((await forcedPanelCheck).status()).toBe(200)

    const upgradeButton = page.getByTestId('panel-upgrade')
    await expect(upgradeButton).toHaveText(`升级到 ${targetPanelVersion}`)

    const currentVersion = page.locator('.settings-update-details dd').filter({ hasText: 'v0.9.6' })
    for (let index = 0; index < 5; index++) await currentVersion.click()
    const channelPicker = page.getByLabel('面板更新通道')
    await expect(channelPicker).toBeVisible()
    await channelPicker.locator('.n-base-selection').click()
    await clickVisibleOption(page, '预发布版（测试）')
    await expect(channelPicker).toContainText('预发布版（测试）')
    await channelPicker.locator('.n-base-selection').click()
    await clickVisibleOption(page, '稳定版')
    await expect(channelPicker).toContainText('稳定版')
    await capture(page, 'settings.png', 1600, 1250)

    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => page.locator('#main-content').evaluate((content) =>
      content.getBoundingClientRect().left)).toBeLessThanOrEqual(64)
    const buttonBoxes = await page.locator('.settings-update-buttons .n-button').evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect().toJSON()))
    expect(buttonBoxes).toHaveLength(2)
    expect(buttonBoxes[1].top).toBeGreaterThanOrEqual(buttonBoxes[0].bottom)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)
    for (const box of buttonBoxes) expect(box.right).toBeLessThanOrEqual(390)
    await page.setViewportSize({ width: 1600, height: 900 })

    const panelUpgrade = page.waitForRequest((request) =>
      request.url().endsWith('/api/v1/panel/update') && request.method() === 'POST')
    await upgradeButton.click()
    const restarted = page.waitForEvent('load')
    await page.locator('.n-dialog').getByRole('button', { name: '下载并升级' }).click()
    const upgradeRequest = await panelUpgrade
    expect(upgradeRequest.postDataJSON()).toEqual({ version: targetPanelVersion })
    await restarted
    await page.unroute('**/api/v1/panel/update/check')
    await page.unroute('**/api/v1/panel/update')
    await page.unroute('**/api/v1/panel/update/preference')
    await page.unroute('**/api/v1/health')
    await expect(page.getByRole('heading', { name: '面板设置', level: 2 })).toBeVisible()

    const selfUpdate = page.getByRole('switch', { name: '允许面板一键升级' })
    await expect(selfUpdate).toBeChecked()
    await expect(selfUpdate).toBeEnabled()
    // 开关点下去就先变样，保存请求还在路上。不等它完成就刷新，新页面可能读到保存
    // 之前的状态，后面那一下点击的方向就反了。
    const preferenceSaved = () => page.waitForResponse((response) =>
      response.url().endsWith('/api/v1/panel/update/preference') && response.request().method() === 'PUT')
    const disabled = preferenceSaved()
    await selfUpdate.click()
    expect((await disabled).ok()).toBe(true)
    await expect(selfUpdate).not.toBeChecked()
    await page.reload()
    const reloadedSelfUpdate = page.getByRole('switch', { name: '允许面板一键升级' })
    // 读取期间开关固定显示为关，先等它可用，"未选中"才说明真的保存成了关。
    await expect(reloadedSelfUpdate).toBeEnabled()
    await expect(reloadedSelfUpdate).not.toBeChecked()
    const enabled = preferenceSaved()
    await reloadedSelfUpdate.click()
    expect((await enabled).ok()).toBe(true)
    await expect(reloadedSelfUpdate).toBeChecked()
  })

  await test.step('卸载 dae 时由用户独立选择配置与 geo 去留', async () => {
    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae',
            platform: 'linux-amd64',
            ready: true,
            present: true,
            version: 'dae version v2.0.0',
            managed: {
              source: 'official',
              ref: 'v2.0.0',
              label: 'v2.0.0',
              installedAt: '2026-07-30T00:00:00Z',
              sha256: 'e2e',
            },
            rollbackAvailable: false,
            serviceActive: true,
          },
          job: { phase: 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ versions: [] }),
    }))

    await page.goto('/versions')
    await expect(page.getByRole('button', { name: '去设置 Token' })).toBeVisible()
    await page.getByRole('button', { name: '卸载 dae' }).click()
    const dialog = page.locator('.n-dialog')
    const purgeConfig = dialog.getByRole('checkbox', { name: '同时删除 dae 主配置文件' })
    const purgeGeo = dialog.getByRole('checkbox', { name: '同时删除面板可见的全部 geo 数据副本' })
    await expect(purgeConfig).toBeVisible()
    await expect(purgeGeo).toBeVisible()
    await expect(purgeConfig).not.toBeChecked()
    await expect(purgeGeo).not.toBeChecked()
    await dialog.getByRole('button', { name: '取消' }).click()
    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')
  })

  await test.step('预检并切换直接进入安装事务且不再二次确认', async () => {
    let installRequests = 0
    let compatibilityRequests = 0
    const versionSources: string[] = []
    await page.route('**/api/v1/dae/install', async (route) => {
      if (route.request().method() === 'POST') {
        installRequests++
        expect(route.request().postDataJSON()).toEqual({
          source: 'kdae', ref: '123456789', label: 'a1b2c3d',
        })
        await route.fulfill({
          status: 202,
          contentType: 'application/json',
          body: JSON.stringify({
            job: { phase: 'downloading', source: 'kdae', ref: '123456789', label: 'a1b2c3d' },
          }),
        })
        return
      }
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: {
            binaryPath: '/usr/bin/dae', platform: 'linux-amd64', ready: true, present: true,
            version: 'dae version v2.0.0',
            managed: {
              source: 'official', ref: 'v2.0.0', label: 'v2.0.0',
              installedAt: '2026-07-30T00:00:00Z', sha256: 'e2e',
            },
            rollbackAvailable: true, serviceActive: true,
          },
          job: { phase: installRequests ? 'done' : 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => {
      versionSources.push(new URL(route.request().url()).searchParams.get('source') || '')
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ versions: [{
          source: 'kdae', ref: '123456789', label: 'a1b2c3d', description: '待切换版本',
          publishedAt: '2026-07-01T00:00:00Z', installable: true,
        }] }),
      })
    })
    await page.route('**/api/v1/dae/compatibility', async (route) => {
      compatibilityRequests++
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ job: { phase: 'idle' } }),
      })
    })

    await page.goto('/versions')
    const sourceTabs = page.getByRole('tab')
    await expect(sourceTabs.first()).toHaveText('kdae 分支')
    await expect(sourceTabs.first()).toHaveAttribute('aria-selected', 'true')
    await expect.poll(() => versionSources[0]).toBe('kdae')
    const headline = page.locator('.version-headline')
    await expect(headline.locator('.version-headline-copy strong')).toHaveText('v2.0.0')
    await expect(headline.getByText(/有更新/)).toHaveCount(0)
    await expect(headline.getByText(/已是/)).toHaveCount(0)
    await expect(headline.getByRole('button', { name: /预检并切换到/ })).toHaveCount(0)
    await page.locator('tr', { hasText: 'a1b2c3d' }).getByRole('button', { name: '预检并切换' }).click()
    await expect.poll(() => installRequests).toBe(1)
    await expect(page.locator('.n-dialog')).toHaveCount(0)
    expect(compatibilityRequests).toBe(0)

    await page.unroute('**/api/v1/dae/install')
    await page.unroute('**/api/v1/dae/versions**')
    await page.unroute('**/api/v1/dae/compatibility')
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
            binaryPath: '/usr/bin/dae',
            platform: 'x86_64_v3_avx2',
            architecture: 'x86_64',
            preferredPlatform: 'x86_64_v3_avx2',
            ready: true,
            present: true,
            version: applying ? 'dae version v1.9.0' : 'dae version v2.0.0',
            managed: {
              source: 'official',
              ref: 'v2.0.0',
              label: 'v2.0.0',
              platform: 'x86_64_v2_sse',
              installedAt: '2026-07-30T00:00:00Z',
              sha256: 'e2e',
            },
            drifted: applying,
            rollbackAvailable: true,
            serviceActive: true,
            warnings: applying
              ? ['发现上一次安装留下的暂存备份，说明它在中途被打断；请核对上面的运行版本是否符合预期']
              : [],
          },
          job: applying
            ? { phase: 'applying', source: 'official', ref: 'v1.9.0', label: 'v1.9.0', cached: true }
            : { phase: 'idle' },
        }),
      })
    })
    await page.route('**/api/v1/dae/versions**', (route) => {
      const requested = new URL(route.request().url()).searchParams.get('source')
      if (requested !== 'official') {
        return route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ versions: [] }),
        })
      }
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          versions: [
            {
              source: 'official', ref: 'v2.0.0', label: 'v2.0.0', description: '当前稳定版',
              publishedAt: '2026-07-09T00:00:00Z', installable: true, cached: true,
              cachedAt: '2026-07-30T00:00:00Z', cachedBytes: 33_554_432,
            },
            {
              source: 'official', ref: 'v1.8.0', label: 'v1.8.0', description: '历史稳定版',
              publishedAt: '2026-06-12T00:00:00Z', installable: true,
            },
            {
              source: 'official', ref: 'v1.7.2', label: 'v1.7.2', description: '历史稳定版',
              publishedAt: '2026-05-18T00:00:00Z', installable: true,
            },
            {
              // 后端保持上游时间顺序，本地旧版本可能落在很后面；页面应把它提到当前版本之后。
              source: 'official', ref: 'v1.9.0', label: 'v1.9.0', description: '已保存在本机',
              publishedAt: '2026-07-01T00:00:00Z', installable: true, cached,
              cachedAt: '2026-07-30T00:00:00Z', cachedBytes: 33_554_432,
            },
          ],
        }),
      })
    })
    await page.route('**/api/v1/dae/cache', async (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      deleted = route.request().postDataJSON()
      cached = false
      await route.fulfill({ status: 204, body: '' })
    })

    await page.goto('/versions')
    await page.getByRole('tab', { name: '官方 dae' }).click()
    await expect(page.getByText('正在验证配置并替换二进制，随后会重启 dae，期间连接会短暂中断…')).toBeVisible()
    await expect(page.getByText(/发现上一次安装留下的暂存备份/)).toHaveCount(0)
    await expect(page.getByText(/磁盘上的二进制与面板记录不一致/)).toHaveCount(0)

    applying = false
    await page.reload()
    await page.getByRole('tab', { name: '官方 dae' }).click()
    const installCard = page.locator('.n-card', { hasText: '当前安装' }).first()
    await expect(installCard.getByText('x86_64', { exact: true })).toBeVisible()
    await expect(installCard.getByText('x86_64_v3_avx2', { exact: true })).toBeVisible()
    await expect(installCard.getByText('x86_64_v2_sse', { exact: true })).toBeVisible()
    const currentRow = page.locator('tr', { hasText: 'v2.0.0' })
    await expect(currentRow.getByRole('button', { name: '删除 v2.0.0 的本地缓存' })).toHaveCount(0)
    const row = page.locator('tr', { hasText: 'v1.9.0' })
    await expect(row.getByText('已下载')).toBeVisible()
    const visibleVersionLabels = page.locator('.n-data-table-tbody .version-label')
    await expect(visibleVersionLabels.nth(0)).toHaveText('v2.0.0')
    await expect(visibleVersionLabels.nth(1)).toHaveText('v1.9.0')
    await capture(page, 'versions.png', 1600, 1120)
    await row.getByRole('button', { name: '删除 v1.9.0 的本地缓存' }).click()
    await page.locator('.n-dialog').getByRole('button', { name: '删除缓存' }).click()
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
    await capture(page, 'logs.png', 1600, 900)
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
    await capture(page, 'diagnostics.png', 1600, 1120)
  })

  await test.step('移动端导航、核心列表与编辑器使用独立布局', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/proxy')
    await expect(page.getByRole('heading', { name: '代理配置', level: 1, exact: true })).toBeVisible()
    await expect(page.getByRole('navigation', { name: '主导航', exact: true })).toBeHidden()
    const mobileNav = page.getByRole('navigation', { name: '移动端导航', exact: true })
    await expect(mobileNav).toBeVisible()
    await expect(mobileNav.getByRole('link')).toHaveCount(5)
    const mobileOverview = mobileNav.getByRole('link', { name: '概览', exact: true })
    const mobileConfig = mobileNav.getByRole('link', { name: '配置', exact: true })
    const mobileSystem = mobileNav.getByRole('link', { name: '系统', exact: true })
    await expect(mobileConfig).toHaveAttribute('aria-current', 'page')
    const configTabs = page.getByRole('tablist', { name: '配置子页面', exact: true })
    await expect(configTabs).toBeVisible()
    await expect(configTabs.getByRole('tab', { name: '代理配置', exact: true })).toHaveAttribute('aria-selected', 'true')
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
    await expect(page).toHaveURL(/\/proxy$/)

    let overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await expect(page.getByTestId('mobile-node-list')).toBeVisible()
    await expect(page.getByTestId('mobile-subscription-list')).toBeVisible()

    await page.getByTestId('groups-card').locator('.group-item', { hasText: 'proxy' })
      .getByRole('button', { name: '编辑', exact: true }).click()
    const mobileGroupModal = page.getByTestId('group-editor-modal')
    await mobileGroupModal.getByTestId('group-policy-picker').locator('.n-base-selection').click()
    await clickVisibleOption(page, '固定节点')
    expect(await mobileGroupModal.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await expect(mobileGroupModal.locator('.group-fixed-node-hint')).toBeVisible()
    await mobileGroupModal.getByRole('button', { name: '取消' }).click()

    await page.getByTestId('dns-card').locator('.fold-card-toggle').click()
    await page.getByTestId('dns-card').locator('.fold-card-actions')
      .getByRole('button', { name: '编辑' }).click()
    const dnsModal = page.getByTestId('dns-editor-modal')
    const dnsModalBox = await dnsModal.boundingBox()
    expect(dnsModalBox).not.toBeNull()
    expect(dnsModalBox!.x).toBeGreaterThanOrEqual(0)
    expect(dnsModalBox!.x + dnsModalBox!.width).toBeLessThanOrEqual(390)
    await expect(dnsModal).toHaveCSS('height', '844px')
    expect(await dnsModal.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await dnsModal.getByRole('button', { name: '取消' }).click()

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
    const versionActions = page.locator('.version-toolbar-actions')
    const refreshAction = versionActions.getByRole('button', { name: '刷新' })
    const rollbackAction = versionActions.getByRole('button', { name: '回滚上一版' })
    const uninstallAction = versionActions.getByRole('button', { name: '卸载 dae' })
    await expect(refreshAction).toBeVisible()
    await expect(rollbackAction).toBeVisible()
    await expect(uninstallAction).toBeVisible()
    const actionBoxes = await Promise.all([
      refreshAction.boundingBox(),
      rollbackAction.boundingBox(),
      uninstallAction.boundingBox(),
    ])
    expect(actionBoxes.every((box) => box !== null)).toBe(true)
    const actionRows = actionBoxes.map((box) => box!.y)
    expect(Math.max(...actionRows) - Math.min(...actionRows)).toBeLessThanOrEqual(1)
    const mobileVersions = page.getByTestId('mobile-version-list')
    await expect(mobileVersions).toBeVisible()
    await expect(mobileVersions.getByText('已下载', { exact: true })).toBeVisible()
    await expect(mobileVersions.getByRole('button', { name: '删除 v2.0.0 的本地缓存' })).toHaveCount(0)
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
    await expect(page.locator('.rules-card .rule-row:not(.rule-rest)').first()).toBeVisible()
    await expect(page.locator('.ui-facts')).toContainText('规则')
    await expect(page.locator('.ui-facts')).toContainText('其余流量')
    await page.locator('.rules-card .rule-row:not(.rule-rest)').first().click()
    const mobileRuleSheet = page.getByRole('dialog', { name: /第 1 条规则/ })
    await expect(mobileRuleSheet).toBeVisible()
    const mobileRuleBox = await mobileRuleSheet.boundingBox()
    expect(mobileRuleBox).not.toBeNull()
    expect(mobileRuleBox!.x).toBeGreaterThanOrEqual(0)
    expect(mobileRuleBox!.x + mobileRuleBox!.width).toBeLessThanOrEqual(390)
    expect(await mobileRuleSheet.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
    await mobileRuleSheet.getByLabel('域名', { exact: true }).fill('geosite:mobile-rule')
    await mobileRuleSheet.getByRole('button', { name: '完成', exact: true }).click()
    await expect(page.locator('.rules-card .rule-row:not(.rule-rest)').first()).toContainText('geosite:mobile-rule')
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

  await test.step('更新弹层里的升级动作先收起弹层再打开确认框', async () => {
    const targetPanelVersion = 'v1.0.0'
    await page.route('**/api/v1/panel/update', (route) => {
      if (route.request().method() !== 'GET') return route.continue()
      return route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          check: { current: 'v0.9.6', latest: targetPanelVersion, updateAvailable: true, checkedAt: '2026-07-30T00:00:00Z' },
          status: {
            current: 'v0.9.6',
            binaryPath: '/usr/bin/kdae-panel',
            platform: 'linux/amd64',
            enabled: true,
            updatable: true,
            channel: 'stable',
          },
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
      await popover.getByRole('button', { name: '立即升级', exact: true }).click()
      await expect(popover).not.toBeVisible()
      await expect(page.locator('[popover]:popover-open')).toHaveCount(0)
      const dialog = page.locator('.n-dialog').filter({ hasText: '升级面板到' })
      await expect(dialog).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(dialog).not.toBeVisible()
      await expect(popover).not.toBeVisible()
    }
    await page.unroute('**/api/v1/panel/update')
    await page.setViewportSize({ width: 1600, height: 1120 })
  })

  await test.step('退出后凭密码重新登录并回到站内 redirect', async () => {
    await page.getByRole('button', { name: /^账户：/ }).click()
    await page.getByRole('button', { name: '退出登录' }).click()
    await expect(page.getByRole('heading', { name: '登录面板', exact: true })).toBeVisible()
    await page.goto('/login?redirect=/connections')
    await capture(page, 'login.png', 1600, 900)
    await page.getByLabel('用户名', { exact: true }).fill('admin')
    await page.getByLabel('密码', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await expect(page).toHaveURL(/\/connections$/)
    await expect(page.getByRole('heading', { name: '连接', level: 1, exact: true })).toBeVisible()
  })

  await test.step('会话过期返回登录页并提示', async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('kdae-panel:auth-expired')))
    await expect(page.getByRole('heading', { name: '登录面板', exact: true })).toBeVisible()
    await expect(page.getByText('登录会话已过期，请重新登录', { exact: true })).toBeVisible()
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

  await page.goto('/nodes')
  await expect(page.getByRole('heading', { name: '节点', exact: true })).toBeVisible()
  await expect(page.locator('.nd')).toContainText('选择')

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
