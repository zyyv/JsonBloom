/** @jsxImportSource @sekiso/core */
import type { ViewInput } from './model'
import type { Parts } from './view'
import { rowWindow, tableRows } from '@superjson/core'
import { createScalar } from './scalar'

const columnCache = new WeakMap<object, string[]>()
const rowHeight = 40
export function tableOffset(top: number) {
  return Math.floor(top / rowHeight) * rowHeight
}

export function renderTable(model: ViewInput['model'], table: NonNullable<ViewInput['table']>, s: Parts) {
  const { scalar } = createScalar(model, s)
  const { node, top, height } = table
  let columns = columnCache.get(node)
  if (!columns) {
    columns = Object.keys((node.value as object[])[0])
    columnCache.set(node, columns)
  }
  const { start, end, before, after } = rowWindow(node.count, top, height - rowHeight, rowHeight)
  const rows = tableRows(node.children(start, end - start), columns)
  const pad = (size: number, key: string) => size > 0 && <s.Row key={key} position={0}><s.Spacer vars={{ gap: `${size}px` }} /></s.Row>
  return (
    <s.Grid total={node.count} vars={{ width: `${columns.length * 164}px` }}>
      <s.Header><s.Row position={1}>{columns.map(k => <s.Title key={k} column={k}>{k}</s.Title>)}</s.Row></s.Header>
      <s.Body>
        {pad(before, 'before')}
        {rows.map((row, i) => (
          <s.Row position={start + i + 2} key={start + i} data={{ index: start + i }}>
            {row.map(cell => <s.Cell key={String(cell.key)}><s.Text full={cell.text}>{scalar(cell, false)}</s.Text></s.Cell>)}
          </s.Row>
        ))}
        {pad(after, 'after')}
      </s.Body>
    </s.Grid>
  )
}
