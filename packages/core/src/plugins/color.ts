import type { Plugin } from '../registry.js'

export const isColor = (v: unknown) => typeof v === 'string' && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(v)

export const color = {
  name: 'color',
  accepts: isColor,
  detect: () => 100,
} as const satisfies Plugin
