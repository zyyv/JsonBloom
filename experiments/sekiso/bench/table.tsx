import type { JsonNode } from '../../../packages/core/src/index'
import { createApp } from '@sekiso/core/app'
import { createI18n } from '@sekiso/core/i18n'
import { defineTheme } from '@sekiso/core/theme'
import { defineView, input } from '@sekiso/core/view'
/** @jsxImportSource @sekiso/core */
import { definePrimitive } from '@ui-sdk/core'
import { rowWindow, tableRows } from '../../../packages/plugin-table/src/rows'

export const app = createApp({
  theme: defineTheme({ name: 'paper' }),
  i18n: createI18n({ locale: 'zh', messages: {} }),
})
const primitive = definePrimitive({
  name: 'grid',
  state: () => ({}),
  api: () => ({}),
  slots: slot => ({
    root: slot({}),
  }),
})
export const table = defineView(primitive, {
  input: input<{ node: JsonNode, top: number }>(),
  parts: {
    root: 'table',
    header: 'thead',
    row: 'tr',
    title: 'th',
    body: 'tbody',
    cell: 'td',
    text: 'div',
    value: 'span',
    spacer: 'td',
  },
}, ({ input: { node, top } }, s) => {
  const keys = Object.keys((node.value as object[])[0])
  const { start, end, before, after } = rowWindow(node.count, top, 320, 40)
  const rows = tableRows(node.children(start, end - start), keys)
  const pad = (height: number, key: string) => height > 0
    && <s.Row key={key}><s.Spacer vars={{ gap: `${height}px` }} /></s.Row>
  return (
    <s.Root>
      <s.Header><s.Row>{keys.map(k => <s.Title key={k}>{k}</s.Title>)}</s.Row></s.Header>
      <s.Body>
        {pad(before, 'before')}
        {rows.map((row, i) => (
          <s.Row key={start + i} data={{ index: start + i }}>
            {row.map(cell => <s.Cell key={String(cell.key)}><s.Text><s.Value>{cell.text}</s.Value></s.Text></s.Cell>)}
          </s.Row>
        ))}
        {pad(after, 'after')}
      </s.Body>
    </s.Root>
  )
})
