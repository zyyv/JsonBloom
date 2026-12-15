import type { Plugin } from '../registry.js'

export const chart = {
  name: 'chart',
  accepts: v => Array.isArray(v) && v.length > 1 && v.every(Number.isFinite),
  detect: () => 70,
} as const satisfies Plugin

export function chartPoints(values: number[]) {
  const min = values.reduce((a, b) => Math.min(a, b))
  const max = values.reduce((a, b) => Math.max(a, b))
  return values.map((value, i) => ({
    value,
    x: 100 * i / Math.max(1, values.length - 1),
    y: max === min
      ? 50
      : 94 - 88 * (value - min) / (max - min),
  }))
}
