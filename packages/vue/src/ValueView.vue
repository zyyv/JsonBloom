<script setup lang="ts">
import type { ValueProps } from './plugins'
import { contactHref, resolveIcon } from '@jsonbloom/ui'
import { computed } from 'vue'
import LinkValue from './LinkValue.vue'
import SvgIcon from './SvgIcon.vue'
import { useViewer } from './viewer'

const { node, text, kind } = defineProps<ValueProps & { kind: string }>()
const { props } = useViewer()
const path = computed(() => resolveIcon(props.icon, kind === 'phone'
  ? 'phone'
  : 'email'))
</script>

<template>
  <a v-if="kind === 'email' || kind === 'phone'" :href="contactHref(kind, node.text)">
    <SvgIcon v-if="path" :path="path" />{{ text }}
  </a>
  <LinkValue v-else :node="node" :text="text" :image="kind === 'image'" />
</template>
