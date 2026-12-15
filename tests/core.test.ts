import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { chartPoints, createInspector, rowWindow, tableRows } from '@superjson/core'
import { SuperJson } from '@superjson/vue'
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
    render: () => h(SuperJson, { data: sample }),
  }))
  assert.match(html, /&quot;workspace&quot;/)
  assert.match(html, /&quot;Horizon Studio&quot;/)
  assert.match(html, /sj-swatch/)
  assert.match(html, /sj-tag/)
  assert.match(html, /250 items/)
  assert.match(html, /&lt;script&gt;/)
  assert.doesNotMatch(html, /<table|sj-chart|sj-panel/)
})
it('preserves escaped keys, commas, array indices and scalar types', async () => {
  const data = {
    'a"b': [1, '1', null, false, {}, []],
    'createdAt': 1735689600000,
  }
  const html = await renderToString(createSSRApp({
    render: () => h(SuperJson, { data, expandDepth: 3 }),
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
      render: () => h(SuperJson, {
        data: { a: 1 },
        showLineNumbers: enabled,
      }),
    }))
    assert.equal(html.includes('sj-numbered'), !!enabled)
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
