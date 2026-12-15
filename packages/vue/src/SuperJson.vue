<script setup lang="ts">
import type { Preview } from '@superjson/ui'
import type { VuePlugin } from './plugins'
import type { ViewerProps } from './viewer'
import { createModel, createPreview } from '@superjson/ui'
import { computed, onUnmounted, provide, shallowRef, watch } from 'vue'
import JsonBranch from './JsonBranch.vue'
import { viewerKey } from './viewer'
import './style.css'

const props = defineProps<ViewerProps>()
const model = computed(() => createModel({ ...props }))
const preview = shallowRef<Preview>()
const { show, hide } = createPreview(() => props.iframeOrigins, (value) => {
  preview.value = value
})
provide(viewerKey, {
  props,
  plugin: node => model.value.plugin(node) as VuePlugin | undefined,
  renderer: node => model.value.renderer(node) as VuePlugin['renderer'],
  show,
  hide,
})
onUnmounted(hide)
watch(model, hide)
</script>

<template>
  <div class="sj" :class="{ 'sj-numbered': props.showLineNumbers }" @keydown.esc="hide" @scroll.capture="hide">
    <JsonBranch :model="model" />
    <Teleport to="body">
      <div v-if="preview" class="sj-preview" :style="{ left: `${preview.left}px`, top: `${preview.top}px` }">
        <img v-if="preview.image" :src="preview.node.text" alt="Image preview" referrerpolicy="no-referrer">
        <iframe v-else sandbox="" referrerpolicy="no-referrer" :src="preview.node.text" title="Link preview" tabindex="-1" />
      </div>
    </Teleport>
  </div>
</template>
