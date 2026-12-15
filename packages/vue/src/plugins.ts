import type { BuiltinName, JsonNode } from '@superjson/core'
import type { ViewPlugin } from '@superjson/ui'
import type { Component } from 'vue'
import { builtins } from '@superjson/core'
import { icons, resolveIcon } from '@superjson/ui'
import { h } from 'vue'
import LinkValue from './LinkValue.vue'
import PalettePanel from './PalettePanel.vue'
import SeriesChart from './SeriesChart.vue'
import SvgIcon from './SvgIcon.vue'
import { useViewer } from './viewer'
import VirtualTable from './VirtualTable.vue'

export interface NodeProps {
  node: JsonNode
}
export interface ValueProps extends NodeProps {
  text: string
}
interface Views extends Pick<ViewPlugin<string | Component>, 'icon'> {
  renderer?: Component<NodeProps>
  valueView?: Component<ValueProps>
  panel?: Component<NodeProps>
  inline?: (node: JsonNode) => boolean
  itemView?: Component<NodeProps>
}
export interface VuePlugin extends ViewPlugin<string | Component>, Views {}

export function defineVuePlugin<const T extends VuePlugin>(plugin: T): T {
  return plugin
}

export function EmailValue({ node, text }: ValueProps) {
  const path = resolveIcon(useViewer().props.icon, 'email')
  return h('a', { href: `mailto:${encodeURIComponent(node.text)}` }, [
    path
      ? h(SvgIcon, { path })
      : null,
    text,
  ])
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
    valueView: EmailValue,
  },
  timestamp: {
    renderer: ({ node }: NodeProps) => h('span', { class: 'sj-hint' }, node.text),
  },
  tags: {
    inline: compact,
    itemView: ({ node }: NodeProps) => h('span', { class: 'sj-tag' }, JSON.stringify(node.value)),
  },
  palette: { inline: compact, panel: PalettePanel, icon: icons.palette },
  table: { panel: VirtualTable, icon: icons.table },
  chart: {
    panel: ({ node }: NodeProps) => h(SeriesChart, { values: node.value as number[] }),
    icon: icons.chart,
  },
}

export const vueBuiltins: readonly VuePlugin[] = builtins.map(plugin => ({
  ...plugin,
  ...views[plugin.name],
}))
