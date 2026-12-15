<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import type { VuePlugin } from './plugins'
import type { ViewerProps } from './viewer'
import { createInspector } from '@superjson/core'
import { computed, onUnmounted, provide, shallowRef, watch } from 'vue'
import JsonBranch from './JsonBranch.vue'
import { vueBuiltins } from './plugins'
import { viewerKey } from './viewer'
import './style.css'

const props = defineProps<ViewerProps>()
const inspector = computed(() => createInspector({
  plugins: props.plugins,
  builtins: props.builtins ?? vueBuiltins,
  rules: props.rules,
  disabled: props.disabled,
}))
const root = computed(() => inspector.value(props.data))
function plugin(node: JsonNode): VuePlugin | undefined {
  return node.pluginName === undefined
    ? undefined
    : inspector.value.getPlugin(node.pluginName)
}
function renderer(node: JsonNode) {
  return props.renderers && Object.hasOwn(props.renderers, node.kind)
    ? props.renderers[node.kind]
    : plugin(node)?.renderer
}
const preview = shallowRef<{ node: JsonNode, image: boolean, left: number, top: number }>()
let timer: ReturnType<typeof setTimeout>
function hide() {
  clearTimeout(timer)
  preview.value = undefined
}
function show(node: JsonNode, event: Event, image: boolean) {
  hide()
  if (!image && !props.iframeOrigins?.includes(new URL(node.text).origin))
    return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  timer = setTimeout(() => {
    preview.value = {
      node,
      image,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 336)),
      top: rect.bottom + 222 < window.innerHeight
        ? rect.bottom + 6
        : Math.max(8, rect.top - 218),
    }
  }, 220)
}
provide(viewerKey, { props, plugin, renderer, show, hide })
onUnmounted(hide)
watch(root, hide)
</script>

<template>
  <div class="sj" :class="{ 'sj-numbered': props.showLineNumbers }" @keydown.esc="hide" @scroll.capture="hide">
    <JsonBranch :node="root" />
    <Teleport to="body">
      <div v-if="preview" class="sj-preview" :style="{ left: `${preview.left}px`, top: `${preview.top}px` }">
        <img v-if="preview.image" :src="preview.node.text" alt="Image preview" referrerpolicy="no-referrer">
        <iframe v-else sandbox="" referrerpolicy="no-referrer" :src="preview.node.text" title="Link preview" tabindex="-1" />
      </div>
    </Teleport>
  </div>
</template>
