<script setup lang="ts">
import type { NodeProps } from './plugins'
import { colorView } from '@jsonbloom/ui'
import { View } from '@sekiso/vue'

defineProps<NodeProps>()
</script>

<template>
  <div class="jb-palette">
    <View :of="colorView" :input="node.value as string[]" />
  </div>
</template>
