<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { computed, onUnmounted } from 'vue'
import Image from '~icons/hugeicons/image-01'
import Mail from '~icons/hugeicons/mail-01'
import { useViewer } from './viewer'

const { node, literal = false } = defineProps<{ node: JsonNode, literal?: boolean }>()
const { show, hide } = useViewer()
const text = computed(() => literal
  ? JSON.stringify(node.value)
  : node.text)
onUnmounted(hide)
</script>

<template>
  <a v-if="node.kind === 'image' || node.kind === 'url'" :href="node.text" target="_blank" rel="noopener noreferrer" @mouseenter="show(node, $event)" @focus="show(node, $event)" @mouseleave="hide" @blur="hide">
    <Image v-if="node.kind === 'image'" width="14" height="14" aria-hidden="true" />{{ text }}
  </a>
  <a v-else-if="node.kind === 'email'" :href="`mailto:${encodeURIComponent(node.text)}`"><Mail width="14" height="14" aria-hidden="true" />{{ text }}</a>
  <span v-else :class="`sj-${node.type}`">
    <i v-if="node.kind === 'color'" class="sj-swatch" :style="{ backgroundColor: node.text }" />{{ text }}
  </span>
</template>
