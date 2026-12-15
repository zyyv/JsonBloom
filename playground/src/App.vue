<script setup lang="ts">
import { SuperJson, SvgIcon } from '@superjson/vue'
import { computed, defineAsyncComponent, shallowRef } from 'vue'
import { plugins } from './plugins'
import sample from './sample.json'

const ReactViewer = defineAsyncComponent(() => import('./ReactViewer.vue'))
const glyph = {
  braces: 'M9 3H7q-2 0-2 2v4q0 3-3 3 3 0 3 3v4q0 2 2 2h2M15 3h2q2 0 2 2v4q0 3 3 3-3 0-3 3v4q0 2-2 2h-2',
  file: 'M14 2H6a2 2 0 0 0-2 2v16q0 2 2 2h12q2 0 2-2V8ZM14 2v6h6M10 11q-1 0-1 1v1q0 1-1 1 1 0 1 1v1q0 1 1 1M14 11q1 0 1 1v1q0 1 1 1-1 0-1 1v1q0 1-1 1',
  check: 'M4 12l5 5L20 6',
  copy: 'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1',
  sparkle: 'M10 3q1 9 9 10-8 1-9 9-1-8-8-9 7-1 8-10ZM19 2v6M16 5h6',
  code: 'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
}
const origins = [location.origin]
const sampleData = {
  ...sample,
  contact: { ...sample.contact, avatar: new URL(sample.contact.avatar, location.origin).href },
  workspace: { ...sample.workspace, website: new URL(sample.workspace.website, location.origin).href, cover: new URL(sample.workspace.cover, location.origin).href },
}
const data = shallowRef<unknown>(sampleData)
const source = shallowRef(JSON.stringify(sampleData, null, 2))
const error = shallowRef(false)
const framework = shallowRef<'Vue' | 'React'>('Vue')
function update() {
  try {
    data.value = JSON.parse(source.value)
    error.value = false
  }
  catch {
    error.value = true
  }
}
const size = computed(() => (new Blob([source.value]).size / 1024).toFixed(1))
const visual = shallowRef(true)
const copied = shallowRef('Copy JSON')
async function copy() {
  try {
    await navigator.clipboard.writeText(source.value)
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
        <SvgIcon :path="glyph.braces" :size="23" />
      </div>
      <b>SuperJson</b><span class="divider">/</span> Playground
      <div class="switch" aria-label="Framework">
        <button v-for="name in (['Vue', 'React'] as const)" :key="name" :aria-pressed="framework === name" @click="framework = name">
          {{ name }}
        </button>
      </div>
      <button class="copy" @click="copy">
        <SvgIcon :path="copied === 'Copied' ? glyph.check : glyph.copy" :size="15" />{{ copied }}
      </button>
    </nav>
  </header>
  <main>
    <div class="toolbar">
      <h1><SvgIcon :path="glyph.file" :size="23" />sample.json</h1>
      <span>{{ size }} KB</span>
      <div class="switch">
        <button :aria-pressed="visual" :disabled="error" @click="visual = true">
          <SvgIcon :path="glyph.sparkle" :size="15" />Enhanced
        </button>
        <button :aria-pressed="!visual" @click="visual = false">
          <SvgIcon :path="glyph.code" :size="17" />Raw
        </button>
      </div>
    </div>
    <SuperJson v-if="framework === 'Vue'" v-show="visual" show-line-numbers :table-max-height="360" :data="data" :plugins="plugins" :iframe-origins="origins" />
    <ReactViewer v-else v-show="visual" :data="data" />
    <template v-if="!visual">
      <p v-if="error" role="alert">
        Invalid JSON. Fix the syntax to preview your changes.
      </p>
      <textarea v-model="source" aria-label="Edit JSON" spellcheck="false" @input="update" />
    </template>
  </main>
</template>
