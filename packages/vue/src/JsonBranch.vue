<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import type { Model } from '@superjson/ui'
import type { Component, PropType } from 'vue'
import { Sekiso, View } from '@sekiso/vue'
import { createViewerApp, viewer } from '@superjson/ui'
import { defineComponent, h, shallowRef } from 'vue'
import ColorValue from './ColorValue.vue'
import LinkValue from './LinkValue.vue'
import PalettePanel from './PalettePanel.vue'
import { EmailValue } from './plugins'
import SeriesChart from './SeriesChart.vue'
import SvgIcon from './SvgIcon.vue'

const props = defineProps<{ model: Model }>()
const app = createViewerApp()
const revision = shallowRef(0)
function refresh() {
  revision.value++
}
const Table = defineComponent({
  props: {
    node: { type: Object as PropType<JsonNode>, required: true },
  },
  setup(p) {
    const top = shallowRef(0)
    return () => {
      const height = Math.max(80, props.model.props.tableMaxHeight ?? 360)
      return h('div', {
        class: 'sj-scroll',
        tabindex: 0,
        style: { maxHeight: `${height}px` },
        onScrollPassive: (e: Event) => { top.value = (e.currentTarget as HTMLElement).scrollTop },
      }, [
        h(View, {
          of: viewer,
          input: {
            model: props.model,
            refresh,
            table: { node: p.node, top: top.value, height },
          },
        }),
      ])
    }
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
  table: Table,
  chart: ({ node }: { node: JsonNode }) => h(SeriesChart, { values: node.value as number[] }),
  native: ({ component, node, text }: { component: Component, node: JsonNode, text?: string }) =>
    h(component, text === undefined
      ? { node }
      : { node, text }),
  link: ({ kind, node, text }: { kind: string, node: JsonNode, text: string }) => kind === 'email'
    ? h(EmailValue, { node, text })
    : h(LinkValue, { node, text, image: kind === 'image' }),
  button: (p: { action: string, title?: string, expanded?: boolean, pressed?: boolean, run: () => void, icon?: Component | string | false, text?: string }) => {
    return h('button', {
      'type': 'button',
      'class': `sj-${p.action}`,
      'aria-expanded': p.expanded,
      'aria-pressed': p.pressed,
      'aria-label': p.title,
      'onClick': p.run,
    }, [
      p.icon
        ? h(Icon, { icon: p.icon })
        : null,
      p.text,
    ])
  },
}
</script>

<template>
  <Sekiso :app="app" :outlets="outlets">
    <View :of="viewer" :input="{ model, refresh, revision }" />
  </Sekiso>
</template>
