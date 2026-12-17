import type { JsonNode } from '@jsonbloom/core'

// JSON object insertion order can differ between rows of the same table.
export function tableRows(records: JsonNode[], keys = Object.keys(records[0]?.value as object ?? {})) {
  return records.map((record) => {
    const cells = new Map(record.children().map(cell => [cell.key, cell]))
    return keys.map(key => cells.get(key)!)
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
