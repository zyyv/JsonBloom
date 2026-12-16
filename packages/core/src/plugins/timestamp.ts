import type { Plugin } from '../registry.js'

function date(v: unknown) {
  if (typeof v === 'number' && /^\d{10}(?:\d{3})?$/.test(String(v))) {
    return new Date(v < 1e10
      ? v * 1000
      : v)
  }
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v)))
    return new Date(v)
}

export const timestamp = {
  id: 'timestamp',
  types: ['string', 'number'],
  name: 'timestamp',
  accepts: v => !!date(v),
  detect: ({ key, value }) => typeof value === 'string' || /(?:time|date|At|_at|timestamp)$/i.test(String(key)),
  format: ({ value }) => date(value)!.toISOString().replace('T', ' ').replace(/\.000Z$/, ' UTC'),
} as const satisfies Plugin
