import './table.css'
import { createElement as h, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Sekiso, View } from '@sekiso/react'
import { table, app } from './table'
export function mount(host, node) {
  function Grid() {
    const [top, setTop] = useState(0)
    return h('div', {
      className: 'viewport', onScroll: e => setTop(e.currentTarget.scrollTop),
    }, h(Sekiso, { app }, h(View, { of: table, input: { node, top } })))
  }
  const root = createRoot(host)
  root.render(h(Grid))
  return () => root.unmount()
}
export { createInspector } from '../../../packages/core/src/index'
