import type { PluginOptions } from '@jsonbloom/core'
import type { PanelContent } from '@jsonbloom/ui'
import { createModel, defineViewPlugin } from '@jsonbloom/ui'

function parse(value: unknown) {
  if (typeof value !== 'string' || value.length > 1_048_576)
    return
  const text = value.trim()
  if (!(text.startsWith('{') && text.endsWith('}')) && !(text.startsWith('[') && text.endsWith(']')))
    return
  try {
    return JSON.parse(text) as object
  }
  catch {
    return undefined
  }
}

export function jsonStringPlugin({ maxDepth = 3, disabled }: PluginOptions & { maxDepth?: number } = {}) {
  const depth = Math.min(8, Math.floor(maxDepth))
  return defineViewPlugin({
    id: 'json-string',
    types: ['string'],
    kind: () => 'JSON',
    detect({ value }) {
      const data = parse(value)
      return data
        ? {
            score: 85,
            meta: { data },
          }
        : false
    },
    preview(node): PanelContent {
      const data = node.meta?.data ?? parse(node.value)
      if (!data) {
        return {
          element: {
            tag: 'pre',
            children: [node.text],
          },
        }
      }
      const tree = createModel({
        data,
        readOnly: true,
        builtins: [],
        plugins: depth > 1
          ? [
              jsonStringPlugin({ maxDepth: depth - 1 }),
            ]
          : [],
      })
      return { tree, copy: node.text }
    },
  })({ disabled: disabled || !(depth > 0) })
}
