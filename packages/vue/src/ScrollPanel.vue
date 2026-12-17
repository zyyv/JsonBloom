<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import type { Model, ScrollPanel } from '@jsonbloom/ui'
import { viewer } from '@jsonbloom/ui'
import { View } from '@sekiso/vue'
import { computed, shallowRef } from 'vue'

const { model, node, refresh, panel } = defineProps<{ model: Model, panel: ScrollPanel, node: JsonNode, refresh: () => void }>()
const height = computed(() => panel.height(model.props))
const top = shallowRef(0)
function scroll(event: Event) {
  top.value = panel.offset((event.currentTarget as HTMLElement).scrollTop)
}
</script>

<template>
  <div class="jb-scroll" tabindex="0" :style="{ maxHeight: `${height}px` }" @scroll.passive="scroll">
    <View :of="viewer" :input="{ model, refresh, viewport: { panel, node, top, height } }" />
  </div>
</template>
