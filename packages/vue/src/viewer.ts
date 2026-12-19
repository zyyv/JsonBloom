import type { JsonNode, Options, PluginEntry } from '@jsonbloom/core'
import type { IconMap } from '@jsonbloom/ui'
import type { Component, InjectionKey } from 'vue'
import type { VuePlugin } from './plugins'
import { inject } from 'vue'

export interface ViewerProps extends Options {
  theme?: 'light' | 'dark'
  plugins?: readonly PluginEntry<VuePlugin>[]
  builtins?: readonly VuePlugin[]
  icon?: IconMap
  data: unknown
  renderers?: Record<string, Component>
  iframeOrigins?: string[]
  defaultPreview?: boolean
  expandDepth?: number
  showLineNumbers?: boolean
  focusPath?: readonly number[]
  onSelectNode?: (node: JsonNode, trigger: HTMLButtonElement) => void
  tableMaxHeight?: number
}
interface Viewer {
  props: ViewerProps
  show: (node: JsonNode, event: Event, image: boolean) => void
  hide: () => void
}
export const viewerKey: InjectionKey<Viewer> = Symbol('JsonBloom')
export const useViewer = () => inject(viewerKey)!
