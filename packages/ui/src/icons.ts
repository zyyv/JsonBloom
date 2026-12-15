// SVG path data only. Both adapters draw these on a 24 × 24 canvas.
export const icons = {
  fold: 'M9 5l7 7-7 7',
  chart: 'M3 3v18h18M6 15l5-6 4 3 6-8',
  table: 'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM3 9h18M3 14h18M10 9v11',
  palette: 'M12 3a9 9 0 1 0 0 18c2 0 3-1.6 2-3.3-1-1.8 0-3.7 2-3.7h2c5 0 4-11-6-11ZM7 12h.5M9 8h.5M14 7h.5M17 10h.5',
  email: 'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 7l9 6 9-6',
  image: 'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM3 17l6-6 5 5 3-3 4 4M15 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
} as const

export type IconMap = Partial<Record<keyof typeof icons, string | false>>
export function resolveIcon(overrides: IconMap | undefined, name: keyof typeof icons) {
  return overrides?.[name] ?? icons[name]
}
