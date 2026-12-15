import type { BuiltinName, JsonNode, Plugin } from '@superjson/core'
import type { Component } from 'vue'
import { builtins } from '@superjson/core'
import { h } from 'vue'
import ChartIcon from '~icons/hugeicons/chart-no-axes-combined'
import Mail from '~icons/hugeicons/mail-01'
import PaletteIcon from '~icons/hugeicons/palette'
import TableIcon from '~icons/hugeicons/table'
import LinkValue from './LinkValue.vue'
import PalettePanel from './PalettePanel.vue'
import SeriesChart from './SeriesChart.vue'
import VirtualTable from './VirtualTable.vue'

export interface NodeProps {
  node: JsonNode
}
export interface ValueProps extends NodeProps {
  text: string
}
interface Views {
  renderer?: Component<NodeProps>
  valueView?: Component<ValueProps>
  panel?: Component<NodeProps>
  icon?: Component
  inline?: (node: JsonNode) => boolean
  itemView?: Component<NodeProps>
}
export interface VuePlugin extends Plugin, Views {}

export function defineVuePlugin<const T extends VuePlugin>(plugin: T): T {
  return plugin
}

const compact = (node: JsonNode) => node.count <= 12
const views: Record<BuiltinName, Views> = {
  color: {
    valueView: ({ node, text }: ValueProps) => h('span', { class: 'sj-string' }, [
      h('i', {
        class: 'sj-swatch',
        style: { backgroundColor: node.text },
      }),
      text,
    ]),
  },
  url: { valueView: LinkValue },
  image: {
    valueView: ({ node, text }: ValueProps) => h(LinkValue, { node, text, image: true }),
  },
  email: {
    valueView: ({ node, text }: ValueProps) => h('a', { href: `mailto:${encodeURIComponent(node.text)}` }, [
      h(Mail, { 'width': 14, 'height': 14, 'aria-hidden': true }),
      text,
    ]),
  },
  timestamp: {
    renderer: ({ node }: NodeProps) => h('span', { class: 'sj-hint' }, node.text),
  },
  tags: {
    inline: compact,
    itemView: ({ node }: NodeProps) => h('span', { class: 'sj-tag' }, JSON.stringify(node.value)),
  },
  palette: { inline: compact, panel: PalettePanel, icon: PaletteIcon },
  table: { panel: VirtualTable, icon: TableIcon },
  chart: {
    panel: ({ node }: NodeProps) => h(SeriesChart, { values: node.value as number[] }),
    icon: ChartIcon,
  },
}

export const vueBuiltins: readonly VuePlugin[] = builtins.map(plugin => ({
  ...plugin,
  ...views[plugin.name],
}))
