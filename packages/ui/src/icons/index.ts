import braces from './braces.svg?raw'
import chart from './chart.svg?raw'
import check from './check.svg?raw'
import copy from './copy.svg?raw'
import down from './down.svg?raw'
import email from './email.svg?raw'
import failed from './failed.svg?raw'
import file from './file.svg?raw'
import fold from './fold.svg?raw'
import format from './format.svg?raw'
import image from './image.svg?raw'
import link from './link.svg?raw'
import origin from './origin.svg?raw'
import palette from './palette.svg?raw'
import phone from './phone.svg?raw'
import settings from './settings.svg?raw'
import sparkle from './sparkle.svg?raw'
import status from './status.svg?raw'
import table from './table.svg?raw'
import up from './up.svg?raw'

// Keep the public path-data API for custom icons in both adapters.
function path(svg: string) {
  const data = svg.match(/<path d="([^"]+)"/)?.[1]
  if (!data)
    throw new Error('Expected an SVG with one path')
  return data
}

export const icons = {
  braces: path(braces),
  chart: path(chart),
  check: path(check),
  copy: path(copy),
  down: path(down),
  email: path(email),
  failed: path(failed),
  file: path(file),
  fold: path(fold),
  format: path(format),
  image: path(image),
  link: path(link),
  origin: path(origin),
  palette: path(palette),
  phone: path(phone),
  settings: path(settings),
  sparkle: path(sparkle),
  status: path(status),
  table: path(table),
  up: path(up),
} as const

export type IconMap = Partial<Record<keyof typeof icons, string | false>>
export function resolveIcon(overrides: IconMap | undefined, name: keyof typeof icons) {
  return overrides?.[name] ?? icons[name]
}
