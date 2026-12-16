import type { JsonNode } from '@jsonbloom/core'
import { defineViewPlugin } from '@jsonbloom/ui'
import { defineCustomElement, h } from 'vue'
import CodeBlock from './code/CodeBlock.vue'
import { code, codeLanguage } from './code/detect'
import { icons } from './icons'
import './code/style.css'

customElements.define('jb-code', defineCustomElement(CodeBlock, { shadowRoot: false }))

export function codeProps(node: JsonNode) {
  return {
    class: 'jb-snippet',
    key: node.text,
    source: node.text,
    language: String(node.meta?.language ?? codeLanguage(node) ?? 'Code'),
  }
}

export const codePlugin = defineViewPlugin({
  ...code,
  valueView: ({ node }: { node: JsonNode }) => h('jb-code', codeProps(node)),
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
