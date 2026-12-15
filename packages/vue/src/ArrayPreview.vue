<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { computed } from 'vue'
import SeriesChart from './SeriesChart.vue'
import VirtualTable from './VirtualTable.vue'

const { node } = defineProps<{ node: JsonNode }>()
const colors = computed(() => node.value as string[])
</script>

<template>
  <div class="sj-panel">
    <SeriesChart v-if="node.kind === 'chart'" :values="node.value as number[]" />
    <div v-else-if="node.kind === 'palette'" class="sj-palette">
      <span v-for="(color, i) in colors" :key="i"><i :style="{ backgroundColor: color }" />{{ color }}</span>
    </div>
    <VirtualTable v-else-if="node.kind === 'table'" :node="node" />
  </div>
</template>
