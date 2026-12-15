import type { JsonNode, Options } from '@superjson/core'
import type { Component, InjectionKey } from 'vue'
import { inject } from 'vue'

export interface ViewerProps extends Options {
  data: unknown
  renderers?: Record<string, Component>
  iframeOrigins?: string[]
  expandDepth?: number
  showLineNumbers?: boolean
  tableMaxHeight?: number
}
interface Viewer {
  props: ViewerProps
  show: (node: JsonNode, event: Event) => void
  hide: () => void
}
export const viewerKey: InjectionKey<Viewer> = Symbol('SuperJson')
export const useViewer = () => inject(viewerKey)!
