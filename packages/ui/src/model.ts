import type { JsonNode, Options, Plugin, PluginEntry } from '@jsonbloom/core'
import type { KNode } from '@sekiso/core/view'
import type { PanelContent } from './content'
import type { IconMap } from './icons'
import type { Parts } from './view'
import { builtins, createInspector, definePlugin } from '@jsonbloom/core'

const builtinPlugins = new Set<Plugin>(builtins)

export interface Annotation {
  image?: string
  icon?: string
  text: string
  tone?: 'neutral' | 'success' | 'warning' | 'danger'
}
export interface Viewport {
  node: JsonNode
  top: number
  height: number
}
export interface ScrollPanel {
  height: (props: ViewerOptions) => number
  offset: (top: number) => number
  render: (model: Model, viewport: Viewport, parts: Parts) => KNode
}
export type ViewPlugin<I = string> = Plugin & {
  scrollPanel?: ScrollPanel
  iconKey?: keyof IconMap
  icon?: I
  preview?: (node: JsonNode) => PanelContent
  annotate?: (node: JsonNode) => Annotation | undefined
  inline?: (node: JsonNode) => boolean
}
export function defineViewPlugin<const T extends ViewPlugin>(plugin: T) {
  return definePlugin(plugin)
}
export interface BooleanChange {
  path: JsonNode['path']
  previousValue: boolean
  value: boolean
  data: unknown
}
export interface ViewerOptions extends Options {
  scrollPanel?: ScrollPanel
  iconKey?: keyof IconMap
  icon?: IconMap
  data: unknown
  iframeOrigins?: string[]
  defaultPreview?: boolean
  expandDepth?: number
  showLineNumbers?: boolean
  focusPath?: readonly number[]
  onChange?: (change: BooleanChange) => void
  onSelectNode?: (node: JsonNode, trigger: HTMLButtonElement) => void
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
  copyStatus?: string
  limit?: number
}

export function createModel(props: ViewerOptions & { renderers?: Record<string, unknown>, readOnly?: boolean }) {
  const inspect = createInspector(props)
  const root = inspect(props.data)
  const previews = new WeakMap<JsonNode, PanelContent>()
  function panelContent(node: JsonNode) {
    const cached = previews.get(node)
    if (cached)
      return cached
    const content = plugin(node)?.preview?.(node)
    if (content)
      previews.set(node, content)
    return content
  }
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
  const model = {
    root,
    panelContent,
    toggleBoolean,
    states,
    plugin,
    renderer,
    builtin,
    props,
  }
  function toggleBoolean(node: JsonNode): BooleanChange | undefined {
    const { parent, key, path, value: previousValue } = node
    if (props.readOnly || typeof previousValue !== 'boolean')
      return
    const value = !previousValue
    if (parent && key !== null) {
      const target = parent.value as object
      if (!Object.hasOwn(target, key) || Reflect.get(target, key) !== previousValue || !Reflect.set(target, key, value))
        return
    }
    const data = parent ? props.data : value
    // Reinspect cached values and plugin matches while retaining branch state.
    model.root = inspect(data)
    return {
      path: [...path],
      previousValue,
      value,
      data,
    }
  }
  return model
}
export type Model = ReturnType<typeof createModel>
export interface ViewInput {
  model: Model
  refresh: () => void
  viewport?: Viewport & { panel: ScrollPanel }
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
