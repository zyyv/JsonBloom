import type { NodeProps } from '@jsonbloom/react'
import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { defineReactPlugin, JsonBloom as ReactJson } from '@jsonbloom/react'
import { createModel, defineViewPlugin } from '@jsonbloom/ui'
import { JsonBloom as VueJson } from '@jsonbloom/vue'
import { createElement } from 'react'
import { renderToString as reactHtml } from 'react-dom/server'
import { createSSRApp, h } from 'vue'
import { renderToString as vueHtml } from 'vue/server-renderer'

it('shares annotated values, escaped literals and rules across SSR adapters', async () => {
  const status = defineViewPlugin({
    name: 'status',
    detect: ({ key }) => key === 'state',
    annotate: node => ({ text: node.text, tone: 'success' }),
  })
  const props = {
    plugins: [
      status(),
    ],
    data: {
      state: '<script>',
      email: 'user@example.org',
      skip: '#abc',
      tags: ['red', 'blue'],
      colors: ['#000', '#fff'],
      link: 'https://example.org',
    },
    rules: { skip: false as const, email: false as const },
  }
  for (const html of [
    reactHtml(createElement(ReactJson, props)),
    await vueHtml(createSSRApp({
      render: () => h(VueJson, props),
    })),
  ]) {
    assert.match(html, /data-tone="success"/)
    assert.match(html, /&lt;script&gt;/)
    assert.doesNotMatch(html, /<script>|<iframe|<img|mailto:/)
    assert.equal(html.match(/class="jb-swatch"/g)?.length, 2)
    assert.equal(html.match(/class="jb-tag"/g)?.length, 2)
    assert.match(html, /href="https:\/\/example.org"/)
  }
})
it('uses React components for native hooks and explicit overrides', () => {
  const plugin = defineReactPlugin({
    name: 'url',
    detect: () => true,
    renderer: ({ node }: NodeProps) => createElement('b', null, node.text),
  })
  const props = {
    data: 'javascript:alert(1)',
    plugins: [
      plugin(),
    ],
  }
  const html = reactHtml(createElement(ReactJson, props))
  assert.doesNotMatch(html, /href=/)
  assert.match(html, /<b>javascript:alert\(1\)<\/b>/)
  const override = reactHtml(createElement(ReactJson, {
    ...props,
    renderers: {
      url: () => createElement('em', null, 'override'),
    },
  }))
  assert.match(override, /<em>override<\/em>/)
  assert.doesNotMatch(override, /<b>/)
})
it('keeps large branches lazy and instances independent', () => {
  let calls = 0
  const rows = Array.from({ length: 100000 }, (_, i) => ({ id: i }))
  const plugin = defineViewPlugin({
    name: 'observer',
    detect: ({ key }) => {
      if (typeof key === 'number')
        calls++
      return false
    },
  })
  const html = reactHtml(createElement(ReactJson, {
    data: rows,
    plugins: [
      plugin(),
    ],
  }))
  assert.match(html, /Show more · 30 of 100000/)
  assert.equal(calls, 30)
  const collapsed = reactHtml(createElement(ReactJson, {
    data: { rows },
    plugins: [
      plugin(),
    ],
  }))
  assert.match(collapsed, /100000 items/)
  assert.doesNotMatch(collapsed, /<table/)
  assert.equal(calls, 30)
})

it('renders local paths, instance overrides and plugin icons in both frameworks', async () => {
  const plugin = defineViewPlugin({
    name: 'state',
    detect: ({ key }) => key === 'state',
    icon: 'M1 2L3 4',
    annotate: node => ({ text: node.text }),
  })
  const props = {
    data: {
      state: 'ready',
      series: [1, 2],
      email: 'a@example.org',
      phone: '+1 (202) 555-0142',
      image: 'https://example.org/a.png',
      website: 'https://example.org/',
    },
    plugins: [
      plugin(),
    ],
    icon: {
      chart: 'M4 5L6 7',
      fold: false,
      email: false,
      image: 'M2 3L4 5',
      link: 'M3 4L5 6',
      phone: 'M4 5L6 8',
    } as const,
  }
  for (const html of [
    reactHtml(createElement(ReactJson, props)),
    await vueHtml(createSSRApp({
      render: () => h(VueJson, props),
    })),
  ]) {
    assert.equal(html.match(/<svg\b/g)?.length, 5)
    assert.match(html, /d="M1 2L3 4"/)
    assert.match(html, /d="M4 5L6 7"/)
    assert.match(html, /d="M2 3L4 5"/)
    assert.match(html, /d="M3 4L5 6"/)
    assert.match(html, /d="M4 5L6 8"/)
    assert.match(html, /href="tel:\+12025550142"/)
    assert.ok(html.includes('+1 (202) 555-0142'))
    assert.match(html, /href="mailto:a%40example.org"/)
  }
})

it('renders malformed email-like text safely in both adapters', async () => {
  const data = { email: 'x\uD800@example.org', image: 'https://example.com/@user/avatar.jpg' }
  for (const html of [
    reactHtml(createElement(ReactJson, { data })),
    await vueHtml(createSSRApp({
      render: () => h(VueJson, { data }),
    })),
  ]) {
    assert.doesNotMatch(html, /mailto:/)
    assert.ok(html.includes(data.image))
  }
})

it('preserves the client boundary on the built React entry', async () => {
  const { readFile } = await import('node:fs/promises')
  const entry = await readFile(new URL('../packages/react/dist/index.js', import.meta.url), 'utf8')
  assert.match(entry, /^["']use client["']/)
})

it('bounds automatic expansion for deeply nested data', () => {
  let data: unknown = 1
  for (let i = 0; i < 10000; i++)
    data = { nested: data }
  const html = reactHtml(createElement(ReactJson, {
    data,
    expandDepth: Infinity,
    focusPath: Array.from<number>({ length: 10000 }).fill(0),
  }))
  assert.match(html, /Match below automatic expansion limit/)
  assert.ok(html.length < 200000)
})

it('updates the original array and reports the previous boolean and typed path', () => {
  const data = {
    flags: [false, true],
  }
  const model = createModel({ data })
  const flag = () => model.root.children()[0].children()[1]
  const change = model.toggleBoolean(flag())
  assert.equal(change?.data, data)
  assert.deepEqual(change, {
    path: ['flags', 1],
    previousValue: true,
    value: false,
    data,
  })
  assert.equal(data.flags[1], false)
  assert.equal(flag().text, 'false')
  assert.equal(model.toggleBoolean(flag())?.value, true)
})

it('reports a replacement for a boolean root and skips frozen properties', () => {
  const model = createModel({ data: false })
  assert.deepEqual(model.toggleBoolean(model.root), {
    path: [],
    previousValue: false,
    value: true,
    data: true,
  })
  assert.equal(model.root.value, true)
  const frozen = createModel({
    data: Object.freeze({ enabled: true }),
  })
  assert.equal(frozen.toggleBoolean(frozen.root.children()[0]), undefined)
})
