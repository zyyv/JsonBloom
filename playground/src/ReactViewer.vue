<script setup lang="ts">
import type { ViewerConfig } from './config'
import { SuperJson } from '@superjson/react'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

const props = defineProps<{ data: unknown, config: ViewerConfig, theme: 'light' | 'dark' }>()
const host = useTemplateRef<HTMLDivElement>('host')
const iframeOrigins = [location.origin]
let root: ReturnType<typeof createRoot> | undefined
function render() {
  root?.render(createElement(SuperJson, {
    data: props.data,
    theme: props.theme,
    iframeOrigins,
    ...props.config,
  }))
}
onMounted(() => {
  root = createRoot(host.value!)
  render()
})
watch([
  () => props.data,
  () => props.config,
  () => props.theme,
], render)
onBeforeUnmount(() => root?.unmount())
</script>

<template>
  <div ref="host" class="react-host" />
</template>
