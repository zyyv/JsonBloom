<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { icons, SuperJson, SvgIcon } from '@superjson/vue'
import { computed, defineAsyncComponent, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import { defaults } from './config'
import ConfigPanel from './ConfigPanel.vue'
import { errorLocation } from './document'
import sample from './sample.json'
import TreeTools from './TreeTools.vue'

const ReactViewer = defineAsyncComponent(() => import('./ReactViewer.vue'))
const theme = shallowRef(document.documentElement.style.colorScheme as 'light' | 'dark')
const themeLabel = computed(() => theme.value === 'dark'
  ? 'Switch to light mode'
  : 'Switch to dark mode')
function toggleTheme() {
  theme.value = theme.value === 'dark'
    ? 'light'
    : 'dark'
  document.documentElement.style.colorScheme = theme.value
  try {
    localStorage.setItem('superjson-theme', theme.value)
  }
  catch {
    // Storage may be disabled.
  }
}

const visual = shallowRef(true)
const treeVersion = shallowRef(0)
const config = shallowRef(defaults)
const tools = useTemplateRef<InstanceType<typeof TreeTools>>('tools')
const focusPath = shallowRef<number[]>()
const fileName = shallowRef('sample.json')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const preview = useTemplateRef<HTMLElement>('preview')
function selectNode(node: JsonNode) {
  tools.value?.select(node)
}
function setDepth(expandDepth: number) {
  config.value = { ...config.value, expandDepth }
  treeVersion.value++
}
const viewerConfig = computed(() => {
  const { showLineNumbers, expandDepth, tableMaxHeight, plugins } = config.value
  return {
    showLineNumbers,
    focusPath: focusPath.value,
    onSelectNode: selectNode,
    expandDepth,
    tableMaxHeight,
    plugins,
  }
})
const previewStyle = computed(() => ({
  fontFamily: config.value.fontFamily,
  fontSize: `${config.value.fontSize}px`,
}))
const origins = [location.origin]
const sampleData = {
  ...sample,
  contact: { ...sample.contact, avatar: new URL(sample.contact.avatar, location.origin).href },
  workspace: { ...sample.workspace, website: new URL(sample.workspace.website, location.origin).href, cover: new URL(sample.workspace.cover, location.origin).href },
}
const data = shallowRef<unknown>(sampleData)
const source = shallowRef(JSON.stringify(sampleData, null, 2))
const error = shallowRef('')
const pending = shallowRef(false)
let draft: unknown = sampleData
let timer: ReturnType<typeof setTimeout>
onUnmounted(() => clearTimeout(timer))
const framework = shallowRef<'Vue' | 'React'>('Vue')
function validate() {
  clearTimeout(timer)
  pending.value = false
  try {
    draft = JSON.parse(source.value)
    error.value = ''
  }
  catch (cause) {
    error.value = errorLocation(source.value, cause) || 'Check the syntax'
  }
}
function update(event: Event) {
  source.value = (event.target as HTMLTextAreaElement).value
  pending.value = true
  clearTimeout(timer)
  timer = setTimeout(validate, 180)
}
function enhance() {
  if (pending.value)
    validate()
  if (error.value)
    return
  data.value = draft
  visual.value = true
}
let reading = 0
async function load(file?: File) {
  if (!file)
    return
  const request = ++reading
  try {
    const text = await file.text()
    if (request !== reading)
      return
    fileName.value = file.name
    source.value = text
    focusPath.value = undefined
    validate()
    visual.value = false
    enhance()
  }
  catch {
    if (request === reading) {
      visual.value = false
      error.value = 'Unable to read file'
    }
  }
  finally {
    if (fileInput.value)
      fileInput.value.value = ''
  }
}
const size = computed(() => (new Blob([source.value]).size / 1024).toFixed(1))
watch([focusPath, framework, visual], ([path], _, cleanup) => {
  const host = preview.value
  if (!host || !path || !visual.value)
    return
  const observer = new MutationObserver(scroll)
  function scroll() {
    const match = host?.querySelector('[data-match="true"]')
    if (match) {
      match.scrollIntoView({ block: 'center', inline: 'nearest' })
      observer.disconnect()
    }
  }
  observer.observe(host, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-match'],
  })
  const frame = requestAnimationFrame(scroll)
  cleanup(() => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  })
}, { flush: 'post' })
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
        <SvgIcon :path="icons.braces" :size="23" />
      </div>
      <b>SuperJson</b><span class="divider">/</span> <span class="page-name">Playground</span>
      <div class="switch" aria-label="Framework">
        <button v-for="name in (['Vue', 'React'] as const)" :key="name" :aria-pressed="framework === name" @click="framework = name">
          {{ name }}
        </button>
      </div>
      <button class="theme-toggle" :title="themeLabel" :aria-label="themeLabel" @click="toggleTheme">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <g v-if="theme === 'dark'">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
          </g>
          <path v-else d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" />
        </svg>
      </button>
      <button class="copy" :aria-label="copied" :title="copied" @click="copy">
        <SvgIcon :path="copied === 'Copied' ? icons.check : icons.copy" :size="15" /><span>{{ copied }}</span>
      </button>
    </nav>
  </header>
  <main @dragover.prevent @drop.prevent="load($event.dataTransfer?.files[0])">
    <div class="toolbar">
      <h1><SvgIcon :path="icons.file" :size="23" />{{ fileName }}</h1>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="load(fileInput?.files?.[0])">
      <button class="copy" title="Open or drop a JSON file" @click="fileInput?.click()">
        Open JSON
      </button>
      <span>{{ size }} KB</span>
      <div class="switch">
        <button :aria-pressed="visual" :disabled="!!error && !pending" @click="enhance">
          <SvgIcon :path="icons.sparkle" :size="15" />Enhanced
        </button>
        <button :aria-pressed="!visual" @click="visual = false; focusPath = undefined">
          <SvgIcon :path="icons.origin" :size="17" />Raw
        </button>
      </div>
    </div>
    <div class="workspace">
      <ConfigPanel v-if="visual" v-model="config" />
      <div ref="preview" class="preview" :style="previewStyle">
        <TreeTools v-if="visual" ref="tools" :data="data" @focus="focusPath = $event" @depth="setDepth" />
        <SuperJson v-if="framework === 'Vue'" v-show="visual" :key="treeVersion" :theme="theme" v-bind="viewerConfig" :data="data" :iframe-origins="origins" />
        <ReactViewer v-else v-show="visual" :key="treeVersion" :theme="theme" :config="viewerConfig" :data="data" />
        <template v-if="!visual">
          <p v-if="error" role="alert">
            Invalid JSON. {{ error }}
          </p>
          <textarea :value="source" aria-label="Edit JSON" spellcheck="false" @input="update" />
        </template>
      </div>
    </div>
  </main>
</template>
