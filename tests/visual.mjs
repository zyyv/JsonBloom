import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import pixelmatch from 'pixelmatch'
import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { preview } from 'vite'

const font = readFileSync('node_modules/@fontsource/roboto-mono/files/roboto-mono-latin-400-normal.woff2', 'base64')
async function test() {
  const server = await preview({
    preview: { host: '127.0.0.1', port: 0 },
  })
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  const failures = []
  try {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        colorScheme,
        reducedMotion: 'reduce',
        viewport: { width: 1280, height: 900 },
      })
      await page.route('https://api.iconify.design/**', route => route.abort())
      for (const [path, selector, name] of [
        ['', '.hero .window', 'hero'],
        ['play?example=api', '.workspace', 'editor'],
      ]) {
        await page.goto(server.resolvedUrls.local[0] + path)
        await page.locator(`${selector} .jb`).waitFor()
        await page.addStyleTag({ content: `@font-face{font-family:Fixture;src:url(data:font/woff2;base64,${font})} * {font-family:Fixture!important;}` })
        await page.evaluate(() => document.fonts.ready)
        const buffer = await page.locator(selector).screenshot({ animations: 'disabled' })
        const file = `${name}-${colorScheme}.png`
        const reference = `tests/screenshots/${file}`
        if (process.argv.includes('--update')) {
          mkdirSync('tests/screenshots', { recursive: true })
          writeFileSync(reference, buffer)
          continue
        }
        const actual = PNG.sync.read(buffer)
        const expected = PNG.sync.read(readFileSync(reference))
        const { width, height } = expected
        const diff = new PNG({ width, height })
        const ratio = actual.width === width && actual.height === height
          ? pixelmatch(expected.data, actual.data, diff.data, width, height, { threshold: 0.12 }) / (width * height)
          : 1
        process.stdout.write(`${file}: ${ratio}\n`)
        if (ratio > 0.012) {
          failures.push(file)
          mkdirSync('visual-diffs', { recursive: true })
          writeFileSync(`visual-diffs/${file}`, buffer)
          writeFileSync(`visual-diffs/diff-${file}`, PNG.sync.write(diff))
        }
      }
      await page.close()
    }
    assert.deepEqual(failures, [])
  }
  finally {
    await browser.close()
    await server.close()
  }
}
test().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
