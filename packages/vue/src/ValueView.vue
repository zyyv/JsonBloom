<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import type { Component } from 'vue'
import { computed } from 'vue'
import { useViewer } from './viewer'

const { node, itemView, literal = false } = defineProps<{ node: JsonNode, itemView?: Component, literal?: boolean }>()
const viewer = useViewer()
const valueView = computed(() => viewer.plugin(node)?.valueView)
const renderer = computed(() => viewer.renderer(node))
const text = computed(() => literal
  ? JSON.stringify(node.value)
  : node.text)
</script>

<template>
  <component :is="renderer" v-if="!literal && renderer" :node="node" />
  <component :is="itemView" v-else-if="itemView" :node="node" />
  <component :is="valueView" v-else-if="valueView" :node="node" :text="text" />
  <span v-else :class="`sj-${node.type}`">{{ text }}</span>
  <component :is="renderer" v-if="literal && renderer" :node="node" />
</template>
