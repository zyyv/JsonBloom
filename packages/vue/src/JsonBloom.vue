<script setup lang="ts">
import type { BooleanChange, Preview } from '@jsonbloom/ui'
import type { ViewerProps } from './viewer'
import { createModel, createPreview } from '@jsonbloom/ui'
import { computed, onUnmounted, provide, shallowRef, watch } from 'vue'
import JsonBranch from './JsonBranch.vue'
import { viewerKey } from './viewer'
import './style.css'

const { theme, ...props } = defineProps<ViewerProps>()
const emit = defineEmits<{ change: [change: BooleanChange] }>()
const revision = shallowRef(0)
function onChange(change: BooleanChange) {
  revision.value++
  emit('change', change)
}
const documentModel = computed(() => createModel({
  data: props.data,
  plugins: props.plugins,
  builtins: props.builtins,
  rules: props.rules,
  renderers: props.renderers,
  expandDepth: props.expandDepth,
  defaultPreview: props.defaultPreview,
}))
const model = computed(() => ({
  ...documentModel.value,
  revision: revision.value,
  props: {
    ...documentModel.value.props,
    icon: props.icon,
    tableMaxHeight: props.tableMaxHeight,
    focusPath: props.focusPath,
    onChange,
    onSelectNode: props.onSelectNode,
  },
}))
const preview = shallowRef<Preview>()
const { show, hide } = createPreview(() => props.iframeOrigins, (value) => {
  preview.value = value
})
provide(viewerKey, {
  props,
  show,
  hide,
})
onUnmounted(hide)
watch(model, hide)
</script>

<template>
  <div class="jb" :data-theme="theme" :class="{ 'jb-numbered': props.showLineNumbers }" @keydown.esc="hide" @scroll.capture="hide">
    <JsonBranch :model="model" />
    <Teleport to="body">
      <div v-if="preview" class="jb-preview" :data-theme="theme" :style="{ left: `${preview.left}px`, top: `${preview.top}px` }">
        <img v-if="preview.image" :src="preview.node.text" alt="Image preview" referrerpolicy="no-referrer">
        <iframe v-else sandbox="" referrerpolicy="no-referrer" :src="preview.node.text" title="Link preview" tabindex="-1" />
      </div>
    </Teleport>
  </div>
</template>
