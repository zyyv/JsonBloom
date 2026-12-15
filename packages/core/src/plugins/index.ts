import { chart } from './chart.js'
import { color } from './color.js'
import { email } from './email.js'
import { image } from './image.js'
import { palette } from './palette.js'
import { table } from './table.js'
import { tags } from './tags.js'
import { timestamp } from './timestamp.js'
import { url } from './url.js'

export { chartPoints } from './chart.js'
export { colorPaint, describeColor, isColor } from './color.js'
export { isLink } from './url.js'

// Declaration order breaks ties between built-in detectors.
export const plugins = {
  color,
  image,
  url,
  email,
  timestamp,
  tags,
  palette,
  chart,
  table,
} as const

export type BuiltinName = keyof typeof plugins
export const builtins: readonly (typeof plugins)[BuiltinName][] = Object.values(plugins)
