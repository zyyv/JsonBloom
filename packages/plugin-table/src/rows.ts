import type { JsonNode } from '@jsonbloom/core'

export interface TableColumn {
  key: string
  types: JsonNode['type'][]
  optional: boolean
}

function valueType(value: unknown): JsonNode['type'] {
  if (value === null)
    return 'null'
  return Array.isArray(value)
    ? 'array'
    : typeof value as JsonNode['type']
}

// Inspect raw records once, without materializing off-screen nodes or running their plugins.
export function tableColumns(records: readonly Record<string, unknown>[]): TableColumn[] {
  const fields = new Map<string, { types: Set<JsonNode['type']>, count: number }>()
  for (const row of records) {
    for (const key of Object.keys(row)) {
      let field = fields.get(key)
      if (!field) {
        field = {
          types: new Set(),
          count: 0,
        }
        fields.set(key, field)
      }
      field.types.add(valueType(row[key]))
      field.count++
    }
  }
  return Array.from(fields, ([key, field]) => ({
    key,
    types: [...field.types],
    optional: field.count < records.length,
  }))
}

export function tableRows(records: JsonNode[], keys?: readonly string[]) {
  const columns = keys ?? tableColumns(records.map(record => record.value as Record<string, unknown>)).map(column => column.key)
  return records.map((record) => {
    const cells = new Map(record.children().map(cell => [cell.key, cell]))
    return columns.map(key => cells.get(key))
  })
}

// Keep three extra rows mounted on either side while the viewport moves.
export function rowWindow(count: number, scrollTop: number, height: number, rowHeight: number) {
  const size = Math.ceil(height / rowHeight) + 1
  const first = Math.max(0, Math.min(Math.floor(scrollTop / rowHeight), count - size))
  const start = Math.max(0, first - 3)
  const end = Math.min(count, first + size + 3)
  return {
    start,
    end,
    before: start * rowHeight,
    after: (count - end) * rowHeight,
  }
}
