<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import type { Model } from '@superjson/ui'
import type { Component, PropType } from 'vue'
import { Sekiso, View } from '@sekiso/vue'
import { createViewerApp, viewer } from '@superjson/ui'
import { defineComponent, h, shallowRef } from 'vue'
import ColorValue from './ColorValue.vue'
import PalettePanel from './PalettePanel.vue'
import SeriesChart from './SeriesChart.vue'
import SvgIcon from './SvgIcon.vue'
import ValueView from './ValueView.vue'
import VirtualTable from './VirtualTable.vue'

const props = defineProps<{ model: Model }>()
const app = createViewerApp()
const revision = shallowRef(0)
function refresh() {
  revision.value++
}
const Snippet = defineComponent({
  props: {
    node: { type: Object as PropType<JsonNode>, required: true },
  },
  setup(p) {
    const version = shallowRef(0)
    const update = () => version.value++
    return () => h(View, {
      of: viewer,
      input: {
        model: props.model,
        snippet: p.node,
        refresh: update,
        revision: version.value,
      },
    })
  },
})
function Icon({ icon }: { icon: string | Component }) {
  return typeof icon === 'string'
    ? h(SvgIcon, { path: icon })
    : h(icon, { 'width': 14, 'height': 14, 'aria-hidden': true })
}
const outlets = {
  color: ColorValue,
  palette: PalettePanel,
  icon: Icon,
  table: ({ node }: { node: JsonNode }) => h(VirtualTable, { model: props.model, node, refresh }),
  snippet: Snippet,
  chart: ({ node }: { node: JsonNode }) => h(SeriesChart, { values: node.value as number[] }),
  native: ({ component, node, text }: { component: Component, node: JsonNode, text?: string }) =>
    h(component, text === undefined
      ? { node }
      : { node, text }),
  link: ValueView,
  button: (p: { action: string, title?: string, expanded?: boolean, pressed?: boolean, run: () => void, icon?: Component | string | false, text?: string }) => {
    return h('button', {
      'type': 'button',
      'class': `sj-${p.action}`,
      'aria-expanded': p.expanded,
      'aria-pressed': p.pressed,
      'aria-label': p.title,
      'title': p.action === 'fold'
        ? undefined
        : p.title,
      'onClick': p.run,
    }, [
      p.icon
        ? h(Icon, { icon: p.icon })
        : null,
      p.text ?? (p.icon === false && p.action !== 'fold'
        ? p.title
        : undefined),
    ])
  },
}
</script>

<template>
  <Sekiso :app="app" :outlets="outlets">
    <View :of="viewer" :input="{ model, refresh, revision }" />
  </Sekiso>
</template>
