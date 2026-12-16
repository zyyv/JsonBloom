<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, shallowRef, triggerRef, useTemplateRef, watch } from 'vue'
import { jsonPath, searchDocument } from './document'
import { icons } from './icons'

const { data } = defineProps<{ data: unknown }>()
const emit = defineEmits<{ depth: [value: number], focus: [path?: number[]] }>()
const query = shallowRef('')
const results = shallowRef<number[][]>([])
const current = shallowRef(0)
const searching = shallowRef(false)
const selected = shallowRef<JsonNode>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const feedback = shallowRef('')
const path = computed(() => jsonPath(selected.value?.path ?? []))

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

function step(delta: number) {
  if (results.value.length)
    current.value = (current.value + delta + results.value.length) % results.value.length
}
function select(node: JsonNode) {
  selected.value = node
  feedback.value = ''
  dialog.value?.showModal()
}
async function copy(kind: 'value' | 'key' | 'path') {
  const node = selected.value!
  try {
    const text = kind === 'path'
      ? path.value
      : kind === 'key'
        ? String(node.key)
        : JSON.stringify(node.value, null, 2)
    await navigator.clipboard.writeText(text)
    feedback.value = `Copied ${kind}`
  }
  catch {
    feedback.value = 'Copy failed'
  }
}
defineExpose({ select })
</script>

<template>
  <div class="tools">
    <input v-model="query" type="search" placeholder="Find keys or values" aria-label="Find keys or values" @keydown.enter.prevent="step($event.shiftKey ? -1 : 1)" @keydown.esc="query = ''">
    <template v-if="query">
      <span aria-live="polite">{{ results.length ? current + 1 : 0 }}/{{ results.length }}{{ searching ? '…' : '' }}</span>
      <button aria-label="Previous match" :disabled="!results.length" @click="step(-1)">
        <SvgIcon :path="icons.up" :size="16" />
      </button>
      <button aria-label="Next match" :disabled="!results.length" @click="step(1)">
        <SvgIcon :path="icons.down" :size="16" />
      </button>
    </template>
    <button @click="query = ''; emit('depth', Infinity)">
      <SvgIcon :path="icons.expand" :size="16" />Expand all
    </button>
    <button @click="query = ''; emit('depth', -1)">
      <SvgIcon :path="icons.collapse" :size="16" />Collapse all
    </button>
    <dialog ref="dialog" aria-label="Copy node" @close="selected = undefined">
      <code>{{ path }}</code>
      <div>
        <button @click="copy('value')">
          Copy value
        </button>
        <button :disabled="selected?.key == null" @click="copy('key')">
          Copy key
        </button>
        <button @click="copy('path')">
          Copy path
        </button>
        <button @click="dialog?.close()">
          Close
        </button>
      </div>
      <span role="status">{{ feedback }}</span>
    </dialog>
  </div>
</template>

<style scoped>
.tools, dialog div { display: flex; flex-wrap: wrap; align-items: center; gap: 5px }
.tools { margin-bottom: 12px; font: 14px system-ui; color: var(--jb-secondary) }
input, dialog { color: var(--jb-ink); background: var(--jb-panel); border: 1px solid var(--jb-line); border-radius: 8px }
input { flex: 1; min-width: 130px; padding: 8px 10px; font: inherit }
button { padding: 8px; color: var(--jb-halo) }
button:hover { background: var(--jb-halo-bg) }
dialog { font: inherit; max-width: min(440px, 85vw); padding: 18px }
dialog::backdrop { background: #0004 }
code { font-size: 13px; display: block; overflow-wrap: anywhere; padding: 6px 8px 14px }
[role=status] { display: block; padding: 6px 8px; min-height: 1em }
</style>
