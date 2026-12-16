import { createApp } from 'vue'
import './brand.css'

async function mount() {
  const editor = /^\/play(?:ground)?\/?$/.test(location.pathname)
  if (editor) {
    document.title = 'JsonBloom · Playground'
    await import('./style.css')
  }
  const page = editor
    ? await import('./App.vue')
    : await import('./home/Home.vue')
  createApp(page.default).mount('#app')
}
mount()
