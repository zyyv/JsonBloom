<script setup lang="ts">
import type { NodeProps } from './plugins'
import { View } from '@sekiso/vue'
import { colorView } from '@superjson/ui'

defineProps<NodeProps>()
</script>

<template>
  <div class="sj-palette">
    <View :of="colorView" :input="node.value as string[]" />
  </div>
</template>
