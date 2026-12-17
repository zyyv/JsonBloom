import { createViewerApp } from '@jsonbloom/ui'
import { Sekiso } from '@sekiso/vue'
import { createApp, h } from 'vue'
import { tablePlugin } from '../../../packages/plugin-table/src/index'
import ScrollPanel from '../../../packages/vue/src/ScrollPanel.vue'

export { createInspector } from './inspector'

export function mount(host, node, inspector) {
  const model = {
    props: { tableMaxHeight: 360 },
    plugin: cell => inspector.getPlugin(cell.kind),
    builtin: cell => cell.kind,
    renderer: () => undefined,
  }
  const viewer = createViewerApp()
  const outlets = {
    button: ({ text }) => h('button', text),
  }
  const app = createApp({
    render: () => h(Sekiso, { app: viewer, outlets }, () => h(ScrollPanel, {
      node,
      model,
      panel: tablePlugin().scrollPanel,
      refresh: () => {},
    })),
  })
  host.className = 'jb'
  app.mount(host)
  return () => app.unmount()
}
