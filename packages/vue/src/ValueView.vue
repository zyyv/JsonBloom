<script setup lang="ts">
import type { ValueProps } from './plugins'
import { resolveIcon } from '@superjson/ui'
import { computed } from 'vue'
import LinkValue from './LinkValue.vue'
import SvgIcon from './SvgIcon.vue'
import { useViewer } from './viewer'

const { node, text, kind } = defineProps<ValueProps & { kind: string }>()
const { props } = useViewer()
const path = computed(() => resolveIcon(props.icon, 'email'))
</script>

<template>
  <a v-if="kind === 'email'" :href="`mailto:${encodeURIComponent(node.text)}`">
    <SvgIcon v-if="path" :path="path" />{{ text }}
  </a>
  <LinkValue v-else :node="node" :text="text" :image="kind === 'image'" />
</template>
