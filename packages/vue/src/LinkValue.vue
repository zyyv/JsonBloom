<script setup lang="ts">
import type { ValueProps } from './plugins'
import { onUnmounted } from 'vue'
import Image from '~icons/hugeicons/image-01'
import { useViewer } from './viewer'

const { node, text, image = false } = defineProps<ValueProps & { image?: boolean }>()
const { show, hide } = useViewer()
onUnmounted(hide)
</script>

<template>
  <a :href="node.text" target="_blank" rel="noopener noreferrer" @mouseenter="show(node, $event, image)" @focus="show(node, $event, image)" @mouseleave="hide" @blur="hide">
    <Image v-if="image" width="14" height="14" aria-hidden="true" />{{ text }}
  </a>
</template>
