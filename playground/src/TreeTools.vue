<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, nextTick, onMounted, onUnmounted, shallowRef, triggerRef, useTemplateRef, watch } from 'vue'
import { searchDocument } from './document'

const { data, expandDepth } = defineProps<{ data: unknown, expandDepth?: number }>()
const emit = defineEmits<{ depth: [value?: number], focus: [path?: number[]] }>()
const query = shallowRef('')
const results = shallowRef<number[][]>([])
const current = shallowRef(0)
const searching = shallowRef(false)
const open = shallowRef(false)
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const field = useTemplateRef<HTMLInputElement>('field')
const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform)
  ? '⌘ F'
  : 'Ctrl F'
const magnifier = 'M16.5 16.5 21 21M18.5 10.75a7.75 7.75 0 1 1-15.5 0 7.75 7.75 0 1 1 15.5 0'

async function openSearch() {
  open.value = true
  await nextTick()
  field.value?.focus({ preventScroll: true })
  field.value?.select()
  field.value?.scrollIntoView({ block: 'nearest' })
}
function shortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey)
    return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f' && !document.querySelector('dialog:modal')) {
    event.preventDefault()
    openSearch()
  }
}
async function dismiss() {
  query.value = ''
  open.value = false
  await nextTick()
  trigger.value?.focus({ preventScroll: true })
}
function navigate(event: KeyboardEvent) {
  if (event.isComposing)
    return
  if (event.key === 'Escape') {
    event.preventDefault()
    dismiss()
  }
  else if (event.key === 'Enter' && event.target === field.value) {
    event.preventDefault()
    step(event.shiftKey
      ? -1
      : 1)
  }
}
onMounted(() => window.addEventListener('keydown', shortcut))
onUnmounted(() => window.removeEventListener('keydown', shortcut))

watch([
  query,
  () => data,
], ([text], _, cleanup) => {
  results.value = []
  current.value = 0
  searching.value = !!text
  if (!text)
    return
  const iterator = searchDocument(data, text)
  const found = results.value
  let timer: ReturnType<typeof setTimeout>
  function scan() {
    while (true) {
      const { value: match, done } = iterator.next()
      if (done)
        break
      if (!match) {
        triggerRef(results)
        timer = setTimeout(scan, 0)
        return
      }
      found.push(match)
    }
    triggerRef(results)
    searching.value = false
  }
  timer = setTimeout(scan, 150)
  cleanup(() => clearTimeout(timer))
})
watch(() => results.value[current.value], match => emit('focus', match))

function setDepth(value?: number) {
  open.value = false
  query.value = ''
  emit('depth', value)
}
const depth = computed({
  get: () => expandDepth,
  set: setDepth,
})

function step(delta: number) {
  if (results.value.length)
    current.value = (current.value + delta + results.value.length) % results.value.length
}
</script>

<template>
  <div class="tools" role="group" aria-label="JSON tools">
    <div v-if="open" class="find" @keydown="navigate">
      <SvgIcon :path="magnifier" :size="17" />
      <input
        ref="field" v-model="query" type="search" placeholder="Find keys or values"
        aria-label="Find keys or values" spellcheck="false" autocomplete="off" autocapitalize="off"
      >
      <span class="count" role="status" aria-atomic="true">
        <template v-if="results.length">
          {{ current + 1 }}/{{ results.length }}{{ searching ? '…' : '' }}
        </template>
        <template v-else-if="query && !searching">
          No matches
        </template>
      </span>
      <button aria-label="Previous match" title="Previous match (Shift + Enter)" :disabled="!results.length" @mousedown.prevent @click="step(-1)">
        <SvgIcon :path="icons.up" :size="17" />
      </button>
      <button aria-label="Next match" title="Next match (Enter)" :disabled="!results.length" @mousedown.prevent @click="step(1)">
        <SvgIcon :path="icons.down" :size="17" />
      </button>
      <button aria-label="Close search" title="Close search (Esc)" @click="dismiss">
        <SvgIcon :path="icons.failed" :size="16" />
      </button>
    </div>
    <button v-else ref="trigger" class="trigger" aria-label="Find in JSON" aria-keyshortcuts="Meta+f Control+f" @click="openSearch">
      <SvgIcon :path="magnifier" :size="17" />
      <span>Find<span class="scope"> in JSON</span></span>
      <kbd>{{ shortcutLabel }}</kbd>
    </button>
    <div class="actions">
      <button title="Collapse all" aria-label="Collapse all" @click="setDepth(-1)">
        <SvgIcon :path="icons.collapse" :size="18" />
      </button>
      <button title="Expand all" aria-label="Expand all" @click="setDepth(Infinity)">
        <SvgIcon :path="icons.expand" :size="18" />
      </button>
      <div class="depth">
        <select v-model="depth" aria-label="Expand depth" title="Expand depth (0 opens the root)">
          <option :value="undefined">
            Depth auto
          </option>
          <option :value="-1">
            Collapsed
          </option>
          <option :value="Infinity">
            All levels
          </option>
          <option v-for="level in 6" :key="level" :value="level - 1">
            Depth {{ level - 1 }}
          </option>
        </select>
        <SvgIcon :path="icons.down" :size="14" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.tools, .find, .actions, .depth {
  display: flex;
  align-items: center;
}
.tools {
  position: sticky;
  top: 0;
  z-index: 2;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 6px 12px;
  padding: 9px 10px;
  color: var(--jb-secondary);
  background: var(--jb-panel);
  border: 1px solid var(--jb-line);
  border-radius: 12px 12px 0 0;
  font: 13px system-ui, sans-serif;
}
.tools button, select {
  height: 32px;
  padding: 0;
  border-radius: 6px;
  font: 500 13px system-ui, sans-serif;
  color: inherit;
}
.tools button {
  flex: none;
  width: 32px;
  justify-content: center;
}
.tools .trigger {
  width: auto;
  height: 36px;
  padding: 0 8px;
  gap: 8px;
}
kbd {
  color: var(--jb-secondary);
  font: 12px system-ui, sans-serif;
}
.find {
  flex: 1 1 310px;
  min-width: 0;
  height: 34px;
  padding: 0 1px 0 9px;
  border: 1px solid var(--jb-line);
  border-radius: 8px;
  background: var(--jb-page);
}
.find > svg { flex: none }
input {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
  height: 100%;
  color: var(--jb-ink);
  font: inherit;
  background: transparent;
  border: 0;
  outline: none;
  appearance: none;
}
input::placeholder { color: var(--jb-secondary) }
input::-webkit-search-cancel-button { display: none }
.count {
  white-space: nowrap;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  margin-right: 6px;
}
.actions { margin-left: auto }
.depth {
  position: relative;
  margin-left: 8px;
}
.depth::before {
  content: '';
  position: absolute;
  left: -4px;
  height: 16px;
  border-left: 1px solid var(--jb-line);
}
select {
  appearance: none;
  padding: 0 26px 0 9px;
  background: var(--jb-panel);
  border: 0;
  cursor: pointer;
}
.depth svg { position: absolute; right: 7px; pointer-events: none }
@container (max-width: 370px) {
  .trigger kbd { display: none }
  .tools .trigger { padding: 0 4px }
}
@container (max-width: 325px) {
  .scope { display: none }
}
@media (pointer: coarse) {
  input { font-size: 16px }
}
</style>
