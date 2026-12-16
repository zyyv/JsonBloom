import type { Plugin } from '../registry.js'

export function isLink(v: unknown): v is string {
  if (typeof v !== 'string' || !/^https?:\/\//i.test(v))
    return false
  try {
    const url = new URL(v)
    return !url.username && !url.password
  }
  catch { return false }
}

export const url = {
  id: 'url',
  types: ['string'],
  name: 'url',
  accepts: isLink,
  detect: () => 50,
} as const satisfies Plugin
