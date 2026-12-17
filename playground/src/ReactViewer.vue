<script setup lang="ts">
import type { BooleanChange, ValueProps } from '@jsonbloom/react'
import type { ViewerConfig } from './config'
import { codeProps } from '@jsonbloom/plugin-code'
import { JsonBloom } from '@jsonbloom/react'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { code } from './plugins'

const props = defineProps<{ data: unknown, config: ViewerConfig, theme: 'light' | 'dark' }>()
const emit = defineEmits<{ change: [change: BooleanChange] }>()
function CodeValue({ node }: ValueProps) {
  return createElement('jb-code', codeProps(node))
}
const reactCode = { ...code, valueView: CodeValue }

const entries = computed(() => props.config.plugins)
const plugins = computed(() => entries.value.map(entry => entry === code
  ? reactCode
  : entry))

const host = useTemplateRef<HTMLDivElement>('host')
const iframeOrigins = [location.origin]
let root: ReturnType<typeof createRoot> | undefined
function render() {
  root?.render(createElement(JsonBloom, {
    data: props.data,
    onChange: change => emit('change', change),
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
