/** @jsxImportSource @sekiso/core */
import type { JsonNode } from '@jsonbloom/core'
import type { ScrollPanel } from '@jsonbloom/ui'
import { createScalar } from '@jsonbloom/ui'
import { rowWindow, tableColumns, tableRows } from './rows'

function layout(node: JsonNode) {
  const columns = tableColumns(node.value as Record<string, unknown>[])
  return {
    columns,
    keys: columns.map(column => column.key),
  }
}

const columnCache = new WeakMap<JsonNode, ReturnType<typeof layout>>()
const rowHeight = 40
export function tableOffset(top: number) {
  return Math.floor(top / rowHeight) * rowHeight
}

export const renderTable: ScrollPanel['render'] = (model, table, s) => {
  const { scalar } = createScalar(model, s)
  const { node, top, height } = table
  let schema = columnCache.get(node)
  if (!schema) {
    schema = layout(node)
    columnCache.set(node, schema)
  }
  const { columns, keys } = schema

  function renderCell(cell: JsonNode | undefined) {
    if (!cell)
      return <s.Text full="Missing field"><s.Hint>—</s.Hint></s.Text>
    if (cell.type === 'array' || cell.type === 'object') {
      const summary = cell.type === 'array'
        ? `Array(${cell.count})`
        : `Object(${cell.count})`
      return <s.Text full={summary}><s.Hint>{summary}</s.Hint></s.Text>
    }
    return <s.Text full={cell.text}>{scalar(cell, false)}</s.Text>
  }

  const { start, end, before, after } = rowWindow(node.count, top, height - rowHeight, rowHeight)
  const rows = tableRows(node.children(start, end - start), keys)
  const pad = (size: number, key: string) => size > 0 && <s.Row key={key} position={0}><s.Spacer vars={{ gap: `${size}px` }} /></s.Row>
  return (
    <s.Grid total={node.count} vars={{ width: `${columns.length * 164}px` }}>
      <s.Header>
        <s.Row position={1}>
          {columns.map(({ key, optional, types }) => (
            <s.Title key={key} column={`${key}${optional ? '?' : ''}: ${types.join(' | ')}`}>
              {key}
              {optional && <s.Hint>?</s.Hint>}
            </s.Title>
          ))}
        </s.Row>
      </s.Header>
      <s.Body>
        {pad(before, 'before')}
        {rows.map((row, i) => (
          <s.Row position={start + i + 2} key={start + i} data={{ index: start + i }}>
            {row.map((cell, index) => <s.Cell key={keys[index]}>{renderCell(cell)}</s.Cell>)}
          </s.Row>
        ))}
        {pad(after, 'after')}
      </s.Body>
    </s.Grid>
  )
}
