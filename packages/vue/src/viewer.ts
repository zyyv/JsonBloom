import type { JsonNode, Options } from '@superjson/core'
import type { IconMap } from '@superjson/ui'
import type { Component, InjectionKey } from 'vue'
import type { VuePlugin } from './plugins'
import { inject } from 'vue'

export interface ViewerProps extends Options {
  plugins?: readonly VuePlugin[]
  builtins?: readonly VuePlugin[]
  icon?: IconMap
  data: unknown
  renderers?: Record<string, Component>
  iframeOrigins?: string[]
  expandDepth?: number
  showLineNumbers?: boolean
  tableMaxHeight?: number
}
interface Viewer {
  props: ViewerProps
  plugin: (node: JsonNode) => VuePlugin | undefined
  renderer: (node: JsonNode) => Component | undefined
  show: (node: JsonNode, event: Event, image: boolean) => void
  hide: () => void
}
export const viewerKey: InjectionKey<Viewer> = Symbol('SuperJson')
export const useViewer = () => inject(viewerKey)!
