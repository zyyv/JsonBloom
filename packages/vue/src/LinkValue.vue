<script setup lang="ts">
import type { ValueProps } from './plugins'
import { resolveIcon } from '@jsonbloom/ui'
import { computed, onUnmounted } from 'vue'
import SvgIcon from './SvgIcon.vue'
import { useViewer } from './viewer'

const { node, text, image = false } = defineProps<ValueProps & { image?: boolean }>()
const { show, hide, props } = useViewer()
const path = computed(() => resolveIcon(props.icon, image ? 'image' : 'link'))
onUnmounted(hide)
</script>

<template>
  <a :href="node.text" target="_blank" rel="noopener noreferrer" @mouseenter="show(node, $event, image)" @focus="show(node, $event, image)" @mouseleave="hide" @blur="hide">
    <SvgIcon v-if="path" :path="path" />{{ text }}
  </a>
</template>
