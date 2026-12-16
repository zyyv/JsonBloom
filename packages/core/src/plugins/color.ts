import type { Plugin } from '../registry.js'
import { mc } from 'magic-color'

export function isColor(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 128)
    return false
  const source = value.trim()
  // Bare hex would also match IDs, years and ordinary words such as "bad".
  if (source.startsWith('#'))
    return /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(source)
  if (!/^[a-z]+(?:\([\d.,%+\-\s/a-z]+\))?$/i.test(source))
    return false
  const type = mc.valid(source)
  return !!type && type !== 'hex'
}

export function colorPaint(source: string) {
  const value = source.trim()
  if (value.startsWith('#'))
    return value
  const c = mc(value)
  return c.css('hex', c.alpha < 1)
}

// Only run theme generation and color naming when an inspector opens.
export function describeColor(source: string) {
  const c = mc(source.trim())
  const hex = c.css('hex', c.alpha < 1).toUpperCase()
  const base = c.hex()
  const [h, s, l] = c.hsl(false).map(n => +n.toFixed(2))
  const alpha = c.alpha < 1
    ? ` / ${+(c.alpha * 100).toFixed(2)}%`
    : ''
  const formats = {
    HEX: hex,
    RGB: `rgb(${c.rgb().join(' ')}${alpha})`,
    HSL: `hsl(${h} ${s}% ${l}%${alpha})`,
    OKLCH: c.css('oklch', c.alpha < 1),
  }
  return {
    name: c.alpha === 0
      ? 'Transparent'
      : mc.nameOf(base),
    formats,
    opacity: +(c.alpha * 100).toFixed(2),
    black: mc.wcag('#000', hex),
    white: mc.wcag('#fff', hex),
    shades: Object.entries(mc.theme(base)).map(([step, paint]) => ({
      step,
      paint: String(paint).toUpperCase(),
    })),
  }
}

export const color = {
  id: 'color',
  types: ['string', 'array'],
  name: 'color',
  accepts: value => Array.isArray(value)
    ? value.length > 0 && value.every(isColor)
    : isColor(value),
  kind: ({ type }) => type === 'array'
    ? 'palette'
    : 'color',
  detect: ({ value }) => {
    if (!Array.isArray(value))
      return 100
    // Keep tag-like lists of names such as tags: ['red', 'blue'] as tags.
    return value.every(v => /^[a-z]+$/i.test(v.trim()))
      ? 80
      : 90
  },
} as const satisfies Plugin
