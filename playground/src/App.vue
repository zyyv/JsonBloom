<script setup lang="ts">
import { SuperJson } from '@superjson/vue'
import { h, shallowRef } from 'vue'
import Braces from '~icons/hugeicons/braces'
import CodeXml from '~icons/hugeicons/code-xml'
import Copy from '~icons/hugeicons/copy-01'
import FileJson from '~icons/hugeicons/file-braces'
import Sparkles from '~icons/hugeicons/sparkles'
import Check from '~icons/hugeicons/tick-02'
import sample from './sample.json'

const locationOrigin = location.origin
const data = {
  ...sample,
  contact: { ...sample.contact, avatar: new URL(sample.contact.avatar, location.origin).href },
  workspace: { ...sample.workspace, website: new URL(sample.workspace.website, location.origin).href, cover: new URL(sample.workspace.cover, location.origin).href },
}
const source = JSON.stringify(data, null, 2)
const size = (new Blob([source]).size / 1024).toFixed(1)
const visual = shallowRef(true)
const copied = shallowRef('Copy JSON')
const plugins = [
  {
    name: 'status',
    detect: ({ key }: { key: unknown }) => key === 'status',
  },
]
const renderers = {
  status: ({ node }: { node: { text: string } }) => h('span', {
    class: ['status', node.text],
  }, node.text),
}
async function copy() {
  try {
    await navigator.clipboard.writeText(source)
    copied.value = 'Copied'
  }
  catch {
    copied.value = 'Copy failed'
  }
  setTimeout(() => copied.value = 'Copy JSON', 1800)
}
</script>

<template>
  <header>
    <nav>
      <div class="logo">
        <Braces width="23" height="23" aria-hidden="true" />
      </div>
      <b>SuperJson</b><span class="divider">/</span> Playground
      <button class="copy" @click="copy">
        <component :is="copied === 'Copied' ? Check : Copy" width="15" height="15" aria-hidden="true" />{{ copied }}
      </button>
    </nav>
  </header>
  <main>
    <div class="toolbar">
      <h1><FileJson width="23" height="23" aria-hidden="true" />sample.json</h1>
      <span>{{ size }} KB</span>
      <div class="switch">
        <button :aria-pressed="visual" @click="visual = true">
          <Sparkles width="15" height="15" aria-hidden="true" />Enhanced
        </button>
        <button :aria-pressed="!visual" @click="visual = false">
          <CodeXml width="17" height="17" aria-hidden="true" />Raw
        </button>
      </div>
    </div>
    <SuperJson v-show="visual" show-line-numbers :table-max-height="360" :data="data" :plugins="plugins" :renderers="renderers" :iframe-origins="[locationOrigin]" />
    <pre v-if="!visual">{{ source }}</pre>
  </main>
</template>
