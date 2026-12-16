import { Sekiso, View } from '@sekiso/vue'
import { createApp, h, shallowRef } from 'vue'
import { app, table } from './table'
import './table.css'

export function mount(host, node) {
  const top = shallowRef(0)
  const instance = createApp({
    render: () => h('div', {
      class: 'viewport',
      onScroll: (e) => { top.value = e.currentTarget.scrollTop },
    }, [
      h(Sekiso, { app }, () => h(View, {
        of: table,
        input: { node, top: top.value },
      })),
    ]),
  })
  instance.mount(host)
  return () => instance.unmount()
}
export { createInspector } from '../../../packages/core/src/index'
