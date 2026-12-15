import type { Plugin } from '../registry.js'

export const email = {
  name: 'email',
  detect: ({ value }) => typeof value === 'string' && /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/.test(value),
} as const satisfies Plugin
