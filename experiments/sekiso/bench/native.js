import { createApp, h } from 'vue'
import Table from '../../../packages/vue/src/VirtualTable.vue'
import { viewerKey } from '../../../packages/vue/src/viewer'
export function mount(host, node, inspector) {
  const app = createApp({ render: () => h(Table, { node }) })
  app.provide(viewerKey, {
    props: { tableMaxHeight: 360 },
    plugin: cell => inspector.getPlugin(cell.kind),
    renderer: () => undefined,
  })
  app.mount(host)
  return () => app.unmount()
}
export { createInspector } from '../../../packages/core/src/index'
