import type { JsonNode } from '@superjson/core'
import type { Model, Preview, ViewerOptions, ViewInput, ViewPlugin } from '@superjson/ui'
import type { ComponentType, SyntheticEvent } from 'react'
import { Sekiso, View } from '@sekiso/react'
import { createModel, createPreview, createViewerApp, resolveIcon, viewer } from '@superjson/ui'
import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { createPortal } from 'react-dom'
import { Chart } from './chart'
import { ColorValue, PalettePanel } from './color'
import '@superjson/ui/style.css'

export { defineViewPlugin, type IconMap, icons, type ViewPlugin } from '@superjson/ui'
export interface NodeProps { node: JsonNode }
export interface ValueProps extends NodeProps { text: string }
export interface ReactPlugin extends ViewPlugin<string | ComponentType> {
  renderer?: ComponentType<NodeProps>
  panel?: ComponentType<NodeProps>
  itemView?: ComponentType<NodeProps>
  valueView?: ComponentType<ValueProps>
}
export function defineReactPlugin<const T extends ReactPlugin>(plugin: T): T {
  return plugin
}
export interface ViewerProps extends ViewerOptions {
  plugins?: readonly ReactPlugin[]
  builtins?: readonly ReactPlugin[]
  renderers?: Record<string, ComponentType<NodeProps>>
}
interface Context {
  model: Model
  refresh: () => void
  preview: ReturnType<typeof createPreview>
}
const Viewer = createContext<Context | null>(null)
function Table({ node }: NodeProps) {
  const { model, refresh } = useContext(Viewer)!
  const [top, setTop] = useState(0)
  const height = Math.max(80, model.props.tableMaxHeight ?? 360)
  return (
    <div className="sj-scroll" tabIndex={0} style={{ maxHeight: height }} onScroll={e => setTop(e.currentTarget.scrollTop)}>
      <View
        of={viewer}
        input={{
          model,
          refresh,
          table: { node, top, height },
        }}
      />
    </div>
  )
}
function Icon({ icon: Svg }: { icon: string | ComponentType }) {
  if (typeof Svg !== 'string')
    return <Svg />
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={Svg} /></svg>
}
function Link({ node, text, kind }: ValueProps & { kind: string }) {
  const { preview, model } = useContext(Viewer)!
  const path = kind === 'image' || kind === 'email'
    ? resolveIcon(model.props.icon, kind)
    : false
  const glyph = path && <Icon icon={path} />
  useEffect(() => preview.hide, [preview])
  if (kind === 'email') {
    return (
      <a href={`mailto:${encodeURIComponent(node.text)}`}>
        {glyph}
        {text}
      </a>
    )
  }
  const show = (event: SyntheticEvent) => preview.show(node, event, kind === 'image')
  return (
    <a href={node.text} target="_blank" rel="noopener noreferrer" onMouseEnter={show} onFocus={show} onMouseLeave={preview.hide} onBlur={preview.hide}>
      {glyph}
      {text}
    </a>
  )
}
function Button({ action, title, expanded, pressed, run, icon, text }: {
  action: string
  title?: string
  expanded?: boolean
  pressed?: boolean
  run: () => void
  icon?: ComponentType | string | false
  text?: string
}) {
  return (
    <button type="button" className={`sj-${action}`} aria-expanded={expanded} aria-pressed={pressed} aria-label={title} onClick={run}>
      {icon && <Icon icon={icon} />}
      {text}
    </button>
  )
}
function Native({ component: Component, node, text }: NodeProps & { component: ComponentType<NodeProps & { text?: string }>, text?: string }) {
  return (
    <Component
      node={node}
      {...(text === undefined
        ? {}
        : { text })}
    />
  )
}
// Sekiso registers named outlets as a heterogeneous dictionary.
const outlets = {
  color: ColorValue,
  palette: PalettePanel,
  icon: Icon,
  button: Button,
  table: Table,
  native: Native,
  chart: Chart,
  link: Link,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>

export function SuperJson(props: ViewerProps) {
  const [app] = useState(createViewerApp)
  const [popup, setPopup] = useState<Preview>()
  const [revision, refresh] = useReducer((n: number) => n + 1, 0)
  const { data, icon, plugins, builtins, disabled, rules, renderers, expandDepth, tableMaxHeight, iframeOrigins } = props
  const model = useMemo(() => createModel({
    data,
    icon,
    plugins,
    builtins,
    disabled,
    rules,
    renderers,
    expandDepth,
    tableMaxHeight,
  }), [
    data,
    icon,
    plugins,
    builtins,
    disabled,
    rules,
    renderers,
    expandDepth,
    tableMaxHeight,
  ])
  const preview = useMemo(() => createPreview(() => iframeOrigins, setPopup), [iframeOrigins])
  useEffect(() => preview.hide, [model, preview])
  const input = useMemo<ViewInput>(() => ({ model, refresh }), [model, revision])
  return (
    <Viewer.Provider value={{ model, refresh, preview }}>
      <div
        className={props.showLineNumbers ? 'sj sj-numbered' : 'sj'}
        onScrollCapture={preview.hide}
        onKeyDown={(e) => {
          if (e.key === 'Escape')
            preview.hide()
        }}
      >
        <Sekiso app={app} outlets={outlets}><View of={viewer} input={input} /></Sekiso>
      </div>
      {popup && createPortal(
        <div className="sj-preview" style={{ left: popup.left, top: popup.top }}>
          {popup.image
            ? <img src={popup.node.text} alt="" referrerPolicy="no-referrer" />
            : <iframe sandbox="" src={popup.node.text} title="Link preview" tabIndex={-1} referrerPolicy="no-referrer" />}
        </div>,
        document.body,
      )}
    </Viewer.Provider>
  )
}
