import './table.css'
import { createApp, h, shallowRef } from 'vue'
import { Sekiso, View } from '@sekiso/vue'
import { table, app } from './table'
export function mount(host, node) {
  const top = shallowRef(0)
  const instance = createApp({
    render: () => h('div', {
      class: 'viewport', onScroll: e => { top.value = e.currentTarget.scrollTop },
    }, [h(Sekiso, { app }, () => h(View, { of: table, input: { node, top: top.value } }))]),
  })
  instance.mount(host)
  return () => instance.unmount()
}
export { createInspector } from '../../../packages/core/src/index'
