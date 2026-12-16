<script setup lang="ts">
import type { highlight } from './highlight'
import { shallowRef, watch } from 'vue'

const props = defineProps<{ source: string, language: string }>()
const tokens = shallowRef<Awaited<ReturnType<typeof highlight>>>()

watch(() => [props.source, props.language] as const, async ([text, language], _, cleanup) => {
  tokens.value = undefined
  if (text.length > 100_000)
    return
  if (!language || language === 'Code')
    return
  let active = true
  cleanup(() => {
    active = false
  })
  try {
    const { highlight } = await import('./highlight')
    const result = await highlight(text, language)
    if (active)
      tokens.value = result
  }
  catch {
    // The source stays visible if a grammar cannot load.
  }
}, { immediate: true })
</script>

<template>
  <code><template v-if="tokens"><span v-for="(token, i) in tokens" :key="i" :style="{ color: token.color }">{{ token.text }}</span></template><template v-else>{{ props.source }}</template></code>
</template>
