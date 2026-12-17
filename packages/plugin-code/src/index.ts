import type { JsonNode } from '@jsonbloom/core'
import { defineViewPlugin } from '@jsonbloom/ui'
import { defineCustomElement, h } from 'vue'
import CodeBlock from './CodeBlock.vue'
import { code, codeLanguage } from './detect'
import './style.css'

export { default as HighlightedCode } from './HighlightedCode.vue'

export function codeProps(node: JsonNode) {
  if (typeof customElements !== 'undefined' && !customElements.get('jb-code'))
    customElements.define('jb-code', defineCustomElement(CodeBlock, { shadowRoot: false }))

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
})
