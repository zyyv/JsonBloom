import { definePlugin } from '../define-plugin.js'
import { chart } from './chart.js'
import { color } from './color.js'
import { table } from './table.js'
import { tags } from './tags.js'
import { timestamp } from './timestamp.js'
import { url } from './url.js'

export { chartPoints } from './chart.js'
export { colorPaint, describeColor, isColor } from './color.js'
export { isLink } from './url.js'

// Declaration order breaks ties between built-in detectors.
export const plugins = {
  color: definePlugin(Object.freeze(color)),
  url: definePlugin(Object.freeze(url)),
  timestamp: definePlugin(Object.freeze(timestamp)),
  tags: definePlugin(Object.freeze(tags)),
  chart: definePlugin(Object.freeze(chart)),
  table: definePlugin(Object.freeze(table)),
} as const

export type BuiltinName = keyof typeof plugins
export const builtins: readonly ReturnType<(typeof plugins)[BuiltinName]>[] = Object.values(plugins).map(create => create())
