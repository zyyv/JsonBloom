import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { chartPoints, createInspector, rowWindow, tableRows } from '@jsonbloom/core'
import { JsonBloom } from '@jsonbloom/vue'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import sample from '../playground/src/sample.json'

const inspect = createInspector()
it('detects local values without fetching links', () => {
  const values = inspect({
    a: '#ef1',
    b: 'https://test.dev/c.JPG?t=1',
    c: 'https://test.dev/',
    d: 'javascript:alert(1)',
    tags: ['Vue'],
    id: 1735689600000,
    createdAt: 1735689600000,
  })
  assert.deepEqual(values.children().map(n => n.kind), [
    'color',
    'image',
    'url',
    'string',
    'tags',
    'number',
    'timestamp',
  ])
})
it('nested paths override wildcard rules and preserve original data', () => {
  const data = {
    users: [
      { id: 1 },
      { id: 2 },
    ],
  }
  const tree = createInspector({
    rules: { 'users.*.id': 'custom', 'users.0.id': false },
    plugins: [
      {
        name: 'custom',
        detect: () => false,
        format: ctx => `id-${ctx.value}`,
      },
    ],
  })(data)
  const rows = tree.children()[0].children()
  assert.equal(rows[0].children()[0].kind, 'number')
  assert.equal(rows[1].children()[0].text, 'id-2')
  assert.equal(data.users[1].id, 2)
})
it('avoids losing nested fields and handles flat series', () => {
  assert.equal(inspect([
    { a: 1 },
    { b: 2 },
  ]).kind, 'array')
  assert.equal(inspect([
    { a: {} },
  ]).kind, 'array')
  assert.equal(inspect([]).kind, 'array')
  assert.deepEqual(chartPoints([0, 0]).map(p => p.y), [50, 50])
  assert.equal(inspect(sample.members).children(240, 20).length, 10)
})
it('shows JSON with inline enhancements and optional array previews', async () => {
  const html = await renderToString(createSSRApp({
    render: () => h(JsonBloom, { data: sample }),
  }))
  assert.match(html, /&quot;workspace&quot;/)
  assert.match(html, /&quot;Horizon Studio&quot;/)
  assert.match(html, /jb-swatch/)
  assert.match(html, /jb-tag/)
  assert.match(html, /250 items/)
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(html, /<table|jb-chart|jb-panel/)
})
it('preserves escaped keys, commas, array indices and scalar types', async () => {
  const data = {
    'a"b': [1, '1', null, false, {}, []],
    'createdAt': 1735689600000,
  }
  const html = await renderToString(createSSRApp({
    render: () => h(JsonBloom, { data, expandDepth: 3 }),
  }))
  const text = html.replace(/<[^>]*>/g, '').replaceAll('&quot;', '"')
  assert.equal(text.replace(/2025-01-01 00:00:00 UTC/, '').replaceAll(' ', ''), JSON.stringify(data))
})
it('aligns table cells by key even if insertion order changes', () => {
  const rows = tableRows(inspect([
    { a: 1, b: 2 },
    { b: 4, a: 3 },
  ]).children())
  assert.deepEqual(rows[1].map(cell => cell.value), [3, 4])
})
it('makes the number gutter opt-in', async () => {
  for (const enabled of [undefined, true]) {
    const html = await renderToString(createSSRApp({
      render: () => h(JsonBloom, {
        data: { a: 1 },
        showLineNumbers: enabled,
      }),
    }))
    assert.equal(html.includes('jb-numbered'), !!enabled)
  }
})
it('keeps table windows bounded with a constant scroll height', () => {
  for (const offset of [0, 1234, 9680]) {
    const { start, end, before, after } = rowWindow(250, offset, 320, 40)
    assert.ok(end - start <= 15)
    assert.ok(before <= offset && end * 40 >= offset + 320)
    assert.equal(before + (end - start) * 40 + after, 10000)
  }
  assert.deepEqual(rowWindow(2, 0, 320, 40), {
    start: 0,
    end: 2,
    before: 0,
    after: 0,
  })
})

it('recognizes phone links without turning arbitrary IDs into dial links', () => {
  const values = inspect({
    phone: '010-12345678',
    mobileNumber: 13800138000,
    contact: 'tel:+1-202-555-0142',
    international: '+1 (202) 555-0142',
    id: '13800138000',
    order: 13800138000,
    tel: 'tel:1234567?foo',
    telephone: '123',
    mobile: 1234567.8,
  }).children()
  assert.deepEqual(values.map(n => n.kind), [
    'phone',
    'phone',
    'phone',
    'phone',
    'string',
    'number',
    'string',
    'string',
    'number',
  ])
  assert.equal(values[0].pluginId, 'url')
  assert.equal(createInspector({
    rules: { phone: 'url' },
  })({ phone: 'tel:javascript:1234567' }).children()[0].kind, 'string')
})

it('distinguishes URLs from emails and rejects malformed Unicode even under rules', () => {
  assert.equal(inspect('https://example.com/@user/avatar.jpg').kind, 'image')
  assert.equal(inspect('https://example.com/?email=a@b.com').kind, 'url')
  assert.equal(inspect('first+last@a.b.org').kind, 'email')
  assert.equal(inspect('hello\uD800@example.org').kind, 'string')
  assert.equal(createInspector({
    rules: { email: 'url' },
  })({ email: 'x\uDC00@y.net' }).children()[0].kind, 'string')
})

it('keeps extreme coordinates finite and proportional', () => {
  assert.deepEqual(chartPoints([]), [])
  assert.deepEqual(chartPoints([-1e308, 0, 1e308]).map(p => p.y), [94, 50, 6])
  assert.deepEqual(chartPoints([0, 1e307]).map(p => p.y), [94, 6])
})

it('reuses overlapping ranges, limits cached nodes and isolates inspections', () => {
  let calls = 0
  const inspect = createInspector({
    plugins: [
      {
        id: 'rank',
        types: ['number'],
        detect: ({ key }) => {
          calls++
          return {
            score: 1,
            meta: { key },
          }
        },
      },
    ],
  })
  const values = Array.from({ length: 4200 }, (_, i) => i)
  const root = inspect(values)
  const first = root.children(0, 10)
  assert.equal(root.children(5, 10)[0], first[5])
  assert.equal(calls, 15)
  assert.equal(first[5].meta?.key, 5)
  assert.notEqual(inspect(values).children(0, 1)[0], first[0])
  root.children(15)
  assert.notEqual(root.children(0, 1)[0], first[0])
})
