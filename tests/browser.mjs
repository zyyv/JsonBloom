import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { chromium } from 'playwright-core'
import { createServer, preview } from 'vite'

async function checkBadge(locator) {
  const offsets = await locator.evaluate((badge) => {
    const center = (el) => {
      const rect = el.getBoundingClientRect()
      return rect.top + rect.height / 2
    }
    return {
      row: center(badge) - center(badge.closest('.jb-line, td')),
      icon: center(badge.querySelector('svg')) - center(badge),
    }
  })
  assert.ok(Math.abs(offsets.row) <= 0.5, `Badge offset: ${offsets.row}px`)
  assert.equal(offsets.icon, 0)
}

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
    const page = await browser.newPage({ colorScheme: 'dark' })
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
    const formatterChunks = new Set()
    page.on('request', (request) => {
      // Shiki grammars also emit chunks named html, typescript, markdown and yaml.
      const match = request.url().match(/\/assets\/(standalone|babel|estree|postcss)-/)
      if (match)
        formatterChunks.add(match[1])
    })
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
    await page.route('https://api.iconify.design/**', route => route.fulfill({
      contentType: 'image/svg+xml',
      body: route.request().url().includes('missing-icon.svg')
        ? 'missing'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><circle cx="12" cy="12" r="10"/></svg>',
    }))
    await page.goto(server.resolvedUrls.local[0])
    await page.locator('#demo .jb').waitFor()
    assert.equal(await page.locator('#demo .jb-annotation-image[src*="moon-slow-wind.svg"]').count(), 4)
    assert.equal(await page.locator('.hero .jb-chart circle, .hero .jb-chart polyline').count(), 0)
    assert.equal(await page.locator('.hero .jb-chart path[d*="C"]').count(), 2)
    const demo = page.locator('#demo')
    await demo.getByRole('button', { name: 'Toggle active' }).click()
    await demo.getByRole('button', { name: 'Copy JSON', exact: true }).click()
    assert.equal(await page.evaluate(() => JSON.parse(window.lastCopy).active), false)
    await demo.getByRole('button', { name: 'Raw', exact: true }).click()
    assert.equal(JSON.parse(await demo.locator('pre').textContent()).active, false)
    assert.equal(JSON.parse(await page.locator('#demo pre').textContent()).name, 'JsonBloom')
    const plugins = page.locator('#plugins')
    const choices = plugins.locator('.choices button')
    assert.equal(await choices.count(), 12)
    for (const [label, preview] of [
      ['JSON string', 'JSON'],
      ['Base64', 'Base64'],
      ['Markdown', 'Markdown'],
      ['Table', 'table'],
    ]) {
      await choices.filter({ hasText: label }).click()
      assert.equal(await plugins.locator('.jb').getByRole('button', { name: preview, exact: true }).getAttribute('aria-pressed'), 'true')
      if (label === 'Table')
        await plugins.locator('th[title="team?: string"]').waitFor()
      else
        await plugins.getByRole('button', { name: `Copy ${preview} preview` }).waitFor()
    }
    await plugins.getByRole('link', { name: 'Open in playground' }).click()
    await page.waitForURL('**/play?example=table')
    await page.getByRole('heading', { name: 'table.json' }).waitFor()
    await page.getByRole('button', { name: 'table', exact: true }).click()
    await page.locator('th[title="team?: string"]').waitFor()
    await page.goBack()
    await plugins.getByRole('button', { name: 'Status', exact: true }).click()
    await plugins.locator('.jb-badge').first().waitFor()
    await plugins.getByRole('button', { name: 'Chart', exact: true }).click()
    await plugins.locator('.jb-toggle').waitFor()
    await page.getByRole('link', { name: 'Play', exact: true }).click()
    await page.waitForURL('**/play')
    const button = name => page.getByRole('button', { name, exact: true })
    await page.getByLabel('Examples', { exact: true }).selectOption('ai')
    await page.getByRole('heading', { name: 'ai.json' }).waitFor()
    await page.getByRole('checkbox', { name: 'code', exact: true }).uncheck()
    await page.reload()
    assert.equal(await page.getByRole('checkbox', { name: 'code', exact: true }).isChecked(), false)
    await button('Get code').click()
    await button('Copy component').click()
    const snippet = await page.evaluate(() => window.lastCopy)
    assert.match(snippet, /<script setup/)
    assert.doesNotMatch(snippet, /plugin-code/)
    await button('Close').click()
    await button('Reset').click()
    const generated = mkdtempSync('./.generated-')
    try {
      writeFileSync(`${generated}/tsconfig.json`, JSON.stringify({
        extends: '../tsconfig.json',
        include: ['*.vue', '*.tsx'],
      }))
      for (const [renderer, ext] of [
        ['React', 'tsx'],
        ['Vue', 'vue'],
      ]) {
        await button(renderer).click()
        await page.locator(renderer === 'React'
          ? '.react-host .jb'
          : '.preview > .jb').waitFor()
        await button('Get code').click()
        await button('Copy component').click()
        writeFileSync(`${generated}/Inspector.${ext}`, await page.evaluate(() => window.lastCopy))
        await button('Close').click()
      }
      execFileSync('pnpm', [
        'exec',
        'vue-tsc',
        '--noEmit',
        '-p',
        generated,
      ], { stdio: 'inherit' })
    }
    finally {
      rmSync(generated, { recursive: true })
    }
    await button('Raw').click()
    await page.getByRole('textbox').fill('{"private":"hello world"}')
    await button('Format JSON').click()
    assert.match(await page.getByRole('textbox').inputValue(), /\n {2}"private"/)
    await button('Share').click()
    await button('Copy link').click()
    assert.doesNotMatch(await page.evaluate(() => window.lastCopy), /private/)
    await page.getByLabel('Include current JSON').check()
    await button('Copy link').click()
    const link = await page.evaluate(() => window.lastCopy)
    await page.goto(link)
    await page.reload()
    await page.getByText('"hello world"', { exact: true }).waitFor()
    await page.goto(new URL('/docs', page.url()).href)
    await page.getByRole('searchbox').fill('tablePlugin')
    await page.getByText(/import .*tablePlugin/).waitFor()
    await page.goto(new URL('/play', page.url()).href)
    await button('Switch to light mode').click()
    await page.reload()
    await button('Switch to dark mode').waitFor()
    const data = {
      workspace: {
        code: 'function sum(a,b){return a+b;}',
        color: '#674ae8',
        tags: ['Vue', 'React'],
        status: 'Active',
        icon: 'palette',
        weather: 'i-hugeicons-moon-slow-wind',
        missing: 'hugeicons:missing-icon',
        image: new URL('/cover.svg', page.url()).href,
        url: new URL('/preview.html', page.url()).href,
        unsafe: 'javascript:alert(1)',
        email: 'a@example.org',
        phone: 'tel:+1-202-555-0142',
        createdAt: 1735689600000,
      },
      palette: ['#abc', 'rgb(255 0 0 / 50%)', 'oklch(62% 0.18 270)'],
      series: [2, 4, 6],
      rows: Array.from({ length: 1000 }, (_, i) => ({
        id: i,
        status: 'Pending',
        ...(i === 1 && { note: null }),
        ...(i === 999 && {
          note: 'late',
          details: { ok: true },
          tags: ['A', 'B'],
        }),
      })),
    }
    for (const framework of ['Vue', 'React']) {
      await button(framework).click()
      await button('Reset').click()
      const viewer = page.locator('.jb')
      await viewer.waitFor()
      const fold = viewer.locator('.jb-fold[aria-expanded=true]').first()
      const gutter = () => viewer.locator('.jb-line').first().evaluate(el =>
        el.getBoundingClientRect().left - el.closest('.jb').getBoundingClientRect().left)
      const expandedWidth = await gutter()
      await fold.click()
      assert.ok(await gutter() < expandedWidth)
      const size = page.getByRole('slider', { name: 'Font size' })
      await size.press('End')
      assert.equal(await viewer.evaluate(el => getComputedStyle(el).fontSize), '24px')
      const family = page.getByRole('combobox', { name: 'Font family' })
      await family.selectOption({ label: 'Georgia' })
      assert.match(await viewer.evaluate(el => getComputedStyle(el).fontFamily), /Georgia/)
      assert.equal(await viewer.locator('.jb-line').count(), 1)
      await button('Reset').click()
      assert.equal(await viewer.evaluate(el => getComputedStyle(el).fontSize), '13px')
      assert.match(await viewer.evaluate(el => getComputedStyle(el).fontFamily), /monospace/)
      const collapsed = viewer.locator('.jb-fold').first()
      await button('Switch to dark mode').click()
      await page.locator('.jb[data-theme=dark]').waitFor()
      assert.equal(await viewer.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(26, 26, 26)')
      assert.equal(await collapsed.getAttribute('aria-expanded'), 'false')
      await collapsed.click()
      await button('Switch to light mode').click()
      await page.locator('.jb[data-theme=light]').waitFor()
      assert.equal(await viewer.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(242, 242, 240)')
      await button('Raw').click()
      const editor = page.getByRole('textbox')
      assert.equal(await editor.evaluate(el => getComputedStyle(el).fontSize), '13px')
      await editor.fill('{\n}')
      await editor.press('ArrowLeft')
      await editor.press('Tab')
      assert.equal(await editor.inputValue(), '{\n  }')
      assert.ok(await editor.evaluate(el => el === document.activeElement && el.selectionStart === 4))
      assert.equal(await editor.evaluate(el => getComputedStyle(el).outlineStyle), 'none')
      await editor.selectText()
      await editor.press('Tab')
      assert.equal(await editor.inputValue(), '  {\n    }')
      const payload = '{"active":true,"items":[1,2]}'
      await editor.fill(JSON.stringify({
        payload,
        base64: 'SGVsbG8sIEpzb25CbG9vbSE=',
        markdown: '## Notes\n\n**Ready** <img src=x onerror=alert(1)> ![alt](https://example.org/a.png)'.padEnd(300, ' '),
        thumbnail: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      }))
      await button('Enhanced').click()
      await button('JSON').press('Enter')
      await button('items').click()
      assert.equal(await button('items').getAttribute('aria-expanded'), 'true')
      assert.equal(await button('Toggle active').count(), 0)
      await button('Copy JSON preview').click()
      assert.equal(await page.evaluate(() => window.lastCopy), payload)
      await button('JSON').press('Space')
      await button('Copy JSON preview').waitFor({ state: 'detached' })
      await button('Base64').first().click()
      await button('Copy Base64 preview').click()
      assert.equal(await page.evaluate(() => window.lastCopy), 'Hello, JsonBloom!')
      await button('Base64').last().click()
      await viewer.getByAltText('Decoded Base64 image').evaluate(img => img.decode())
      const source = viewer.locator('.jb-line[data-encoded] > .jb-string')
      assert.ok(await source.evaluate(el => el.scrollWidth > el.clientWidth))
      await button('Markdown').click()
      await viewer.getByRole('heading', { name: 'Notes' }).waitFor()
      assert.equal(await viewer.locator('article strong').textContent(), 'Ready')
      assert.equal(await viewer.locator('article img').count(), 0)
      await button('Raw').click()
      await editor.fill('{"enabled":false,"rows":[{"ok":true},{"ok":false}]}')
      await button('Enhanced').click()
      const booleanToggle = button('Toggle enabled')
      const offColor = await booleanToggle.evaluate(el => getComputedStyle(el).color)
      await booleanToggle.click()
      assert.equal(await booleanToggle.getAttribute('aria-pressed'), 'true')
      const on = await booleanToggle.evaluate(async (el) => {
        const animations = el.getAnimations({ subtree: true })
        await Promise.all(animations.map(animation => animation.finished))
        return {
          slides: animations.some(animation => animation.transitionProperty === 'transform'),
          color: getComputedStyle(el).color,
        }
      })
      assert.ok(on.slides)
      assert.notEqual(on.color, offColor)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await booleanToggle.press('Space')
      assert.equal(await booleanToggle.textContent(), 'false')
      assert.equal(await booleanToggle.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await booleanToggle.press('Enter')
      await button('table').click()
      const cell = viewer.locator('table').getByRole('button', { name: 'Toggle rows.0.ok' })
      await cell.click()
      assert.equal(await cell.getAttribute('aria-pressed'), 'false')
      await button('Raw').click()
      assert.deepEqual(JSON.parse(await editor.inputValue()), {
        enabled: true,
        rows: [
          { ok: false },
          { ok: false },
        ],
      })
      await editor.fill('{')
      await page.getByRole('alert').waitFor()
      await editor.fill(JSON.stringify(data))
      await button('Enhanced').click()
      await page.locator('.jb-badge').first().waitFor()
      await checkBadge(page.locator('.jb-badge[data-tone=success]').first())
      const previewIcon = viewer.locator('.jb-annotation-image[src*="moon-slow-wind.svg"]')
      await previewIcon.evaluate(img => img.decode())
      assert.equal(await previewIcon.isVisible(), true)
      await viewer.locator('.jb-annotation-image[src*="missing-icon.svg"][hidden]').waitFor({ state: 'attached' })
      assert.ok((await viewer.textContent()).includes('hugeicons:missing-icon'))
      const code = page.locator('pre.jb-pre code')
      const enabled = page.getByRole('checkbox', { name: 'code', exact: true })
      await enabled.uncheck()
      await code.waitFor({ state: 'detached' })
      await enabled.check()
      const keyword = code.locator('span[style*="light-dark"]').first()
      await keyword.waitFor()
      const tokenColor = () => keyword.evaluate(el => getComputedStyle(el).color)
      assert.equal(await tokenColor(), 'rgb(171, 89, 89)')
      await button('Switch to dark mode').click()
      await page.locator('.jb[data-theme=dark]').waitFor()
      assert.equal(await tokenColor(), 'rgb(203, 118, 118)')
      await button('Switch to light mode').click()
      await page.locator('.jb[data-theme=light]').waitFor()
      assert.equal(await code.textContent(), data.workspace.code)
      assert.equal(await page.locator('.jb-toolbar').count(), 0)
      assert.equal(await page.locator('.jb-actions button svg').count(), 2)
      if (framework === 'Vue')
        assert.equal(formatterChunks.size, 0)
      await button('Format').click()
      await button('Origin').waitFor()
      await code.locator('span[style*="light-dark"]').first().waitFor()
      if (!process.env.TEST_DEV)
        assert.deepEqual([...formatterChunks].sort(), ['babel', 'estree', 'standalone'])
      assert.match(await code.textContent(), /\n {2}return a \+ b;/)
      const copyPath = await button('Copy').locator('path').getAttribute('d')
      await button('Copy').click()
      assert.notEqual(await button('Copied').locator('path').getAttribute('d'), copyPath)
      assert.equal(await page.evaluate(() => window.lastCopy), await code.textContent())
      await button('Origin').click()
      await button('Format').waitFor()
      await code.locator('span[style*="light-dark"]').first().waitFor()
      assert.equal(await code.textContent(), data.workspace.code)
      await button('Copy').click()
      await button('Copied').waitFor()
      assert.equal(await page.evaluate(() => window.lastCopy), data.workspace.code)
      assert.equal(await button('Copy').locator('path').getAttribute('d'), copyPath)
      await button('Format').click()
      assert.match(await code.textContent(), /\n {2}return a \+ b;/)
      assert.equal(await page.locator('.jb-toggle svg path').count(), 3)
      assert.equal(await page.locator('.jb-badge svg path').count(), 1)
      assert.equal(await viewer.getByText('"palette"', { exact: true }).count(), 1)
      assert.equal(await page.locator('.jb a svg path').count(), 4)
      assert.equal(await page.locator('.jb-tag').count(), 2)
      assert.equal(await page.locator('.jb-badge').first().textContent(), 'Active')
      assert.equal(await page.locator('.jb-hint').textContent(), '2025-01-01 00:00:00 UTC')
      assert.equal(await page.locator('.jb a').count(), 4)
      assert.equal(await page.locator('.jb a[href="tel:+12025550142"]').count(), 1)
      for (const [path, tag] of [
        ['cover.svg', 'img'],
        ['preview.html', 'iframe'],
      ]) {
        await page.locator(`a[href$="${path}"]`).focus()
        await page.locator(`.jb-preview ${tag}`).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('.jb-preview').waitFor({ state: 'detached' })
      }
      const toggle = name => page.getByRole('checkbox', { name, exact: true })
      assert.equal(await toggle('palette').count(), 0)
      assert.equal(await toggle('image').count(), 0)
      assert.equal(await toggle('email').count(), 0)
      await toggle('url').uncheck()
      assert.equal(await page.locator('.jb a').count(), 0)
      await toggle('url').check()
      await toggle('color').uncheck()
      assert.equal(await page.locator('.jb-swatch').count(), 0)
      assert.equal(await page.locator('.jb-toggle').filter({ hasText: 'palette' }).count(), 0)
      await toggle('color').check()
      await button('Inspect #674ae8').click()
      const popup = page.locator('.jb-color-popover:popover-open')
      await popup.locator('[data-slot=colors-code]').first().waitFor()
      await popup.locator('[data-slot=colors-caption] [data-slot=colors-status]').waitFor()
      assert.equal(await popup.locator('[data-slot=colors-ramp] button').count(), 11)
      await popup.locator('[data-slot=colors-formats] button').first().click()
      await popup.getByText('Copied #674AE8').waitFor()
      assert.equal(await page.evaluate(() => window.lastCopy), '#674AE8')
      await page.keyboard.press('Escape')
      await popup.waitFor({ state: 'hidden' })
      await button('workspace').click()
      await page.locator('.jb-tag').first().waitFor({ state: 'detached' })
      await button('workspace').click()
      await button('palette').last().click()
      await page.locator('.jb-palette').waitFor()
      const palette = page.locator('.jb-palette')
      await palette.locator('[data-slot=colors-choice]').nth(1).click()
      await palette.getByText('#FF000080 · 50% opacity').waitFor()
      await palette.locator('[data-slot=colors-formats] button').nth(1).click()
      await palette.getByText('Copied rgb(255 0 0 / 50%)').waitFor()
      const shade = palette.locator('[data-slot=colors-ramp] button').first()
      const label = await shade.getAttribute('aria-label')
      await shade.click()
      assert.equal(await page.evaluate(() => window.lastCopy), label.slice(5))
      await button('chart').click()
      const chart = page.locator('.jb-chart svg')
      assert.equal(await chart.locator('circle, polyline').count(), 0)
      assert.equal(await chart.locator('path[d*="C"]').count(), 2)
      for (const selector of [
        'nav b',
        '.toolbar h1',
        '.config .toggle',
        '.jb-chart strong',
        '.jb-toggle',
      ]) {
        assert.equal(await page.locator(selector).first().evaluate(el => getComputedStyle(el).fontSize), '14px', selector)
      }
      await chart.hover()
      await page.locator('.jb-chart small').first().filter({ hasText: '#' }).waitFor()
      await button('table').click()
      const scroll = page.locator('.jb-scroll')
      assert.deepEqual(await scroll.locator('th').allTextContents(), [
        'id',
        'status',
        'note?',
        'details?',
        'tags?',
      ])
      assert.equal(await scroll.locator('th').nth(2).getAttribute('title'), 'note?: null | string')
      assert.equal(await scroll.locator('tr[data-index="0"] td').nth(2).textContent(), '—')
      assert.equal(await scroll.locator('tr[data-index="1"] td').nth(2).textContent(), 'null')
      await scroll.evaluate((el) => {
        el.scrollTop = el.scrollHeight
      })
      await page.locator('tr[data-index="999"]').waitFor()
      assert.deepEqual(await scroll.locator('tr[data-index="999"] td').allTextContents(), [
        '999',
        'Pending',
        'late',
        'Object(1)',
        'Array(2)',
      ])
      assert.equal(await page.locator('table').getAttribute('aria-rowcount'), '1001')
      assert.equal(await page.locator('tr[data-index="999"]').getAttribute('aria-rowindex'), '1001')
      assert.equal(await page.locator('tr[data-index="999"]').evaluate(el => el.offsetHeight), 40)
      assert.ok(await page.locator('tbody tr[data-index]').count() <= 15)
      assert.equal(await page.locator('tr[data-index="999"] .jb-badge').textContent(), 'Pending')
      await checkBadge(page.locator('tr[data-index="999"] .jb-badge'))
      await button('rows').click()
      await page.getByText('Show more · 30 of 1000').click()
      await page.getByText('Show more · 60 of 1000').waitFor()
      const tools = page.getByRole('group', { name: 'JSON tools' })
      const find = tools.getByRole('searchbox', { name: 'Find keys or values' })
      const trigger = button('Find in JSON')
      assert.equal(await find.count(), 0)
      await trigger.hover()
      assert.equal(await find.count(), 0)
      await trigger.click()
      assert.ok(await find.evaluate(el => el === document.activeElement))
      await find.fill('no-such-key-xyz')
      await tools.getByText('No matches').waitFor()
      assert.ok(await button('Next match').isDisabled())
      await button('Close search').click()
      assert.ok(await trigger.evaluate(el => el === document.activeElement))
      await page.keyboard.press('Meta+f')
      assert.ok(await find.evaluate(el => el === document.activeElement))
      assert.equal(await find.inputValue(), '')
      const searchStyle = () => find.evaluate(input => [input, input.parentElement].map((el) => {
        const style = getComputedStyle(el)
        return [
          style.border,
          style.backgroundColor,
          style.outlineStyle,
          style.boxShadow,
        ]
      }))
      const focused = await searchStyle()
      await find.blur()
      await page.mouse.move(0, 0)
      assert.deepEqual(await searchStyle(), focused)
      await find.hover()
      assert.deepEqual(await searchStyle(), focused)
      await find.press('Escape')
      await find.waitFor({ state: 'hidden' })
      assert.ok(await trigger.evaluate(el => el === document.activeElement))
      await page.keyboard.press('Control+f')
      await find.fill('999')
      const match = viewer.locator('[data-match="true"]')
      await match.getByText('999', { exact: true }).waitFor()
      assert.ok(await viewer.locator('.jb-line').count() < 200)
      await match.getByRole('button', { name: 'Copy options for id' }).click()
      for (const [action, expected] of [
        ['path', '$.rows[999].id'],
        ['key', 'id'],
        ['value', '999'],
      ]) {
        const copyButton = match.getByRole('button', { name: `Copy ${action}`, exact: true })
        assert.equal(await copyButton.evaluate(el => getComputedStyle(el).fontSize), '11px')
        const width = await copyButton.evaluate(el => el.offsetWidth)
        await copyButton.click()
        await copyButton.locator('svg').waitFor()
        assert.equal(await copyButton.locator('span').isVisible(), false)
        assert.equal(await copyButton.evaluate(el => el.offsetWidth), width)
        assert.equal(await match.locator('.node-copy button svg').count(), 1)
        assert.equal(await match.getByRole('status').textContent(), '')
        assert.equal(await page.evaluate(() => window.lastCopy), expected)
      }
      await match.locator('.node-copy button svg').waitFor({ state: 'detached' })
      assert.equal(await match.locator('.node-copy button span:visible').count(), 3)
      assert.equal(await page.getByRole('dialog').count(), 0)
      await page.keyboard.press('Escape')
      await match.getByRole('group').waitFor({ state: 'hidden' })
      assert.ok(await match.locator('.jb-node-menu').evaluate(el => el === document.activeElement))
      await match.locator('.jb-node-menu').click()
      await match.getByRole('group').waitFor()
      await match.getByText('999', { exact: true }).click()
      await match.getByRole('group').waitFor({ state: 'hidden' })
      assert.equal(await find.inputValue(), '999')
      await page.keyboard.press('Meta+f')
      assert.deepEqual(await find.evaluate(el => [el.selectionStart, el.selectionEnd]), [0, 3])
      await page.keyboard.type('Pending')
      await match.getByText('"Pending"', { exact: true }).waitFor()
      await tools.getByText('1/1000', { exact: true }).waitFor()
      await find.press('Shift+Enter')
      await tools.getByText('1000/1000', { exact: true }).waitFor()
      await find.press('Enter')
      await tools.getByText('1/1000', { exact: true }).waitFor()
      await button('Next match').click()
      await tools.getByText('2/1000', { exact: true }).waitFor()
      assert.ok(await find.evaluate(el => el === document.activeElement))
      await button('Previous match').click()
      await tools.getByText('1/1000', { exact: true }).waitFor()
      await button('Collapse all').click()
      await find.waitFor({ state: 'hidden' })
      await viewer.locator('.jb-fold[aria-expanded=false]').first().waitFor()
      assert.equal(await viewer.locator('.jb-line').count(), 1)
      await page.getByRole('switch', { name: 'Line numbers' }).click()
      assert.equal(await viewer.locator('.jb-line').count(), 1)
      const depth = page.getByRole('combobox', { name: 'Expand depth' })
      assert.equal(await depth.locator('option').count(), 9)
      await depth.selectOption({ label: 'Depth 0' })
      await viewer.locator('.jb-fold[aria-expanded=true]').first().waitFor()
      assert.equal(await viewer.locator('.jb-fold[aria-expanded=true]').count(), 1)
      await depth.selectOption({ label: 'Depth 1' })
      await viewer.locator('.jb-fold[aria-expanded=true]').nth(1).waitFor()
      assert.equal(await viewer.getByText('"Pending"', { exact: true }).count(), 0)
      await button('Expand all').click()
      await viewer.getByText('"Pending"', { exact: true }).first().waitFor()
      await button('Reset').click()
      process.stdout.write(`${framework} passed\n`)
    }
    await page.locator('main').evaluate((main) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File(['{"imported": 42}'], 'dropped.json'))
      main.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, bubbles: true }))
    })
    await page.getByText('dropped.json').waitFor()
    await page.getByText('42', { exact: true }).waitFor()
    await page.locator('input[type=file]').setInputFiles({
      name: 'large.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(Array.from({ length: 6000 }, (_, i) => i))),
    })
    await page.getByText('large.json').waitFor()
    await page.setViewportSize({ width: 375, height: 640 })
    await button('Find in JSON').click()
    await page.getByRole('searchbox').fill('5999')
    await page.locator('[data-match="true"]').getByText('5999', { exact: true }).waitFor()
    const tools = page.locator('.tools')
    assert.ok(await tools.evaluate(el => el.scrollWidth <= el.clientWidth))
    assert.ok(await tools.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      const match = document.querySelector('[data-match="true"]').getBoundingClientRect()
      return rect.top >= 0 && rect.bottom <= match.top && match.top < window.innerHeight
    }))
    await button('Raw').click()
    await page.getByRole('textbox').fill('{\n"x": }')
    await page.getByRole('alert').filter({ hasText: 'Line 2, column 6' }).waitFor()
    await button('Go to error').click()
    assert.equal(await page.getByRole('textbox').evaluate(el => el.selectionStart), 7)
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
