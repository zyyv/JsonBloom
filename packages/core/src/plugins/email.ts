import type { Plugin } from '../registry.js'

function isEmail(value: unknown) {
  return typeof value === 'string'
    && !/[\uD800-\uDFFF]/u.test(value)
    && /^[^\s@:/?#]+@[^\s.@:/?#]+(?:\.[^\s.@:/?#]+)+$/.test(value)
}

export const email = {
  id: 'email',
  types: ['string'],
  name: 'email',
  accepts: isEmail,
  detect: () => true,
} as const satisfies Plugin
