import assert from 'node:assert/strict'
import process from 'node:process'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

async function test() {
  const server = process.env.TEST_DEV
    ? await (await createServer({
        server: { host: '127.0.0.1', port: 0 },
      })).listen()
    : await preview({
        preview: { host: '127.0.0.1', port: 0 },
      })
  let browser
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROME })
    const page = await browser.newPage()
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value) => {
            window.lastCopy = value
          },
        },
      })
    })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        console.error(message.text().slice(0, 250))
        errors.push(message.text())
      }
    })
    page.setDefaultTimeout(4000)
    await page.goto(server.resolvedUrls.local[0])
    const button = name => page.getByRole('button', { name, exact: true })
    const data = {
      workspace: {
        color: '#674ae8',
        tags: ['Vue', 'React'],
        status: 'Active',
        icon: 'palette',
        image: new URL('/cover.svg', page.url()).href,
        url: new URL('/preview.html', page.url()).href,
        unsafe: 'javascript:alert(1)',
        email: 'a@example.org',
        createdAt: 1735689600000,
      },
      palette: ['#abc', 'rgb(255 0 0 / 50%)', 'oklch(62% 0.18 270)'],
      series: [2, 4, 6],
      rows: Array.from({ length: 1000 }, (_, i) => ({ id: i, status: 'Pending' })),
    }
    for (const framework of ['Vue', 'React']) {
      await button(framework).click()
      await button('Raw').click()
      const editor = page.getByRole('textbox')
      await editor.fill('{')
      await page.getByRole('alert').waitFor()
      await editor.fill(JSON.stringify(data))
      await button('Enhanced').click()
      await page.locator('.sj-badge').first().waitFor()
      assert.equal(await page.locator('.sj-toggle svg path').count(), 3)
      assert.equal(await page.locator('.sj-badge svg path').count(), 2)
      assert.equal(await page.locator('.sj a svg path').count(), 2)
      assert.equal(await page.locator('.sj-tag').count(), 2)
      assert.equal(await page.locator('.sj-badge').first().textContent(), 'Active')
      assert.equal(await page.locator('.sj-hint').textContent(), '2025-01-01 00:00:00 UTC')
      assert.equal(await page.locator('.sj a').count(), 3)
      for (const [path, tag] of [
        ['cover.svg', 'img'],
        ['preview.html', 'iframe'],
      ]) {
        await page.locator(`a[href$="${path}"]`).focus()
        await page.locator(`.sj-preview ${tag}`).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('.sj-preview').waitFor({ state: 'detached' })
      }
      await button('Inspect #674ae8').click()
      const popup = page.locator('.sj-color-popover:popover-open')
      await popup.locator('[data-slot=colors-code]').first().waitFor()
      assert.equal(await popup.locator('[data-slot=colors-ramp] button').count(), 11)
      await popup.locator('[data-slot=colors-formats] button').first().click()
      await popup.getByText('Copied #674AE8').waitFor()
      assert.equal(await page.evaluate(() => window.lastCopy), '#674AE8')
      await page.keyboard.press('Escape')
      await popup.waitFor({ state: 'hidden' })
      await button('workspace').click()
      await page.locator('.sj-tag').first().waitFor({ state: 'detached' })
      await button('workspace').click()
      await button('palette').last().click()
      await page.locator('.sj-palette').waitFor()
      const palette = page.locator('.sj-palette')
      await palette.locator('[data-slot=colors-choice]').nth(1).click()
      await palette.getByText('#FF000080 · 50% opacity').waitFor()
      await palette.locator('[data-slot=colors-formats] button').nth(1).click()
      await palette.getByText('Copied rgb(255 0 0 / 50%)').waitFor()
      const shade = palette.locator('[data-slot=colors-ramp] button').first()
      const label = await shade.getAttribute('aria-label')
      await shade.click()
      assert.equal(await page.evaluate(() => window.lastCopy), label.slice(5))
      await button('chart').click()
      await page.locator('.sj-chart svg').hover()
      await page.locator('.sj-chart small').first().filter({ hasText: '#' }).waitFor()
      await button('table').click()
      const scroll = page.locator('.sj-scroll')
      await scroll.evaluate((el) => {
        el.scrollTop = el.scrollHeight
      })
      await page.locator('tr[data-index="999"]').waitFor()
      assert.equal(await page.locator('table').getAttribute('aria-rowcount'), '1001')
      assert.equal(await page.locator('tr[data-index="999"]').getAttribute('aria-rowindex'), '1001')
      assert.equal(await page.locator('tr[data-index="999"]').evaluate(el => el.offsetHeight), 40)
      assert.ok(await page.locator('tbody tr[data-index]').count() <= 15)
      assert.equal(await page.locator('tr[data-index="999"] .sj-badge').textContent(), 'Pending')
      await button('rows').click()
      await page.getByText('Show more · 30 of 1000').click()
      await page.getByText('Show more · 60 of 1000').waitFor()
      process.stdout.write(`${framework} passed\n`)
    }
    assert.deepEqual(errors, [])
  }
  finally {
    await browser?.close()
    await server.close()
  }
}
test().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
