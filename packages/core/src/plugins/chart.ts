import type { Plugin } from '../registry.js'

export const chart = {
  id: 'chart',
  types: ['array'],
  name: 'chart',
  accepts: v => Array.isArray(v) && v.length > 1 && v.every(Number.isFinite),
  detect: () => 70,
} as const satisfies Plugin

export function chartPoints(values: number[]) {
  if (!values.length)
    return []
  const min = values.reduce((a, b) => Math.min(a, b))
  const max = values.reduce((a, b) => Math.max(a, b))
  // Scale before subtracting opposite extremes that overflow a double.
  const scale = Number.isFinite(max - min)
    ? 1
    : 2
  const low = min / scale
  const span = max / scale - low
  return values.map((value, i) => ({
    value,
    x: 100 * i / Math.max(1, values.length - 1),
    y: max === min
      ? 50
      : 94 - 88 * ((value / scale - low) / span),
  }))
}
