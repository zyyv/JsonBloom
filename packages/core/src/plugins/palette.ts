import type { Plugin } from '../registry.js'
import { isColor } from './color.js'

export const palette = {
  name: 'palette',
  accepts: v => Array.isArray(v) && v.length > 0 && v.every(isColor),
  detect: () => 90,
} as const satisfies Plugin
