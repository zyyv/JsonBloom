<script setup lang="ts">
import { iconPlugin, icons } from '@jsonbloom/plugin-icon'
import { JsonBloom } from '@jsonbloom/vue'
import { shallowRef } from 'vue'
import { iconify } from '../sample.json'
import CopyButton from './CopyButton.vue'
import { repo } from './repo'

defineProps<{ theme: 'light' | 'dark' }>()
const plugins = [
  iconPlugin(),
]
const data = {
  name: 'JsonBloom',
  color: '#696685',
  iconify,
  tags: ['Vue', 'React', 'TypeScript'],
  website: repo,
  active: true,
  visitors: [24, 32, 27, 45, 54, 42, 69, 84],
  palette: [
    '#535248',
    '#696685',
    '#a19ec2',
    '#e1e1e9',
  ],
  releases: [
    { version: '0.0.1', framework: 'Vue', license: 'MIT' },
    { version: '0.0.1', framework: 'React', license: 'MIT' },
  ],
}
const raw = JSON.stringify(data, null, 2)
const enhanced = shallowRef(true)
</script>

<template>
  <section id="demo" aria-label="Interactive example">
    <div class="bar">
      <strong><span>{ }</span> example.json</strong>
      <div class="options">
        <button :aria-pressed="!enhanced" @click="enhanced = false">
          Raw
        </button>
        <button :aria-pressed="enhanced" @click="enhanced = true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3Q11 12 20 13Q11 14 10 23Q9 14 0 13Q9 12 10 3M19 0Q20 5 24 5Q20 6 19 10Q18 6 14 5Q18 5 19 0" /></svg>
          Enhanced
        </button>
      </div>
      <CopyButton :text="raw" label="Copy JSON" />
    </div>
    <div class="sample">
      <JsonBloom v-if="enhanced" :icon="icons" :plugins="plugins" :data="data" :theme="theme" :expand-depth="2" show-line-numbers />
      <pre v-else>{{ raw }}</pre>
    </div>
  </section>
</template>
