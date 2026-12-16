import type { JsonNode } from '@superjson/core'
import { defineViewPlugin, icons } from '@superjson/ui'
import { defineCustomElement, h } from 'vue'
import CodeBlock from './code/CodeBlock.vue'
import { code, codeLanguage } from './code/detect'
import './code/style.css'

customElements.define('sj-code', defineCustomElement(CodeBlock, { shadowRoot: false }))

export function codeProps(node: JsonNode) {
  return {
    class: 'sj-snippet',
    key: node.text,
    source: node.text,
    language: String(node.meta?.language ?? codeLanguage(node) ?? 'Code'),
  }
}

export const codePlugin = defineViewPlugin({
  ...code,
  valueView: ({ node }: { node: JsonNode }) => h('sj-code', codeProps(node)),
})()

const icon = defineViewPlugin({
  id: 'icon',
  detect: ({ key, value }) => key === 'icon' && typeof value === 'string' && Object.hasOwn(icons, value),
  annotate: ({ text }) => ({ text: '', icon: icons[text as keyof typeof icons] }),
})

const status = defineViewPlugin({
  id: 'status',
  icon: icons.status,
  detect: ({ key, type }) => key === 'status' && type === 'string',
  annotate: ({ text }) => ({
    text,
    tone: text === 'Active'
      ? 'success'
      : text === 'Pending'
        ? 'warning'
        : 'neutral',
  }),
})

export const plugins = [
  icon(),
  status(),
  codePlugin,
]
