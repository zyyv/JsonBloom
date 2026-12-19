<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import type { BooleanChange } from '@jsonbloom/ui'
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom, SvgIcon } from '@jsonbloom/vue'
import { computed, defineAsyncComponent, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'
import ConfigPanel from './ConfigPanel.vue'
import CopyActions from './CopyActions.vue'
import { errorLocation } from './document'
import { examples } from './examples'
import ExportDialog from './ExportDialog.vue'
import RawEditor from './RawEditor.vue'
import { initialSession, presets, samples, settings, storageKey } from './session'
import { theme, themeLabel, toggleTheme } from './theme'
import TreeTools from './TreeTools.vue'

const ReactViewer = defineAsyncComponent(() => import('./ReactViewer.vue'))
const visual = shallowRef(true)
const treeVersion = shallowRef(0)
const session = initialSession()
const config = shallowRef(session.config)
const warning = shallowRef(session.warning)
const preset = shallowRef(session.preset.id)
const dialog = useTemplateRef<InstanceType<typeof ExportDialog>>('dialog')
const dirty = shallowRef(session.source !== undefined)
if ((session.theme === 'dark' || session.theme === 'light') && session.theme !== theme.value) {
  theme.value = session.theme
  document.documentElement.style.colorScheme = session.theme
  document.documentElement.dataset.theme = session.theme
}
watch(config, (value) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(settings(value)))
  }
  catch {}
})
const copyActions = useTemplateRef<InstanceType<typeof CopyActions>>('copyActions')
const focusPath = shallowRef<number[]>()
const fileName = shallowRef(dirty.value
  ? 'shared.json'
  : `${preset.value}.json`)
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
const source = shallowRef(session.source ?? JSON.stringify(session.preset.data, null, 2))
const data = shallowRef<unknown>(JSON.parse(source.value))
const error = shallowRef('')
const pending = shallowRef(false)
let draft = data.value
let timer: ReturnType<typeof setTimeout>
onUnmounted(() => clearTimeout(timer))
const framework = shallowRef<'Vue' | 'React'>(session.react ? 'React' : 'Vue')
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
  dirty.value = true
  draft = change.data
  data.value = draft
  source.value = JSON.stringify(draft, null, 2)
}
function update(text: string) {
  dirty.value = true
  source.value = text
  pending.value = true
  clearTimeout(timer)
  timer = setTimeout(validate, 180)
}
function format() {
  validate()
  if (!error.value)
    source.value = JSON.stringify(draft, null, 2)
}
let reading = 0
const replaceDialog = useTemplateRef<HTMLDialogElement>('replaceDialog')
const requested = shallowRef('')
function switchExample(event: Event) {
  const select = event.target as HTMLSelectElement
  requested.value = select.value
  select.value = dirty.value ? '' : preset.value
  if (dirty.value)
    replaceDialog.value?.showModal()
  else
    replaceExample()
}
function replaceExample() {
  replaceDialog.value?.close()
  const next = samples.find(item => item.id === requested.value)
  if (!next)
    return
  reading++
  preset.value = next.id
  fileName.value = `${next.id}.json`
  source.value = JSON.stringify(next.data, null, 2)
  dirty.value = false
  warning.value = ''
  focusPath.value = undefined
  validate()
  enhance()
  treeVersion.value++
  history.replaceState(null, '', `/play?example=${next.id}`)
}
function enhance() {
  if (pending.value)
    validate()
  if (error.value)
    return
  data.value = draft
  visual.value = true
}
async function load(file?: File) {
  if (!file)
    return
  const request = ++reading
  try {
    const text = await file.text()
    if (request !== reading)
      return
    dirty.value = true
    fileName.value = file.name
    source.value = text.replace(/\r\n?/g, '\n')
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
      const rect = match.getBoundingClientRect()
      const toolbarBottom = host?.querySelector('.tools')?.getBoundingClientRect().bottom ?? 0
      if (rect.top < toolbarBottom || rect.bottom > window.innerHeight || rect.left < 0 || rect.right > window.innerWidth)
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
      <a class="docs-link" href="/docs">Docs</a>
      <div class="switch" role="group" aria-label="Preview renderer and code framework">
        <span class="renderer-label">Renderer</span>
        <button v-for="name in (['Vue', 'React'] as const)" :key="name" :title="`Use the ${name} viewer and generate ${name} code`" :aria-pressed="framework === name" @click="framework = name">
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
      <select class="samples" aria-label="Examples" :value="dirty ? '' : preset" @change="switchExample">
        <option disabled value="">
          Custom JSON
        </option>
        <optgroup v-for="group in [{ name: 'Examples', items: presets }, { name: 'Plugins', items: examples }]" :key="group.name" :label="group.name">
          <option v-for="item in group.items" :key="item.id" :value="item.id">
            {{ item.name }}
          </option>
        </optgroup>
      </select>
      <button class="copy" @click="dialog?.open(false)">
        <SvgIcon :path="icons.origin" :size="16" />Get code
      </button>
      <button class="copy" @click="dialog?.open(true)">
        <SvgIcon :path="icons.link" :size="16" />Share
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
    <dialog ref="replaceDialog" class="replace" aria-labelledby="replace-title">
      <h2 id="replace-title">
        Replace current JSON?
      </h2>
      <p>Opening an example discards your current document.</p>
      <div>
        <button autofocus @click="replaceDialog?.close()">
          Cancel
        </button>
        <button class="copy" @click="replaceExample">
          Replace
        </button>
      </div>
    </dialog>
    <ExportDialog ref="dialog" :framework="framework" :source="source" :config="config" :preset="preset" :invalid="!!error || pending" />
    <p v-if="warning" role="alert">
      {{ warning }}
    </p>
    <div class="workspace">
      <ConfigPanel v-if="visual" v-model="config" />
      <div ref="preview" class="preview" :style="previewStyle">
        <CopyActions v-if="visual" ref="copyActions" />
        <TreeTools v-if="visual" :data="data" :expand-depth="config.expandDepth" @focus="focusPath = $event" @depth="setDepth" />
        <JsonBloom v-if="framework === 'Vue'" v-show="visual" :key="treeVersion" :theme="theme" v-bind="viewerConfig" :data="data" :iframe-origins="origins" @change="changed" />
        <ReactViewer v-else v-show="visual" :key="treeVersion" :theme="theme" :config="viewerConfig" :data="data" @change="changed" />
        <RawEditor v-if="!visual" :source="source" :error="error" :pending="pending" @update="update" @format="format" />
      </div>
    </div>
  </main>
</template>
