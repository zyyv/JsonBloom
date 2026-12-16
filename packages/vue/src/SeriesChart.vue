<script setup lang="ts">
import { chartPoints } from '@jsonbloom/core'
import { computed, shallowRef, useId } from 'vue'

const { values } = defineProps<{ values: number[] }>()
const id = useId()
const points = computed(() => chartPoints(values))
const line = computed(() => points.value.map(p => `${p.x},${p.y}`).join(' '))
const active = shallowRef<number>()
const current = computed(() => points.value[active.value ?? values.length - 1] ?? points.value.at(-1)!)
function move(event: PointerEvent) {
  const rect = (event.currentTarget as SVGElement).getBoundingClientRect()
  active.value = Math.round((event.clientX - rect.left) / rect.width * (values.length - 1))
}
</script>

<template>
  <div class="jb-chart">
    <strong>{{ current.value.toLocaleString('en-US') }}</strong> <small>{{ active === undefined ? 'Latest' : `#${active + 1}` }}</small>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" @pointermove="move" @pointerleave="active = undefined">
      <defs><linearGradient :id="id" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity=".26" />
        <stop offset="1" stop-color="currentColor" stop-opacity=".02" />
      </linearGradient></defs>
      <path v-for="y in [6, 35, 65, 94]" :key="y" :d="`M0 ${y}h100`" stroke="var(--jb-line)" stroke-dasharray="4 4" vector-effect="non-scaling-stroke" />
      <polygon :points="`0,100 ${line} 100,100`" :fill="`url(#${id})`" />
      <polyline :points="line" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke" />
      <line :x1="current.x" :x2="current.x" :y1="current.y" y2="100" stroke="currentColor" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" />
    </svg>
    <div><small v-for="i in Math.min(values.length, 6)" :key="i">#{{ 1 + Math.round((i - 1) * (values.length - 1) / (Math.min(values.length, 6) - 1)) }}</small></div>
  </div>
</template>
