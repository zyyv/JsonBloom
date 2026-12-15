<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import type { ViewerProps } from './viewer'
import { createInspector } from '@superjson/core'
import { computed, onUnmounted, provide, shallowRef, watch } from 'vue'
import JsonBranch from './JsonBranch.vue'
import { viewerKey } from './viewer'
import './style.css'

const props = defineProps<ViewerProps>()
const root = computed(() => createInspector(props)(props.data))
const preview = shallowRef<{ node: JsonNode, left: number, top: number }>()
let timer: ReturnType<typeof setTimeout>
function hide() {
  clearTimeout(timer)
  preview.value = undefined
}
function show(node: JsonNode, event: Event) {
  hide()
  if (node.kind === 'url' && !props.iframeOrigins?.includes(new URL(node.text).origin))
    return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  timer = setTimeout(() => {
    preview.value = {
      node,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 336)),
      top: rect.bottom + 222 < window.innerHeight
        ? rect.bottom + 6
        : Math.max(8, rect.top - 218),
    }
  }, 220)
}
provide(viewerKey, { props, show, hide })
onUnmounted(hide)
watch(root, hide)
</script>

<template>
  <div class="sj" :class="{ 'sj-numbered': props.showLineNumbers }" @keydown.esc="hide" @scroll.capture="hide">
    <JsonBranch :node="root" />
    <Teleport to="body">
      <div v-if="preview" class="sj-preview" :style="{ left: `${preview.left}px`, top: `${preview.top}px` }">
        <img v-if="preview.node.kind === 'image'" :src="preview.node.text" alt="Image preview" referrerpolicy="no-referrer">
        <iframe v-else sandbox="" referrerpolicy="no-referrer" :src="preview.node.text" title="Link preview" tabindex="-1" />
      </div>
    </Teleport>
  </div>
</template>
