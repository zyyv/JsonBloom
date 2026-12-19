/** @jsxImportSource @sekiso/core */

import type { JsonNode } from '@jsonbloom/core'
import type { KNode } from '@sekiso/core/view'
import type { Model, ViewInput } from './model'
import { createApp } from '@sekiso/core/app'
import { createI18n } from '@sekiso/core/i18n'
import { defineTheme } from '@sekiso/core/theme'
import { defineView, input, Outlet } from '@sekiso/core/view'
import { definePrimitive } from '@ui-sdk/core'
import { resolveIcon } from './icons'
import { createScalar } from './scalar'

export function createViewerApp() {
  const slots = Object.fromEntries([
    'branch',
    'line',
    'key',
    'punctuation',
    'children',
    'hint',
    'tag',
    'panel',
    'string',
    'number',
    'boolean',
    'null',
    'badge',
  ].map(k => [`json-${k}`, `jb-${k}`]))
  return createApp({
    theme: defineTheme({ name: 'jsonbloom', slots }),
    i18n: createI18n({ locale: 'en', messages: {} }),
  })
}
const primitive = definePrimitive({
  name: 'json',
  state: () => ({}),
  api: () => ({}),
  slots: slot => ({
    root: slot({}),
    grid: slot<{ total: number }>({
      props: { total: 'number' },
      attrs: (_, { props }) => ({
        'aria-rowcount': String(props.total + 1),
      }),
    }),
    row: slot<{ position: number }>({
      props: { position: 'number' },
      attrs: (_, { props }) => ({
        'aria-rowindex': props.position
          ? String(props.position)
          : undefined,
        'aria-hidden': props.position ? undefined : 'true',
      }),
    }),
    title: slot<{ column: string }>({
      props: { column: 'string' },
      attrs: (_, { props }) => ({ title: props.column, scope: 'col' }),
    }),
    text: slot<{ full: string }>({
      props: { full: 'string' },
      attrs: (_, { props }) => ({ title: props.full }),
    }),
  }),
})
const parts = {
  root: 'div',
  branch: 'div',
  line: 'div',
  key: 'span',
  punctuation: 'span',
  children: 'div',
  hint: 'span',
  tag: 'span',
  panel: 'div',
  string: 'span',
  number: 'span',
  boolean: 'span',
  null: 'span',
  badge: 'span',
  grid: 'table',
  header: 'thead',
  row: 'tr',
  title: 'th',
  body: 'tbody',
  cell: 'td',
  text: 'div',
  spacer: 'td',
} as const
export type Parts = Parameters<Parameters<typeof defineView<typeof primitive, typeof parts, ViewInput>>[2]>[1]

export const viewer = defineView(primitive, {
  input: input<ViewInput>(),
  parts,
}, ({ input: { model, refresh, viewport } }, s) => {
  if (viewport)
    return viewport.panel.render(model, viewport, s)
  return renderTree(model, refresh, s)
})

function renderTree(model: Model, refresh: () => void, s: Parts): KNode {
  const { scalar, extra } = createScalar(model, s)
  let lineCount = 0
  function branch(node: JsonNode, comma = false, tracking = false): KNode {
    const path = JSON.stringify(node.path)
    const state = model.states.get(path) ?? {}
    function change(next: typeof state) {
      model.states.set(path, {
        ...model.states.get(path),
        ...next,
      })
      refresh()
    }
    const array = node.type === 'array'
    const group = array || node.type === 'object'
    const plugin = model.plugin(node)
    const kind = model.builtin(node)
    const depth = node.path.length
    const focus = tracking ? model.props.focusPath : undefined
    const target = depth < 64
      ? focus?.[depth]
      : undefined
    const selected = focus !== undefined && (focus.length === depth || depth === 64)
    const limit = state.limit ?? 30
    // Jump directly to distant matches without mounting the entire prefix.
    const start = target !== undefined && target >= limit
      ? target - (target % 30)
      : 0
    const end = Math.min(node.count, start + limit)
    const compact = plugin?.inline?.(node) ?? ((kind === 'tags' || kind === 'palette') && node.count <= 12)
    const inline = target === undefined && array && node.count <= limit && compact && node.children().every(c => c.type !== 'array' && c.type !== 'object')
    const open = target !== undefined || (state.expanded ?? (model.props.expandDepth === undefined
      ? inline || !depth || (depth === 1 && !array)
      : depth <= Math.min(model.props.expandDepth, 64) && lineCount < 2000))
    const preview = state.preview ?? (model.props.defaultPreview && depth === 1)
    const panel = plugin?.preview || plugin?.panel || plugin?.scrollPanel || kind === 'chart' || kind === 'palette'
    function renderPanel() {
      if (plugin?.panel)
        return <Outlet name="native" component={plugin.panel} node={node} />
      if (plugin?.scrollPanel)
        return <Outlet name="scrollPanel" panel={plugin.scrollPanel} node={node} />
      if (kind === 'palette' || kind === 'chart')
        return <Outlet name={kind} node={node} />

      const content = model.panelContent(node)
      if (!content)
        return
      async function copy(text: string) {
        try {
          await navigator.clipboard.writeText(text)
          change({ copyStatus: 'Copied' })
        }
        catch {
          change({ copyStatus: 'Copy failed' })
        }
      }
      const text = content.copy
      return (
        <>
          {text !== undefined && <Outlet name="button" action="copy-preview" text={state.copyStatus ?? 'Copy'} title={`Copy ${node.kind} preview`} run={() => copy(text)} />}
          {'tree' in content
            ? renderTree(content.tree, refresh, s)
            : <Outlet name="content" element={content.element} />}
        </>
      )
    }
    const close = (array ? ']' : '}') + (comma ? ',' : '')
    const multiline = group && open && node.count > 0 && !inline
    lineCount += multiline ? 2 : 1
    const children = multiline
      ? node.children(start, end - start).map((child, i) => branch(child, start + i < node.count - 1, start + i === target))
      : null
    const vars = depth
      ? { 'jb-depth': depth }
      : { 'jb-depth': depth, 'jb-digits': String(lineCount).length }
    return (
      <s.Branch key={path} vars={vars}>
        <s.Line data={{
          encoded: plugin?.preview && node.text.length > 180
            ? 'true'
            : undefined,
          match: selected ? 'true' : undefined,
        }}
        >
          {!!node.count && <Outlet name="button" action="fold" icon={resolveIcon(model.props.icon, 'fold')} expanded={open} title={String(node.key ?? 'root')} run={() => change({ expanded: !open })} />}
          {typeof node.key === 'string' && (
            <s.Key>
              {JSON.stringify(node.key)}
              <s.Punctuation>{': '}</s.Punctuation>
            </s.Key>
          )}
          {group
            ? (
                <>
                  {array ? '[' : '{'}
                  {!!node.count && !open && <Outlet name="button" action="summary" text={`… ${node.count}${array ? ' items' : ' fields'}`} run={() => change({ expanded: true })} />}
                  {inline && open && node.children().map((child, i) => (
                    <>
                      {i ? ', ' : ''}
                      {kind === 'tags'
                        ? <s.Tag key={i}>{JSON.stringify(child.value)}</s.Tag>
                        : scalar(child, true, plugin?.itemView)}
                    </>
                  ))}
                  {!multiline && close}
                </>
              )
            : (
                <>
                  {scalar(node, true)}
                  {comma ? ',' : ''}
                </>
              )}
          {!!panel && (
            <Outlet
              name="button"
              action="toggle"
              text={node.kind}
              icon={kind === 'chart' || kind === 'palette'
                ? resolveIcon(model.props.icon, kind)
                : plugin?.iconKey
                  ? resolveIcon(model.props.icon, plugin.iconKey)
                  : plugin?.icon}
              pressed={!!preview}
              run={() => change({ preview: !preview, copyStatus: undefined })}
            />
          )}
          {group && extra(node)}
          {selected && focus.length > depth && <s.Hint>Match below automatic expansion limit</s.Hint>}
          {model.props.onSelectNode && <Outlet name="button" action="node-menu" title={`Copy options for ${node.key ?? 'root'}`} text="···" run={(event: { currentTarget: HTMLButtonElement }) => model.props.onSelectNode?.(node, event.currentTarget)} />}
        </s.Line>
        {!!panel && preview && <s.Panel>{renderPanel()}</s.Panel>}
        {multiline && (
          <>
            <s.Children>
              {start > 0 && <s.Hint>{`… ${start} earlier`}</s.Hint>}
              {children}
              {end < node.count && <Outlet name="button" action="summary" text={`Show more · ${end} of ${node.count}`} run={() => change({ limit: limit + 30 })} />}
            </s.Children>
            <s.Line>{close}</s.Line>
          </>
        )}
      </s.Branch>
    )
  }
  return branch(model.root, false, true)
}
