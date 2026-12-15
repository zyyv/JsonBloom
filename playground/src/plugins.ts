import type { NodeProps } from '@superjson/vue'
import { defineVuePlugin } from '@superjson/vue'
import { h } from 'vue'

export const plugins = [
  defineVuePlugin({
    name: 'status',
    detect: ({ key }) => key === 'status',
    renderer: ({ node }: NodeProps) => h('span', {
      class: ['status', node.text],
    }, node.text),
  }),
]
