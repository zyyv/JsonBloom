<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

const props = defineProps<{ source: string, error: string, pending: boolean }>()
const emit = defineEmits<{ update: [source: string], format: [] }>()
const field = useTemplateRef<HTMLTextAreaElement>('field')
const lines = computed(() => props.source.split('\n'))
const position = computed(() => /Line (\d+), column (\d+)/.exec(props.error))
const top = shallowRef(0)
const left = shallowRef(0)
const height = shallowRef(22)
const start = computed(() => Math.floor(top.value / height.value))
const visible = computed(() => lines.value.slice(start.value, start.value + 110).map((line, index) => {
  const tokens = line.length > 20000
    ? [line]
    : line.split(/("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null)/gi)
  return {
    number: start.value + index + 1,
    tokens: tokens.map((text, i) => ({
      text,
      kind: i % 2 === 0
        ? 'plain'
        : text.startsWith('"')
          ? /^\s*:/.test(tokens[i + 1])
            ? 'key'
            : 'string'
          : /^[-\d]/.test(text)
            ? 'number'
            : 'literal',
    })),
  }
}))
function sync() {
  const el = field.value!
  height.value = Number.parseFloat(getComputedStyle(el).lineHeight)
  top.value = el.scrollTop
  left.value = el.scrollLeft
}
function jump() {
  if (!position.value)
    return
  const el = field.value!
  const [, row, col] = position.value
  const offset = lines.value.slice(0, +row - 1).reduce((n, line) => n + line.length + 1, +col - 1)
  el.focus()
  el.setSelectionRange(offset, offset + 1)
  sync()
  el.scrollTop = (+row - 1) * height.value - el.clientHeight / 2
  el.scrollLeft = (+col - 1) * Number.parseFloat(getComputedStyle(el).fontSize) * 0.6 - el.clientWidth / 2
}
function indent() {
  const editor = field.value!
  const { selectionStart: start, selectionEnd: end, value } = editor
  if (start === end) {
    editor.setRangeText('  ', start, end, 'end')
  }
  else {
    const lineStart = value.slice(0, start).lastIndexOf('\n') + 1
    editor.setRangeText(value.slice(lineStart, end).replace(/^(?=[\s\S])/gm, '  '), lineStart, end, 'select')
  }
  emit('update', editor.value)
}
</script>

<template>
  <div class="raw-editor">
    <div class="raw-bar">
      <span v-if="pending">Checking…</span>
      <span v-else-if="error" role="alert">Invalid JSON. {{ error }}</span>
      <span v-else>{{ lines.length.toLocaleString() }} lines</span>
      <button v-if="position" @click="jump">
        Go to error
      </button>
      <button :disabled="!!error && !pending" @click="emit('format')">
        Format JSON
      </button>
    </div>
    <div class="surface" :style="{ '--gutter': `${String(lines.length).length + 3}ch` }">
      <div class="mirror" aria-hidden="true" :style="{ transform: `translateY(${start * height - top}px)` }">
        <div v-for="line in visible" :key="line.number" :class="{ invalid: position && +position[1] === line.number }">
          <span class="num">{{ line.number }}</span><span class="clip"><span class="content" :style="{ transform: `translateX(${-left}px)` }"><span v-for="(token, i) in line.tokens" :key="i" :class="token.kind">{{ token.text }}</span></span></span>
        </div>
      </div>
      <textarea ref="field" :value="source" wrap="off" aria-label="Edit JSON" :aria-invalid="!!error" spellcheck="false" @scroll="sync" @input="emit('update', ($event.target as HTMLTextAreaElement).value)" @keydown.tab.exact.prevent="indent" />
    </div>
  </div>
</template>

<style scoped>
.raw-editor { background:var(--jb-panel); border:1px solid var(--jb-line); border-radius:12px; overflow:hidden }
.raw-editor:focus-within { border-color:var(--jb-halo) }
.raw-bar { display:flex; flex-wrap:wrap; align-items:center; padding:6px 12px; font:13px system-ui; color:var(--jb-secondary); border-bottom:1px solid var(--jb-line) }
.raw-bar span { margin-right:auto }
.raw-bar button { color:var(--jb-halo) }
.raw-bar button:hover { background:var(--jb-halo-bg) }
.surface { position:relative; height:68dvh; overflow:hidden; line-height:1.75; tab-size:2 }
.mirror { padding-top:14px; white-space:pre }
.mirror > div { display:flex; height:1lh }
.num { flex:none; width:var(--gutter); box-sizing:border-box; padding-right:1.5ch; text-align:right; color:var(--jb-secondary) }
.clip { overflow:hidden }
.content { display:inline-block }
.surface textarea { position:absolute; inset:0; width:100%; height:100%; padding:14px 0 14px var(--gutter); box-sizing:border-box; font:inherit; line-height:inherit; background:transparent; color:transparent; caret-color:var(--jb-ink); border:0; outline:none; resize:none; tab-size:inherit; white-space:pre }
textarea::selection { background:color-mix(in srgb,var(--jb-halo) 30%,transparent) }
.string { color:var(--jb-unripe) }
.number { color:var(--jb-regolith) }
.literal { color:var(--jb-constant) }
.invalid { background:var(--jb-afterglow-bg) }
@media (forced-colors:active) { .mirror { visibility:hidden } }
</style>
