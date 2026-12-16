<script setup lang="ts">
import { SvgIcon } from '@jsonbloom/vue'
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { icons } from '../icons'
import { codeParser, formatCode } from './format'
import HighlightedCode from './HighlightedCode.vue'

const { source, language } = defineProps<{ source: string, language: string }>()
const parser = computed(() => codeParser(source, language))
const formatted = shallowRef<string>()
const status = shallowRef<'pending' | 'failed' | 'visible'>()
const copyStatus = shallowRef<'check' | 'failed' | 'copy'>('copy')
const content = computed(() => status.value === 'visible'
  ? formatted.value!
  : source)
const action = computed(() => status.value === 'visible'
  ? 'origin'
  : 'format')
const title = computed(() => {
  switch (status.value) {
    case 'visible': return 'Origin'
    case 'pending': return 'Formatting…'
    case 'failed': return 'Format failed. Retry'
    default: return 'Format'
  }
})
const labels = { check: 'Copied', failed: 'Copy failed', copy: 'Copy' }
let timer: ReturnType<typeof setTimeout>
let request = 0
onUnmounted(() => {
  request++
  clearTimeout(timer)
})

watch(content, () => {
  request++
  copyStatus.value = 'copy'
}, { immediate: true })

async function toggleFormat() {
  if (!parser.value || status.value === 'pending')
    return
  if (formatted.value !== undefined) {
    status.value = status.value === 'visible'
      ? undefined
      : 'visible'
    return
  }
  status.value = 'pending'
  try {
    formatted.value = await formatCode(source, parser.value)
    status.value = 'visible'
  }
  catch {
    status.value = 'failed'
  }
}

async function copy() {
  const id = ++request
  clearTimeout(timer)
  let success = false
  try {
    await navigator.clipboard.writeText(content.value)
    success = true
  }
  catch {
    // Clipboard access may be blocked.
  }
  if (id !== request)
    return
  copyStatus.value = success ? 'check' : 'failed'
  timer = setTimeout(() => {
    copyStatus.value = 'copy'
  }, 1600)
}
</script>

<template>
  <div class="jb-actions">
    <button v-if="parser" type="button" :class="`jb-${action}`" :title="title" :aria-label="title" @click="toggleFormat">
      <SvgIcon :path="icons[status === 'failed' ? 'failed' : action]" />
    </button>
    <button type="button" :class="`jb-${copyStatus}`" :title="labels[copyStatus]" :aria-label="labels[copyStatus]" @click="copy">
      <SvgIcon :path="icons[copyStatus]" />
    </button>
  </div>
  <pre class="jb-pre"><HighlightedCode :source="content" :language="language" /></pre>
</template>
