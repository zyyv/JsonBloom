import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { createInspector } from '@jsonbloom/core'
import { rowWindow, tableColumns, tablePlugin, tableRows } from '@jsonbloom/plugin-table'

const inspect = createInspector({
  plugins: [
    tablePlugin(),
  ],
})

it('recognizes related records only when registered', () => {
  const rows = [
    { a: 1 },
    { a: null },
  ]
  assert.equal(createInspector()(rows).kind, 'array')
  assert.equal(inspect(rows).kind, 'table')
  assert.equal(inspect([]).kind, 'array')
  assert.equal(inspect([
    { a: 1 },
    { b: 2 },
  ]).kind, 'array')
  assert.equal(inspect([
    { a: {} },
  ]).kind, 'array')
  assert.equal(createInspector({
    plugins: [
      tablePlugin({ disabled: true }),
    ],
  })(rows).kind, 'array')
})

it('aligns table cells by key even if insertion order changes', () => {
  const rows = tableRows(inspect([
    { a: 1, b: 2 },
    { b: 4, a: 3 },
  ]).children())
  assert.deepEqual(rows[1].map(cell => cell?.value), [3, 4])
})

it('unions optional columns in first-seen order and preserves mixed JSON types', () => {
  const data = [
    {},
    { id: 0, note: null },
    { active: false, note: '', id: 'B' },
    {
      active: true,
      extra: [1],
    },
    {
      extra: { ok: true },
    },
  ]
  const node = inspect(data)
  assert.equal(node.kind, 'table')
  const columns = tableColumns(data)
  assert.deepEqual(columns, [
    {
      key: 'id',
      types: ['number', 'string'],
      optional: true,
    },
    {
      key: 'note',
      types: ['null', 'string'],
      optional: true,
    },
    {
      key: 'active',
      types: ['boolean'],
      optional: true,
    },
    {
      key: 'extra',
      types: ['array', 'object'],
      optional: true,
    },
  ])
  const rows = tableRows(node.children())
  assert.deepEqual(rows[0], [
    undefined,
    undefined,
    undefined,
    undefined,
  ])
  assert.deepEqual(rows[1].map(cell => cell?.value), [0, null, undefined, undefined])
  assert.deepEqual(rows[2].map(cell => cell?.value), ['B', '', false, undefined])
  const [last] = tableRows(node.children(4, 1), columns.map(column => column.key))
  assert.deepEqual(last[3]?.path, [4, 'extra'])
})

it('keeps null distinct from absence and supports unusual keys', () => {
  const data = JSON.parse('[{"constructor":null},{"constructor":0,"__proto__":false}]')
  assert.deepEqual(tableColumns(data), [
    {
      key: 'constructor',
      types: ['null', 'number'],
      optional: false,
    },
    {
      key: '__proto__',
      types: ['boolean'],
      optional: true,
    },
  ])
  assert.equal(tableRows(inspect(data).children())[1][1]?.value, false)
})

it('accepts empty records alongside data and avoids unrelated or mixed arrays', () => {
  assert.equal(inspect([
    {},
    { id: 1 },
  ]).kind, 'table')
  assert.equal(inspect([
    { a: 1 },
    { b: 2 },
    { b: 3 },
  ]).kind, 'table')
  for (const data of [
    [{}, {}],
    [
      { id: 1 },
      null,
    ],
    [
      { id: 1 },
      [],
    ],
    [
      { id: 1 },
      3,
    ],
  ])
    assert.equal(inspect(data).kind, 'array')
  const forced = createInspector({
    plugins: [
      tablePlugin(),
    ],
    rules: { rows: 'table' },
  })
  assert.equal(forced({
    rows: [
      { a: 1 },
      { b: 2 },
    ],
  }).children()[0].kind, 'table')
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
