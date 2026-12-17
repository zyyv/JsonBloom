import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

async function measure(n) {
  const values = Array.from({ length: n }, (_, i) => ({
    id: i,
    name: `Row ${i}`,
    score: i % 101,
    active: i % 2 === 0,
  }))
  const host = document.querySelector('main')
  const inspector = window.Bench.createInspector()
  const t = performance.now()
  const node = inspector(values)
  const inspect = performance.now() - t
  if (node.kind !== 'table')
    throw new Error('table not recognized')
  let maxRows = 0
  const getRows = () => [
    ...host.querySelectorAll('tbody tr[aria-rowindex],tbody tr[data-index]'),
  ]
  function verify(index) {
    const rows = getRows()
    const first = Math.max(0, Math.min(n - 9, index))
    const start = Math.max(0, first - 3)
    const end = Math.min(n, first + 12)
    if (rows.length !== end - start || rows.length > 15)
      throw new Error(`bad range ${index}:${rows.length}`)
    maxRows = Math.max(rows.length, maxRows)
    rows.forEach((row, i) => {
      const expected = Object.values(values[start + i]).map(String)
      if (row.offsetHeight !== 40 || [...row.cells].map(c => c.textContent).join('|') !== expected.join('|'))
        throw new Error(`bad cell at ${start + i}`)
    })
  }
  function commit(expected, action) {
    return new Promise((resolve, reject) => {
      let start
      let observer
      const timer = setTimeout(() => {
        observer.disconnect()
        reject(new Error(`timeout ${expected} ${host.innerHTML.slice(0, 400)}`))
      }, 2000)
      observer = new MutationObserver(() => {
        if (host.querySelector('tbody tr[aria-rowindex] td,tbody tr[data-index] td')?.textContent !== String(expected))
          return
        observer.disconnect()
        clearTimeout(timer)
        // Force layout before recording the commit time.
        void host.offsetHeight
        resolve(performance.now() - start)
      })
      observer.observe(host, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
      })
      start = performance.now()
      action()
    })
  }
  let dispose
  const mount = await commit(0, () => {
    dispose = window.Bench.mount(host, node, inspector)
  })
  verify(0)
  const el = host.firstElementChild
  if (el.scrollHeight !== 40 * (n + 1) || el.clientHeight !== 360)
    throw new Error(`geometry: ${el.scrollHeight} ${el.clientHeight}`)
  const scroll = []
  const update = []
  for (const i of [
    8,
    9,
    10,
    11,
    12,
    13,
    14,
    15,
    Math.floor(n / 2),
    n - 8,
    0,
  ]) {
    await new Promise(resolve => requestAnimationFrame(resolve))
    const expected = Math.max(0, Math.min(n - 9, i) - 3)
    let dispatched
    el.addEventListener('scroll', () => {
      dispatched = performance.now()
    }, { capture: true, once: true })
    scroll.push(await commit(expected, () => {
      el.scrollTop = i * 40
    }))
    if (dispatched === undefined)
      throw new Error('missing scroll event')
    update.push(performance.now() - dispatched)
    verify(i)
    const visible = getRows().find(r => r.cells[0].textContent === String(i))
    if (Math.abs(visible.getBoundingClientRect().top - el.getBoundingClientRect().top - 40) > 1)
      throw new Error(`misaligned row ${i}`)
  }
  dispose()
  return {
    inspect,
    mount,
    scroll,
    update,
    maxRows,
  }
}

async function main() {
  const { chromium } = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core')
  const path = name => fileURLToPath(new URL(name, import.meta.url))
  const names = ['native', 'vue', 'react']
  const bundles = {}
  const sizes = {}
  for (const name of names) {
    sizes[name] = {}
    for (const external of [false, true]) {
      const { output } = await build({
        configFile: false,
        root: path('../'),
        logLevel: 'error',
        plugins: [
          vue(),
        ],
        define: { 'process.env.NODE_ENV': '"production"' },
        resolve: {
          dedupe: [
            'vue',
            '@sekiso/vue',
            '@sekiso/core',
            '@ui-sdk/core',
          ],
          alias: {
            '@jsonbloom/ui': path('../../../packages/ui/src/index.ts'),
            '@jsonbloom/core': path('../../../packages/core/src/index.ts'),
          },
        },
        build: {
          write: false,
          minify: 'esbuild',
          cssCodeSplit: false,
          rollupOptions: {
            preserveEntrySignatures: 'strict',
            input: path(`${name}.js`),
            external: external ? /^(vue|react|react-dom)(\/|$)/ : undefined,
            output: external
              ? { format: 'es' }
              : { format: 'iife', name: 'Bench', exports: 'named' },
          },
        },
      })
      const js = output.find(x => x.type === 'chunk').code
      const css = output.find(x => x.fileName.endsWith('.css')).source
      if (!external)
        bundles[name] = { js, css }
      sizes[name][external ? 'external' : 'full'] = {
        js: Buffer.byteLength(js),
        jsGzip: gzipSync(js).length,
        cssGzip: gzipSync(css).length,
      }
    }
  }
  log(sizes)
  const browser = await chromium.launch({ executablePath: process.env.CHROME })
  const results = []
  const quantile = (a, q = 0.5) => +a.sort((a, b) => a - b)[Math.ceil(a.length * q) - 1].toFixed(2)
  try {
    const page = await browser.newPage({
      viewport: { width: 1100, height: 700 },
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    for (const name of names) {
      await page.goto('about:blank')
      await page.setContent('<!doctype html><main></main>')
      await page.addStyleTag({ content: bundles[name].css })
      await page.addScriptTag({ content: bundles[name].js })
      if (errors.length)
        throw new Error(errors.join('\n'))
      await page.evaluate(measure, 1000)
      for (const n of [1000, 10000, 100000]) {
        const runs = []
        for (let r = 0; r < 5; r++) runs.push(await page.evaluate(measure, n))
        const scroll = runs.flatMap(x => x.scroll)
        const summary = {
          name,
          n,
          inspect: quantile(runs.map(x => x.inspect)),
          mount: quantile(runs.map(x => x.mount)),
          update: quantile(runs.flatMap(x => x.update)),
          updateP95: quantile(runs.flatMap(x => x.update), 0.95),
          scroll: quantile(scroll),
          p95: quantile(scroll, 0.95),
          maxRows: Math.max(...runs.map(x => x.maxRows)),
        }
        log(summary)
        results.push({ ...summary, runs })
      }
      if (errors.length)
        throw new Error(errors.join('\n'))
    }
    writeFileSync(process.argv[2] || 'benchmark.json', JSON.stringify({
      browser: browser.version(),
      cpu: cpus()[0].model,
      sizes,
      results,
    }, null, 2))
  }
  finally {
    await browser.close()
  }
}

main()
