/** @jsxImportSource @sekiso/core */

import type { KNode } from '@sekiso/core/view'
import type { JsonNode } from '@superjson/core'
import type { ViewInput } from './model'
import { createApp } from '@sekiso/core/app'
import { createI18n } from '@sekiso/core/i18n'
import { defineTheme } from '@sekiso/core/theme'
import { defineView, input, Outlet } from '@sekiso/core/view'
import { rowWindow, tableRows } from '@superjson/core'
import { definePrimitive } from '@ui-sdk/core'
import { resolveIcon } from './icons'

export function createViewerApp() {
  const slots = Object.fromEntries([
    'branch',
    'line',
    'key',
    'punctuation',
    'children',
    'hint',
    'tag',
    'swatch',
    'palette',
    'panel',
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
export const viewer = defineView(primitive, {
  input: input<ViewInput>(),
  parts: {
    root: 'div',
    branch: 'div',
    line: 'div',
    key: 'span',
    punctuation: 'span',
    children: 'div',
    hint: 'span',
    tag: 'span',
    swatch: 'i',
    palette: 'div',
    panel: 'div',
    tile: 'span',
    paint: 'i',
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
  },
}, ({ input: { model, refresh, table } }, s) => {
  function extra(node: JsonNode) {
    const component = model.renderer(node)
    if (component)
      return <Outlet name="native" component={component} node={node} />
    const badge = model.plugin(node)?.annotate?.(node)
    if (badge) {
      const icon = badge.icon ?? model.plugin(node)?.icon
      return (
        <s.Badge data={{ tone: badge.tone }}>
          {!!icon && <Outlet name="icon" icon={icon} />}
          {badge.text}
        </s.Badge>
      )
    }
    if (model.builtin(node) === 'timestamp')
      return <s.Hint>{node.text}</s.Hint>
  }

  function scalar(node: JsonNode, literal: boolean, item?: unknown): KNode {
    const text = literal
      ? JSON.stringify(node.value)
      : node.text
    if (item)
      return <Outlet name="native" component={item} node={node} />
    const component = model.plugin(node)?.valueView
    const kind = model.builtin(node)
    const hint = extra(node)
    if (!literal && hint)
      return hint
    function content() {
      if (component)
        return <Outlet name="native" component={component} node={node} text={text} />
      if (kind === 'image' || kind === 'url' || kind === 'email')
        return <Outlet name="link" node={node} text={text} kind={kind} />
      if (kind === 'color') {
        return (
          <s.String>
            <s.Swatch vars={{ paint: node.text }} />
            {text}
          </s.String>
        )
      }
      if (node.type === 'number')
        return <s.Number>{text}</s.Number>
      if (node.type === 'boolean')
        return <s.Boolean>{text}</s.Boolean>
      if (node.type === 'null')
        return <s.Null>{text}</s.Null>
      return <s.String>{text}</s.String>
    }
    return (
      <>
        {content()}
        {hint}
      </>
    )
  }

  if (table) {
    const { node, top, height } = table
    const columns = Object.keys((node.value as object[])[0])
    const { start, end, before, after } = rowWindow(node.count, top, height - 40, 40)
    const rows = tableRows(node.children(start, end - start), columns)
    const pad = (size: number, key: string) => size > 0 && <s.Row key={key} position={0}><s.Spacer vars={{ gap: `${size}px` }} /></s.Row>
    return (
      <s.Grid total={node.count} vars={{ width: `${columns.length * 164}px` }}>
        <s.Header><s.Row position={1}>{columns.map(k => <s.Title key={k} column={k}>{k}</s.Title>)}</s.Row></s.Header>
        <s.Body>
          {pad(before, 'before')}
          {rows.map((row, i) => (
            <s.Row position={start + i + 2} key={start + i} data={{ index: start + i }}>
              {row.map(cell => <s.Cell key={String(cell.key)}><s.Text full={cell.text}>{scalar(cell, false)}</s.Text></s.Cell>)}
            </s.Row>
          ))}
          {pad(after, 'after')}
        </s.Body>
      </s.Grid>
    )
  }

  function branch(node: JsonNode, comma = false): KNode {
    const path = JSON.stringify(node.path)
    const state = model.states.get(path) ?? {}
    function change(next: typeof state) {
      model.states.set(path, {
        ...state,
        ...next,
      })
      refresh()
    }
    const array = node.type === 'array'
    const group = array || node.type === 'object'
    const plugin = model.plugin(node)
    const kind = model.builtin(node)
    const limit = state.limit ?? 30
    const compact = plugin?.inline?.(node) ?? ((kind === 'tags' || kind === 'palette') && node.count <= 12)
    const inline = array && node.count <= limit && compact && node.children().every(c => c.type !== 'array' && c.type !== 'object')
    const depth = node.path.length
    const open = state.expanded ?? (model.props.expandDepth === undefined
      ? inline || !depth || (depth === 1 && !array)
      : depth <= model.props.expandDepth)
    const panel = plugin?.panel || kind === 'table' || kind === 'chart' || kind === 'palette'
    const close = (array ? ']' : '}') + (comma ? ',' : '')
    const visible = group && open && node.count > 0
    return (
      <s.Branch key={path} vars={{ 'sj-depth': depth }}>
        <s.Line>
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
                  {(!visible || inline) && close}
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
              icon={kind === 'chart' || kind === 'palette' || kind === 'table'
                ? resolveIcon(model.props.icon, kind)
                : plugin?.icon}
              pressed={!!state.preview}
              run={() => change({ preview: !state.preview })}
            />
          )}
          {group && extra(node)}
        </s.Line>
        {!!panel && state.preview && (
          <s.Panel>
            {plugin?.panel
              ? <Outlet name="native" component={plugin.panel} node={node} />
              : kind === 'palette'
                ? (
                    <s.Palette>
                      {(node.value as string[]).map((color, i) => (
                        <s.Tile key={i}>
                          <s.Paint vars={{ paint: color }} />
                          {color}
                        </s.Tile>
                      ))}
                    </s.Palette>
                  )
                : (
                    <Outlet
                      name={kind === 'table'
                        ? 'table'
                        : 'chart'}
                      node={node}
                    />
                  )}
          </s.Panel>
        )}
        {visible && !inline && (
          <>
            <s.Children>
              {node.children(0, limit).map((child, i) => branch(child, i < node.count - 1))}
              {limit < node.count && <Outlet name="button" action="summary" text={`Show more · ${limit} of ${node.count}`} run={() => change({ limit: limit + 30 })} />}
            </s.Children>
            <s.Line>{close}</s.Line>
          </>
        )}
      </s.Branch>
    )
  }
  return branch(model.root)
})
