import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { createInspector } from '@jsonbloom/core'
import { rowWindow, tablePlugin, tableRows } from '@jsonbloom/plugin-table'

const inspect = createInspector({
  plugins: [
    tablePlugin(),
  ],
})

it('only recognizes matching flat records when registered', () => {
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
  assert.deepEqual(rows[1].map(cell => cell.value), [3, 4])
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
