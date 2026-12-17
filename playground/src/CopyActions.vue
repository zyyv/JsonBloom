<script setup lang="ts">
import type { JsonNode } from '@jsonbloom/core'
import { icons } from '@jsonbloom/plugin-icon'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import { jsonPath } from './document'

const actions = ['value', 'key', 'path'] as const
const selection = shallowRef<{ node: JsonNode, trigger: HTMLButtonElement }>()
const group = useTemplateRef<HTMLElement>('group')
const path = computed(() => jsonPath(selection.value?.node.path ?? []))
type Action = typeof actions[number]
const feedback = shallowRef<Action | 'failed'>()
let timer: ReturnType<typeof setTimeout>
let request = 0

function toggle(node: JsonNode, trigger: HTMLButtonElement) {
  selection.value = selection.value?.trigger === trigger
    ? undefined
    : { node, trigger }
}

watch(selection, (active, _, cleanup) => {
  feedback.value = undefined
  if (!active)
    return
  const { trigger } = active
  function leave(event: Event) {
    const target = event.target as Node
    if (!trigger.contains(target) && !group.value?.contains(target))
      selection.value = undefined
  }
  function escape(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      selection.value = undefined
      trigger.focus({ preventScroll: true })
    }
  }
  trigger.setAttribute('aria-expanded', 'true')
  document.addEventListener('pointerdown', leave)
  document.addEventListener('focusin', leave)
  document.addEventListener('keydown', escape)
  cleanup(() => {
    request++
    clearTimeout(timer)
    trigger.removeAttribute('aria-expanded')
    document.removeEventListener('pointerdown', leave)
    document.removeEventListener('focusin', leave)
    document.removeEventListener('keydown', escape)
  })
})

async function copy(kind: Action) {
  const { node } = selection.value!
  const id = ++request
  clearTimeout(timer)
  feedback.value = undefined
  let result: Action | 'failed' = kind
  try {
    const text = kind === 'path'
      ? path.value
      : kind === 'key'
        ? String(node.key)
        : JSON.stringify(node.value, null, 2)
    await navigator.clipboard.writeText(text)
  }
  catch {
    result = 'failed'
  }
  if (id !== request)
    return
  feedback.value = result
  timer = setTimeout(() => feedback.value = undefined, 1500)
}
defineExpose({ toggle })
</script>

<template>
  <Teleport v-if="selection" :to="selection.trigger.parentElement">
    <span ref="group" class="node-copy" role="group" :aria-label="`Copy from ${path}`">
      <SvgIcon :path="icons.copy" :size="13" />
      <button
        v-for="kind in actions" :key="kind" type="button"
        :disabled="kind === 'key' && selection.node.key == null"
        :aria-label="`Copy ${kind}`" :title="kind === 'path' ? path : `Copy ${kind}`"
        @click="copy(kind)"
      >
        <span :class="{ hidden: feedback === kind }">{{ kind }}</span>
        <SvgIcon v-if="feedback === kind" :path="icons.check" :size="14" />
      </button>
      <span role="status">{{ feedback === 'failed' ? 'Copy failed' : '' }}</span>
    </span>
  </Teleport>
</template>

<style scoped>
.node-copy {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  vertical-align: middle;
  margin-inline-start: 4px;
  padding: 1px 3px;
  border-radius: 6px;
  background: var(--jb-halo-bg);
  color: var(--jb-halo);
  font: 500 11px/20px system-ui;
  user-select: none;
}
.node-copy > svg { margin-inline: 4px }
.node-copy button > * { grid-area: 1 / 1 }
.node-copy .hidden { visibility: hidden }
.node-copy button { display: grid; place-items: center; padding: 0 6px; border-radius: 4px; text-transform: capitalize }
.node-copy button:is(:hover, :focus-visible):enabled { background: var(--jb-panel); color: var(--jb-ink) }
[role=status]:not(:empty) { border-inline-start: 1px solid var(--jb-guide); padding-inline: 7px 4px }
@media (hover: none) {
  .node-copy button { min-height: 32px }
}
</style>
