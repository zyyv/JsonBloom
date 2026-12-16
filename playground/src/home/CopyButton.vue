<script setup lang="ts">
import { onUnmounted, shallowRef } from 'vue'

const props = defineProps<{ text: string, label: string }>()
const feedback = shallowRef('')
let timer: ReturnType<typeof setTimeout>
async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
    feedback.value = 'Copied!'
  }
  catch {
    feedback.value = 'Copy failed'
  }
  clearTimeout(timer)
  timer = setTimeout(() => feedback.value = '', 1600)
}
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <button class="copy" :aria-label="label" :title="label" @click="copy">
    <slot />
    <svg width="17" height="17" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 5q0-2-2-2H5q-2 0-2 2v9q0 2 2 2" />
    </svg>
    <span role="status">{{ feedback }}</span>
  </button>
</template>
