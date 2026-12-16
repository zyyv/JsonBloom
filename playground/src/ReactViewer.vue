<script setup lang="ts">
import type { ValueProps } from '@superjson/react'
import type { ViewerConfig } from './config'
import { SuperJson } from '@superjson/react'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { codePlugin, codeProps } from './plugins'

const props = defineProps<{ data: unknown, config: ViewerConfig, theme: 'light' | 'dark' }>()
function CodeValue({ node }: ValueProps) {
  return createElement('sj-code', codeProps(node))
}
const reactCode = { ...codePlugin, valueView: CodeValue }

const entries = computed(() => props.config.plugins)
const plugins = computed(() => entries.value.map(entry => entry === codePlugin
  ? reactCode
  : entry))

const host = useTemplateRef<HTMLDivElement>('host')
const iframeOrigins = [location.origin]
let root: ReturnType<typeof createRoot> | undefined
function render() {
  root?.render(createElement(SuperJson, {
    data: props.data,
    theme: props.theme,
    iframeOrigins,
    ...props.config,
    plugins: plugins.value,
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
