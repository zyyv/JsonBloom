<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { computed } from 'vue'

const { node } = defineProps<{ node: JsonNode }>()
const colors = computed(() => node.value as string[])
</script>

<template>
  <div class="sj-palette">
    <span v-for="(color, i) in colors" :key="i"><i :style="{ backgroundColor: color }" />{{ color }}</span>
  </div>
</template>
