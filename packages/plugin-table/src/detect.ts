import type { Plugin } from '@jsonbloom/core'

function isTable(v: unknown) {
  if (!Array.isArray(v) || !v.length || !v[0] || typeof v[0] !== 'object')
    return false
  const keys = Object.keys(v[0])
  return keys.length > 0 && v.every(row => row && typeof row === 'object' && !Array.isArray(row)
    && Object.keys(row).length === keys.length && keys.every(k => Object.hasOwn(row, k) && (row[k] === null || typeof row[k] !== 'object')))
}

export const table = {
  id: 'table',
  types: ['array'],
  name: 'table',
  accepts: isTable,
  detect: () => 80,
} as const satisfies Plugin
