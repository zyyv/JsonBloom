import type { KNode } from '@sekiso/core/view'
import type { JsonNode } from '../../packages/core/src/index'
import { createApp } from '@sekiso/core/app'
import { createI18n } from '@sekiso/core/i18n'
import { defineTheme } from '@sekiso/core/theme'
import { defineView, input } from '@sekiso/core/view'
import { definePrimitive } from '@ui-sdk/core'
import { createInspector } from '../../packages/core/src/index'

export const inspect = createInspector()
export const app = createApp({
  theme: defineTheme({ name: 'paper' }),
  i18n: createI18n({ locale: 'zh', messages: {} }),
})
const tree = definePrimitive({
  name: 'tree',
  state: () => ({}),
  api: () => ({}),
  slots: slot => ({
    root: slot({}),
  }),
})

export const viewer = defineView(tree, {
  input: input<JsonNode>(),
  parts: {
    root: 'div',
    row: 'div',
    name: 'span',
    chip: 'span',
    swatch: 'span',
    group: 'details',
    heading: 'summary',
    strip: 'span',
    value: 'span',
  },
}, ({ input: root }, s) => {
  function render(node: JsonNode, depth: number): KNode {
    const name = node.key === null
      ? null
      : (
          <s.Name>
            {JSON.stringify(node.key)}
            :
            {' '}
          </s.Name>
        )
    const swatch = (v: string, i = 0) => <s.Swatch key={i} vars={{ color: v }} label={v} />
    if (node.kind === 'color') {
      return (
        <s.Row>
          {name}
          {swatch(node.text)}
          {JSON.stringify(node.text)}
        </s.Row>
      )
    }
    if (node.kind === 'tags') {
      return (
        <s.Row>
          {name}
          [
          {node.children().map((tag, i) =>
            <s.Chip key={i}>{JSON.stringify(tag.value)}</s.Chip>)}
          ]
        </s.Row>
      )
    }
    if (node.type === 'array' || node.type === 'object') {
      const children = node.children(0, 100).map(child => render(child, depth + 1))
      const rows = (
        <>
          {children}
          {node.count > 100 && <s.Row>… 仅显示前 100 项</s.Row>}
        </>
      )
      if (!depth && node.type === 'object') {
        return (
          <>
            {'{' }
            {rows}
            {'}'}
          </>
        )
      }
      return (
        <s.Group>
          <s.Heading>
            {name}
            {node.type === 'array'
              ? '['
              : '{'}
            {String(node.count)}
            {node.type === 'array'
              ? ']'
              : '}'}
            {node.kind === 'palette' && <s.Strip>{node.children(0, 12).map((c, i) => swatch(c.text, i))}</s.Strip>}
          </s.Heading>
          {rows}
        </s.Group>
      )
    }
    return (
      <s.Row>
        {name}
        <s.Value>{JSON.stringify(node.value)}</s.Value>
      </s.Row>
    )
  }
  return <s.Root>{render(root, 0)}</s.Root>
})
