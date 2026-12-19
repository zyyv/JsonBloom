<script setup lang="ts">
import type { highlight } from './highlight'
import { onMounted, onUnmounted, shallowRef, useTemplateRef, watch } from 'vue'

const props = defineProps<{ source: string, language: string }>()
const tokens = shallowRef<Awaited<ReturnType<typeof highlight>>>()

const element = useTemplateRef<HTMLElement>('element')
const visible = shallowRef(false)
let observer: IntersectionObserver | undefined
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      visible.value = true
      observer?.disconnect()
    }
  }, { rootMargin: '120px' })
  observer.observe(element.value!)
})
onUnmounted(() => observer?.disconnect())

watch(() => [props.source, props.language, visible.value] as const, async ([text, language, ready], _, cleanup) => {
  tokens.value = undefined
  if (!ready || text.length > 100_000)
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
  <code ref="element"><template v-if="tokens"><span v-for="(token, i) in tokens" :key="i" :style="{ color: token.color }">{{ token.text }}</span></template><template v-else>{{ props.source }}</template></code>
</template>
