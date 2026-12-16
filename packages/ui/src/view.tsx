/** @jsxImportSource @sekiso/core */

import type { KNode } from '@sekiso/core/view'
import type { JsonNode } from '@superjson/core'
import type { ViewInput } from './model'
import { createApp } from '@sekiso/core/app'
import { createI18n } from '@sekiso/core/i18n'
import { defineTheme } from '@sekiso/core/theme'
import { defineView, input, Outlet } from '@sekiso/core/view'
import { definePrimitive } from '@ui-sdk/core'
import { resolveIcon } from './icons'
import { createScalar } from './scalar'
import { renderSnippet } from './snippet'
import { renderTable } from './table'

export function createViewerApp() {
  const slots = Object.fromEntries([
    'snippet',
    'actions',
    'pre',
    'branch',
    'line',
    'key',
    'punctuation',
    'children',
    'hint',
    'tag',
    'panel',
    'swatch',
    'string',
    'number',
    'boolean',
    'null',
    'badge',
  ].map(k => [`json-${k}`, `sj-${k}`]))
  return createApp({
    theme: defineTheme({ name: 'superjson', slots }),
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
  snippet: 'div',
  actions: 'div',
  pre: 'pre',
  code: 'code',
  branch: 'div',
  line: 'div',
  key: 'span',
  punctuation: 'span',
  children: 'div',
  hint: 'span',
  tag: 'span',
  panel: 'div',
  swatch: 'span',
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
}, ({ input: { model, refresh, table, snippet } }, s) => {
  if (table)
    return renderTable(model, table, s)
  if (snippet)
    return renderSnippet(model, snippet, refresh, s)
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
    const panel = plugin?.panel || kind === 'table' || kind === 'chart' || kind === 'palette'
    const close = (array ? ']' : '}') + (comma ? ',' : '')
    const multiline = group && open && node.count > 0 && !inline
    lineCount += multiline ? 2 : 1
    const children = multiline
      ? node.children(start, end - start).map((child, i) => branch(child, start + i < node.count - 1, start + i === target))
      : null
    const vars = depth
      ? { 'sj-depth': depth }
      : { 'sj-depth': depth, 'sj-digits': String(lineCount).length }
    return (
      <s.Branch key={path} vars={vars}>
        <s.Line data={{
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
                  {kind === 'code' && !model.renderer(node)
                    ? <Outlet name="snippet" node={node} />
                    : scalar(node, true)}
                  {comma ? ',' : ''}
                </>
              )}
          {!!panel && (
            <Outlet
              name="button"
              action="toggle"
              text={node.kind}
              icon={kind === 'chart' || kind === 'palette' || kind === 'table'
                ? resolveIcon(model.props.icon, kind)
                : plugin?.icon}
              pressed={!!state.preview}
              run={() => change({ preview: !state.preview })}
            />
          )}
          {group && extra(node)}
          {selected && focus.length > depth && <s.Hint>Match below automatic expansion limit</s.Hint>}
          {model.props.onSelectNode && <Outlet name="button" action="node-menu" title={`Copy options for ${node.key ?? 'root'}`} text="···" run={() => model.props.onSelectNode?.(node)} />}
        </s.Line>
        {!!panel && state.preview && (
          <s.Panel>
            {plugin?.panel
              ? <Outlet name="native" component={plugin.panel} node={node} />
              : (
                  <Outlet
                    name={kind === 'palette'
                      ? 'palette'
                      : kind === 'table'
                        ? 'table'
                        : 'chart'}
                    node={node}
                  />
                )}
          </s.Panel>
        )}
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
})
