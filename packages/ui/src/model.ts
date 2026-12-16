import type { JsonNode, Options, Plugin, PluginEntry } from '@superjson/core'
import type { IconMap } from './icons'
import { builtins, createInspector, definePlugin } from '@superjson/core'

const builtinPlugins = new Set<Plugin>(builtins)

export interface Annotation {
  icon?: string
  text: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}
export type ViewPlugin<I = string> = Plugin & {
  icon?: I
  annotate?: (node: JsonNode) => Annotation | undefined
  inline?: (node: JsonNode) => boolean
}
export function defineViewPlugin<const T extends ViewPlugin>(plugin: T) {
  return definePlugin(plugin)
}
export interface ViewerOptions extends Options {
  icon?: IconMap
  data: unknown
  iframeOrigins?: string[]
  expandDepth?: number
  showLineNumbers?: boolean
  focusPath?: readonly number[]
  onSelectNode?: (node: JsonNode) => void
  tableMaxHeight?: number
  plugins?: readonly PluginEntry<ViewPlugin<unknown>>[]
  builtins?: readonly ViewPlugin<unknown>[]
}
export type NativePlugin = ViewPlugin<unknown> & {
  renderer?: unknown
  valueView?: unknown
  panel?: unknown
  itemView?: unknown
}
export interface BranchState {
  expanded?: boolean
  preview?: boolean
  limit?: number
}

export function createModel(props: ViewerOptions & { renderers?: Record<string, unknown> }) {
  const inspect = createInspector(props)
  const root = inspect(props.data)
  const states = new Map<string, BranchState>()
  function plugin(node: JsonNode): NativePlugin | undefined {
    return node.pluginId === undefined
      ? undefined
      : inspect.getPlugin(node.pluginId)
  }
  function renderer(node: JsonNode) {
    return props.renderers && Object.hasOwn(props.renderers, node.kind)
      ? props.renderers[node.kind]
      : plugin(node)?.renderer
  }
  // Identity matters: a same-ID user replacement must never inherit trusted link behavior.
  function builtin(node: JsonNode) {
    const current = plugin(node)
    return current && builtinPlugins.has(current)
      ? node.kind
      : undefined
  }
  return {
    root,
    states,
    plugin,
    renderer,
    builtin,
    props,
  }
}
export type Model = ReturnType<typeof createModel>
export interface ViewInput {
  model: Model
  refresh: () => void
  table?: { node: JsonNode, top: number, height: number }
}
export function contactHref(kind: 'email' | 'phone', text: string) {
  return kind === 'phone'
    ? `tel:${text.replace(/[^+\d]/g, '')}`
    : `mailto:${encodeURIComponent(text)}`
}

export interface Preview {
  node: JsonNode
  image: boolean
  left: number
  top: number
}
export function createPreview(origins: () => string[] | undefined, set: (value?: Preview) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined
  function hide() {
    clearTimeout(timer)
    set()
  }
  function show(node: JsonNode, event: { currentTarget: EventTarget | null }, image: boolean) {
    hide()
    if (!image && !origins()?.includes(new URL(node.text).origin))
      return
    const target = event.currentTarget as HTMLElement
    timer = setTimeout(() => {
      if (!target.isConnected)
        return
      const rect = target.getBoundingClientRect()
      set({
        node,
        image,
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 336)),
        top: rect.bottom + 222 < window.innerHeight
          ? rect.bottom + 6
          : Math.max(8, rect.top - 218),
      })
    }, 220)
  }
  return { hide, show }
}
