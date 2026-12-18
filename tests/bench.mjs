import { strict as assert } from 'node:assert'
import { performance } from 'node:perf_hooks'
import process from 'node:process'
import { createInspector } from '@jsonbloom/core'
import { tableColumns, tablePlugin, tableRows } from '@jsonbloom/plugin-table'

function benchmark(size) {
  const rows = Array.from({ length: size }, (_, id) => ({ id, name: 'test', age: 42 }))
  const root = createInspector({
    plugins: [
      tablePlugin(),
    ],
  })({ rows })
  const start = performance.now()
  const [table] = root.children()
  const cold = performance.now() - start
  assert.equal(table.kind, 'table')
  const warm = []
  for (let i = 0; i < 25; i++) {
    const start = performance.now()
    const [cached] = root.children()
    warm.push(performance.now() - start)
    assert.equal(cached, table)
  }
  const schemaStart = performance.now()
  const keys = tableColumns(rows).map(column => column.key)
  const schemaMs = performance.now() - schemaStart
  const scroll = performance.now()
  for (let i = 0; i < 100; i++) {
    const cells = tableRows(table.children(i, 15), keys)
    assert.equal(cells[0][0].value, i)
  }
  return {
    rows: size,
    coldMs: cold.toFixed(2),
    schemaMs: schemaMs.toFixed(2),
    medianWarmMs: warm.sort((a, b) => a - b)[12].toFixed(4),
    windows100Ms: (performance.now() - scroll).toFixed(2),
  }
}

process.stdout.write(`${JSON.stringify([10000, 100000, 1000000].map(benchmark), null, 2)}\n`)
