import type { PluginEntry } from '@superjson/core'
import type { ViewerOptions, ViewPlugin } from '@superjson/ui'
import { plugins } from './plugins'

export const fonts = [
  { name: 'System Mono', family: 'ui-monospace, SFMono-Regular, Consolas, monospace' },
  { name: 'Courier New', family: '"Courier New", Courier, monospace' },
  { name: 'System Sans', family: 'system-ui, sans-serif' },
  { name: 'Georgia', family: 'Georgia, serif' },
]

const viewerDefaults = {
  showLineNumbers: true,
  expandDepth: undefined as number | undefined,
  tableMaxHeight: 360,
  plugins: plugins as PluginEntry<ViewPlugin>[],
} satisfies Partial<ViewerOptions>

export type ViewerConfig = typeof viewerDefaults

export const defaults = {
  ...viewerDefaults,
  fontFamily: fonts[0].family,
  fontSize: matchMedia('(max-width: 600px)').matches
    ? 12
    : 14,
}

export type Config = typeof defaults
