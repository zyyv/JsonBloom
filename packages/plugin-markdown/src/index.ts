import type { ContentElement, ContentTag } from '@jsonbloom/ui'
import { defineViewPlugin } from '@jsonbloom/ui'
import { fromMarkdown } from 'mdast-util-from-markdown'

type Block = ReturnType<typeof fromMarkdown>['children'][number]
type Inline = Extract<Block, { type: 'paragraph' }>['children'][number]
type Item = Extract<Block, { type: 'list' }>['children'][number]

const headings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const

// Only emit inert elements. HTML, links and images never become active content.
function render(node: Block | Inline | Item, depth = 0): ContentElement | string {
  if (depth > 48)
    return '…'
  function container(tag: ContentTag): ContentElement {
    const children = 'children' in node
      ? node.children.map(child => render(child, depth + 1))
      : []
    return { tag, children }
  }
  switch (node.type) {
    case 'heading': return container(headings[node.depth - 1])
    case 'paragraph': return container('p')
    case 'strong': return container('strong')
    case 'emphasis': return container('em')
    case 'blockquote': return container('blockquote')
    case 'list': return node.ordered
      ? {
          ...container('ol'),
          start: node.start ?? 1,
        }
      : container('ul')
    case 'listItem': return container('li')
    case 'inlineCode': return {
      tag: 'code',
      children: [node.value],
    }
    case 'code': return {
      tag: 'pre',
      children: [
        {
          tag: 'code',
          children: [node.value],
        },
      ],
    }
    case 'break': return { tag: 'br' }
    case 'thematicBreak': return { tag: 'hr' }
    case 'image':
    case 'imageReference': return node.alt ?? ''
    case 'link':
    case 'linkReference': return container('span')
    default: return 'value' in node
      ? node.value
      : ''
  }
}

export const markdownPlugin = defineViewPlugin({
  id: 'markdown',
  kind: () => 'Markdown',
  types: ['string'],
  accepts: value => typeof value === 'string' && value.length <= 65_536,
  detect({ key, value }) {
    const text = String(value).trim()
    if (!text)
      return false
    const named = /^(?:markdown|md|readme)$/i.test(String(key))
    const block = /^(?:#{1,6}[ \t]+\S|(?:```|~~~)[^\n]*\n|> \S|(?:[-*+]|\d{1,9}\.) \S[^\n]*\n(?:[-*+]|\d{1,9}\.) )/m
    const inline = /\*\*[^*\n]+\*\*|\[[^[\]\n]+\]\([^)\n]+\)/
    return named || block.test(text) || inline.test(text)
      ? 65
      : false
  },
  preview(node) {
    const children = fromMarkdown(node.text).children.map(child => render(child))
    return {
      element: { tag: 'article', children },
      copy: node.text,
    }
  },
})
