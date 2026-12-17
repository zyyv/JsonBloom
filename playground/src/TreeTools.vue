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
const controls = useTemplateRef<HTMLElement>('controls')

async function openSearch() {
  open.value = true
  await nextTick()
  field.value?.focus({ preventScroll: true })
  field.value?.select()
  trigger.value?.scrollIntoView({ block: 'nearest' })
}
function shortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey)
    return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
    event.preventDefault()
    openSearch()
  }
}
function dismiss() {
  query.value = ''
  trigger.value?.focus({ preventScroll: true })
  open.value = false
}
function leave() {
  if (!controls.value?.matches(':focus-within'))
    open.value = false
}
function blur(event: FocusEvent) {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
    open.value = false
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
  <div class="tools" :class="{ open }" @mouseenter="open = true" @mouseleave="leave" @focusout="blur" @keydown.esc.prevent="dismiss">
    <button ref="trigger" class="trigger" aria-label="JSON tools" :aria-expanded="open" aria-keyshortcuts="Meta+f Control+f" @click="openSearch">
      <SvgIcon path="M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM14 6.5h7M17.5 3v7" :size="16" />
    </button>
    <div ref="controls" class="controls" :inert="!open">
      <div class="find">
        <SvgIcon path="M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0" :size="16" />
        <input ref="field" v-model="query" type="search" placeholder="Search" aria-label="Find keys or values" @keydown.enter.prevent="step($event.shiftKey ? -1 : 1)">
        <template v-if="query">
          <span aria-live="polite">{{ results.length ? current + 1 : 0 }}/{{ results.length }}{{ searching ? '…' : '' }}</span>
          <button aria-label="Previous match" :disabled="!results.length" @click="step(-1)">
            <SvgIcon :path="icons.up" :size="16" />
          </button>
          <button aria-label="Next match" :disabled="!results.length" @click="step(1)">
            <SvgIcon :path="icons.down" :size="16" />
          </button>
        </template>
      </div>
      <div class="actions">
        <button title="Collapse all" aria-label="Collapse all" @click="setDepth(-1)">
          <SvgIcon :path="icons.collapse" :size="16" />
        </button>
        <button title="Expand all" aria-label="Expand all" @click="setDepth(Infinity)">
          <SvgIcon :path="icons.expand" :size="16" />
        </button>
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
      </div>
    </div>
  </div>
</template>

<style scoped>
.tools, .controls, .find, .actions { display: flex; align-items: center }
.tools {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  flex-direction: row-reverse;
  width: 30px;
  max-width: calc(100% - 16px);
  overflow: clip;
  color: var(--jb-secondary);
  font: 12px system-ui;
  border-radius: 9px;
  transition: width 200ms ease, background 160ms, box-shadow 160ms;
}
.tools.open {
  width: 370px;
  background: var(--jb-panel);
  box-shadow: 0 0 0 1px var(--jb-line), 0 3px 12px #13142b14;
}
.controls {
  flex: 1;
  min-width: 0;
  visibility: hidden;
  opacity: 0;
  transition: opacity 140ms;
}
.open .controls { visibility: visible; opacity: 1 }
.find { flex: 1; min-width: 0; padding-inline: 8px 3px }
.find:focus-within > svg { color: var(--jb-halo) }
.find span { font-size: 11px; font-variant-numeric: tabular-nums; margin-right: 3px }
input, select { font: inherit; color: var(--jb-ink); background: transparent; border: 0; height: 26px }
input { flex: 1; min-width: 0; padding: 0 4px; box-shadow: none; appearance: none }
select { cursor: pointer; border-radius: 5px }
.actions { border-inline-start: 1px solid var(--jb-line); padding-inline-start: 2px }
.tools button { height: 26px; width: 26px; flex: none; justify-content: center; padding: 0 }
.tools .trigger { width: 30px; height: 30px }
button:hover, select:hover { background: var(--jb-halo-bg); color: var(--jb-halo) }
@media (max-width: 400px) {
  .controls { flex-direction: column; align-items: stretch }
  .actions { justify-content: flex-end; border: 0 }
  .tools.open { width: 265px }
  .tools { align-items: flex-start }
  .tools:not(.open) .controls { height: 30px }
}
@media (prefers-reduced-motion: reduce) {
  .tools, .controls { transition: none }
}
</style>
