import type { Plugin } from './index.js'

const color = (v: unknown) => typeof v === 'string' && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(v)
const strings = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string')
export function isLink(v: unknown): v is string {
  if (typeof v !== 'string' || !/^https?:\/\//i.test(v))
    return false
  try {
    const url = new URL(v)
    return !url.username && !url.password
  }
  catch { return false }
}
function date(v: unknown) {
  if (typeof v === 'number' && /^\d{10}(?:\d{3})?$/.test(String(v))) {
    return new Date(v < 1e10
      ? v * 1000
      : v)
  }
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v)))
    return new Date(v)
}

function table(v: unknown) {
  if (!Array.isArray(v) || !v.length || !v[0] || typeof v[0] !== 'object')
    return false
  const keys = Object.keys(v[0])
  return keys.length > 0 && v.every(row => row && typeof row === 'object' && !Array.isArray(row)
    && Object.keys(row).length === keys.length && keys.every(k => Object.hasOwn(row, k) && (row[k] === null || typeof row[k] !== 'object')))
}
export const builtins: Plugin[] = [
  {
    name: 'color',
    accepts: color,
    detect: () => 100,
  },
  {
    name: 'image',
    accepts: isLink,
    detect: ({ key, value }) => /\.(?:avif|webp|gif|png|jpe?g|svg)$/i.test(new URL(String(value)).pathname)
      ? 95
      : /^(?:image|avatar|cover|thumbnail)$/i.test(String(key))
        ? 80
        : false,
  },
  {
    name: 'url',
    accepts: isLink,
    detect: () => 50,
  },
  {
    name: 'email',
    detect: ({ value }) => typeof value === 'string' && /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value),
  },
  {
    name: 'timestamp',
    accepts: v => !!date(v),
    detect: ({ key, value }) => typeof value === 'string' || /(?:time|date|At|_at|timestamp)$/i.test(String(key)),
    format: ({ value }) => date(value)!.toISOString().replace('T', ' ').replace(/\.000Z$/, ' UTC'),
  },
  {
    name: 'tags',
    accepts: strings,
    detect: ({ key }) => /^(?:tags|labels|keywords|roles)$/i.test(String(key))
      ? 85
      : false,
  },
  {
    name: 'palette',
    accepts: v => Array.isArray(v) && v.length > 0 && v.every(color),
    detect: () => 90,
  },
  {
    name: 'chart',
    accepts: v => Array.isArray(v) && v.length > 1 && v.every(Number.isFinite),
    detect: () => 70,
  },
  {
    name: 'table',
    accepts: table,
    detect: () => 80,
  },
]

export function chartPoints(values: number[]) {
  const min = values.reduce((a, b) => Math.min(a, b))
  const max = values.reduce((a, b) => Math.max(a, b))
  return values.map((value, i) => ({
    value,
    x: 100 * i / Math.max(1, values.length - 1),
    y: max === min
      ? 50
      : 94 - 88 * (value - min) / (max - min),
  }))
}
