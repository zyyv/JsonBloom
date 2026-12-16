import * as R from '@sekiso/react'
import * as V from '@sekiso/vue'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { createApp, h, shallowRef } from 'vue'
import { app, inspect, viewer } from './shared'
import './style.css'

const editor = document.querySelector('textarea')!
const status = document.querySelector('output')!
const initial = editor.value
const node = shallowRef(inspect(JSON.parse(initial)))
createApp({
  render: () => h(V.Sekiso, { app }, () => h(V.View<typeof viewer.primitive, typeof node.value, typeof viewer.uses>, { of: viewer, input: node.value })),
}).mount('#vue')
const root = createRoot(document.querySelector('#react')!)
function update() {
  try {
    node.value = inspect(JSON.parse(editor.value))
  }
  catch {
    status.textContent = 'JSON 格式有误，保留上次结果'
    return
  }
  root.render(createElement(R.Sekiso, { app }, createElement(
    R.View<typeof viewer.primitive, typeof node.value, typeof viewer.uses>,
    { of: viewer, input: node.value },
  )))
  status.textContent = '已同步'
}
editor.oninput = update
document.querySelector('button')!.onclick = () => {
  editor.value = initial
  update()
}
update()
