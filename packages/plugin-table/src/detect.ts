import type { Plugin } from '@jsonbloom/core'

type Row = Record<string, unknown>

function isRecordArray(value: unknown): value is Row[] {
  return Array.isArray(value) && value.length > 0
    && value.every(row => row !== null && typeof row === 'object' && !Array.isArray(row))
    && value.some(row => Object.keys(row).length > 0)
}

// A shared field is enough evidence, even if it is absent from the first row.
function resemblesTable(rows: Row[]) {
  const keys = new Set<string>()
  let populated = 0
  let scalar = false
  for (const row of rows) {
    const fields = Object.keys(row)
    if (!fields.length)
      continue
    populated++
    for (const key of fields) {
      if (keys.has(key))
        return true
      keys.add(key)
      scalar ||= row[key] === null || typeof row[key] !== 'object'
    }
  }
  return populated === 1 && scalar
}

export const table = {
  id: 'table',
  types: ['array'],
  name: 'table',
  accepts: isRecordArray,
  detect: ({ value }) => resemblesTable(value as Row[])
    ? 80
    : false,
} as const satisfies Plugin
