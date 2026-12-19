<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import type { BooleanChange } from '@jsonbloom/ui'
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom, SvgIcon } from '@jsonbloom/vue'
import { computed, defineAsyncComponent, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import { defaults } from './config'
import ConfigPanel from './ConfigPanel.vue'
import CopyActions from './CopyActions.vue'
import { errorLocation } from './document'
import { examples } from './examples'
import sample from './sample.json'
import { theme, themeLabel, toggleTheme } from './theme'
import TreeTools from './TreeTools.vue'

const ReactViewer = defineAsyncComponent(() => import('./ReactViewer.vue'))
const visual = shallowRef(true)
const treeVersion = shallowRef(0)
const config = shallowRef(defaults)
const copyActions = useTemplateRef<InstanceType<typeof CopyActions>>('copyActions')
const focusPath = shallowRef<number[]>()
const exampleId = new URLSearchParams(location.search).get('example')
const example = examples.find(item => item.id === exampleId)
const fileName = shallowRef(example
  ? `${example.id}.json`
  : 'sample.json')
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const preview = useTemplateRef<HTMLElement>('preview')
function selectNode(node: JsonNode, trigger: HTMLButtonElement) {
  copyActions.value?.toggle(node, trigger)
}
function setDepth(expandDepth?: number) {
  config.value = { ...config.value, expandDepth }
  treeVersion.value++
}
const viewerConfig = computed(() => {
  const { showLineNumbers, expandDepth, tableMaxHeight, plugins } = config.value
  return {
    icon: icons,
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
const sampleData = example?.data ?? {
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
function changed(change: BooleanChange) {
  draft = change.data
  data.value = draft
  source.value = JSON.stringify(draft, null, 2)
}
function update(event: Event) {
  source.value = (event.target as HTMLTextAreaElement).value
  pending.value = true
  clearTimeout(timer)
  timer = setTimeout(validate, 180)
}
function indent(event: KeyboardEvent) {
  const editor = event.currentTarget as HTMLTextAreaElement
  const { selectionStart: start, selectionEnd: end, value } = editor
  if (start === end) {
    editor.setRangeText('  ', start, end, 'end')
  }
  else {
    const lineStart = value.slice(0, start).lastIndexOf('\n') + 1
    const block = value.slice(lineStart, end).replace(/^(?=[\s\S])/gm, '  ')
    editor.setRangeText(block, lineStart, end, 'select')
  }
  update(event)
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
      <a class="logo" href="/" aria-label="JsonBloom home"><span class="bloom-mark" aria-hidden="true" /><b>JsonBloom</b></a>
      <span class="divider">/</span> <span class="page-name">Playground</span>
      <div class="switch" aria-label="Framework">
        <button v-for="name in (['Vue', 'React'] as const)" :key="name" :aria-pressed="framework === name" @click="framework = name">
          {{ name }}
        </button>
      </div>
      <button class="theme-toggle" :title="themeLabel" :aria-label="themeLabel" @click="toggleTheme">
        <SvgIcon :path="theme === 'dark' ? icons.sun : icons.moon" :size="19" />
      </button>
      <button class="copy" :aria-label="copied" :title="copied" @click="copy">
        <SvgIcon :path="copied === 'Copied' ? icons.check : icons.copy" :size="17" /><span>{{ copied }}</span>
      </button>
    </nav>
  </header>
  <main @dragover.prevent @drop.prevent="load($event.dataTransfer?.files[0])">
    <div class="toolbar">
      <h1 :title="fileName">
        <SvgIcon :path="icons.file" :size="19" /><span>{{ fileName }}</span>
      </h1>
      <span class="size">{{ size }} KB</span>
      <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="load(fileInput?.files?.[0])">
      <button class="copy" title="Open or drop a JSON file" @click="fileInput?.click()">
        <SvgIcon :path="icons.folder" :size="17" />Open JSON
      </button>
      <div class="switch">
        <button :aria-pressed="visual" :disabled="!!error && !pending" @click="enhance">
          <SvgIcon :path="icons.sparkle" :size="17" />Enhanced
        </button>
        <button :aria-pressed="!visual" @click="visual = false; focusPath = undefined">
          <SvgIcon :path="icons.origin" :size="17" />Raw
        </button>
      </div>
    </div>
    <div class="workspace">
      <ConfigPanel v-if="visual" v-model="config" />
      <div ref="preview" class="preview" :style="previewStyle">
        <CopyActions v-if="visual" ref="copyActions" />
        <TreeTools v-if="visual" :data="data" :expand-depth="config.expandDepth" @focus="focusPath = $event" @depth="setDepth" />
        <JsonBloom v-if="framework === 'Vue'" v-show="visual" :key="treeVersion" :theme="theme" v-bind="viewerConfig" :data="data" :iframe-origins="origins" @change="changed" />
        <ReactViewer v-else v-show="visual" :key="treeVersion" :theme="theme" :config="viewerConfig" :data="data" @change="changed" />
        <template v-if="!visual">
          <p v-if="error" role="alert">
            Invalid JSON. {{ error }}
          </p>
          <textarea :value="source" aria-label="Edit JSON" spellcheck="false" @input="update" @keydown.tab.exact.prevent="indent" />
        </template>
      </div>
    </div>
  </main>
</template>
