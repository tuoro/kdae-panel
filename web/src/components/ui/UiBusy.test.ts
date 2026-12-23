import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import UiBusy from './UiBusy.vue'

async function render(startedAt?: number): Promise<string> {
  const app = createSSRApp({ render: () => h(UiBusy, { text: '正在下载并校验', startedAt }) })
  return renderToString(app)
}

describe('UiBusy', () => {
  it('role=status 里的读屏文字不含秒数，可见秒数在 aria-hidden 里', async () => {
    const html = await render(Date.now() - 5000)
    expect(html).toContain('role="status"')
    expect(html).toContain('visually-hidden')
    expect(html).toMatch(/aria-hidden="true"[^>]*>正在下载并校验，已用 \d+ 秒/)
    expect(html).toContain('>正在下载并校验</span>')
  })

  it('没有 startedAt 就不写时间', async () => {
    const html = await render()
    expect(html).toContain('正在下载并校验')
    expect(html).not.toContain('已用')
  })
})
