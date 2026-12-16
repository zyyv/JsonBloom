<script setup lang="ts">
import type { ValueProps } from './plugins'
import { colorPaint } from '@jsonbloom/core'
import { colorView, placeColorPopover } from '@jsonbloom/ui'
import { View } from '@sekiso/vue'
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
  <span class="jb-string">
    <button type="button" class="jb-swatch" :aria-label="`Inspect ${node.text}`" :popovertarget="id" :style="{ '--paint': colorPaint(node.text) }" />
    <span :id="id" class="jb-color-popover" popover="auto" @toggle="toggle">
      <View v-if="open" :of="colorView" :input="[node.text]" />
    </span>{{ text }}
  </span>
</template>
