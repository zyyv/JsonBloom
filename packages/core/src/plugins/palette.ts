import type { Plugin } from '../registry.js'
import { isColor } from './color.js'

export const palette = {
  id: 'palette',
  types: ['array'],
  name: 'palette',
  accepts: v => Array.isArray(v) && v.length > 0 && v.every(isColor),
  // A list of names such as tags: ['red', 'blue'] should keep its tag renderer.
  detect: ({ value }) => (value as string[]).every(v => /^[a-z]+$/i.test(v.trim()))
    ? 80
    : 90,
} as const satisfies Plugin
