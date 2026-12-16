import assert from 'node:assert/strict'
import { log } from 'node:console'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'

const html = readFileSync('dist/index.html', 'utf8')
const dom = new JSDOM(html, { pretendToBeVisual: true, url: 'http://localhost/' })
const { window } = dom
const { document } = window
for (const key of [
  'window',
  'document',
  'HTMLElement',
  'Element',
  'SVGElement',
  'Node',
  'MutationObserver',
])
  globalThis[key] = window[key]

async function main() {
  await import(`./dist${document.querySelector('script').getAttribute('src')}`)
  const wait = () => new Promise(resolve => setTimeout(resolve, 50))
  await wait()
  const views = ['vue', 'react'].map(id => document.getElementById(id))
  const editor = document.querySelector('textarea')
  async function edit(text) {
    editor.value = text
    editor.dispatchEvent(new window.Event('input'))
    await wait()
  }
  for (const view of views) {
    assert.equal(view.querySelectorAll('[data-slot=tree-chip]').length, 3)
    assert.equal(view.querySelector('[data-slot=tree-swatch]').style.getPropertyValue('--color'), '#6554D9')
    assert.equal(view.querySelectorAll('summary [data-slot=tree-swatch]').length, 5)
    view.querySelector('summary').click()
    assert.ok(view.querySelector('details').open)
  }
  assert.equal(views[0].textContent, views[1].textContent)
  await edit('{"tags":["test"],"accent":"#abc"}')
  for (const view of views) {
    assert.equal(view.querySelector('[data-slot=tree-chip]').textContent, '"test"')
    assert.equal(view.querySelector('[data-slot=tree-swatch]').style.getPropertyValue('--color'), '#abc')
    assert.equal(view.querySelector('details'), null)
  }
  await edit('{')
  assert.match(document.querySelector('output').textContent, /格式有误/)
  for (const view of views) assert.match(view.textContent, /test/)
  document.querySelector('button').click()
  await wait()
  for (const view of views) assert.equal(view.querySelectorAll('summary').length, 2)
  log('Vue and React passed')
  window.close()
}

main()
