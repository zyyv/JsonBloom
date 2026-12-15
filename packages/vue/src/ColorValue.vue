<script setup lang="ts">
import type { ValueProps } from './plugins'
import { View } from '@sekiso/vue'
import { colorPaint } from '@superjson/core'
import { colorView, placeColorPopover } from '@superjson/ui'
import { shallowRef, useId } from 'vue'

defineProps<ValueProps>()
const id = useId()
const open = shallowRef(false)
function toggle(event: Event) {
  const panel = event.currentTarget as HTMLElement
  open.value = panel.matches(':popover-open')
  if (open.value)
    placeColorPopover(panel)
}
</script>

<template>
  <span class="sj-string">
    <button type="button" class="sj-swatch" :aria-label="`Inspect ${node.text}`" :popovertarget="id" :style="{ '--paint': colorPaint(node.text) }" />
    <span :id="id" class="sj-color-popover" popover="auto" @toggle="toggle">
      <View v-if="open" :of="colorView" :input="[node.text]" />
    </span>{{ text }}
  </span>
</template>
