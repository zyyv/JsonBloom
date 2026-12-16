import type { Plugin } from '../registry.js'

const strings = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string')

export const tags = {
  id: 'tags',
  types: ['array'],
  name: 'tags',
  accepts: strings,
  detect: ({ key }) => /^(?:tags|labels|keywords|roles)$/i.test(String(key))
    ? 85
    : false,
} as const satisfies Plugin
