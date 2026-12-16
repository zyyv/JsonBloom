import { definePlugin } from '../define-plugin.js'
import { chart } from './chart.js'
import { code } from './code.js'
import { color } from './color.js'
import { email } from './email.js'
import { image } from './image.js'
import { palette } from './palette.js'
import { table } from './table.js'
import { tags } from './tags.js'
import { timestamp } from './timestamp.js'
import { url } from './url.js'

export { chartPoints } from './chart.js'
export { codeLanguage } from './code.js'
export { colorPaint, describeColor, isColor } from './color.js'
export { isLink } from './url.js'

// Declaration order breaks ties between built-in detectors.
export const plugins = {
  color: definePlugin(Object.freeze(color)),
  image: definePlugin(Object.freeze(image)),
  url: definePlugin(Object.freeze(url)),
  email: definePlugin(Object.freeze(email)),
  timestamp: definePlugin(Object.freeze(timestamp)),
  code: definePlugin(Object.freeze(code)),
  tags: definePlugin(Object.freeze(tags)),
  palette: definePlugin(Object.freeze(palette)),
  chart: definePlugin(Object.freeze(chart)),
  table: definePlugin(Object.freeze(table)),
} as const

export type BuiltinName = keyof typeof plugins
export const builtins: readonly ReturnType<(typeof plugins)[BuiltinName]>[] = Object.values(plugins).map(create => create())
