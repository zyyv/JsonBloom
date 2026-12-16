<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import type { Model } from '@jsonbloom/ui'
import { tableOffset, viewer } from '@jsonbloom/ui'
import { View } from '@sekiso/vue'
import { computed, shallowRef } from 'vue'

const { model, node, refresh } = defineProps<{ model: Model, node: JsonNode, refresh: () => void }>()
const height = computed(() => Math.max(80, model.props.tableMaxHeight ?? 360))
const top = shallowRef(0)
function scroll(event: Event) {
  top.value = tableOffset((event.currentTarget as HTMLElement).scrollTop)
}
</script>

<template>
  <div class="jb-scroll" tabindex="0" :style="{ maxHeight: `${height}px` }" @scroll.passive="scroll">
    <View :of="viewer" :input="{ model, refresh, table: { node, top, height } }" />
  </div>
</template>
