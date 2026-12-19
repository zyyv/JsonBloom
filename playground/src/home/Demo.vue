<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom } from '@jsonbloom/vue'
import { shallowRef } from 'vue'
import { plugins } from '../plugins'
import { code, iconify, previews } from '../sample.json'
import CopyButton from './CopyButton.vue'
import { repo } from './repo'

defineProps<{ theme: 'light' | 'dark' }>()
const data = {
  name: 'JsonBloom',
  status: 'Active',
  active: true,
  color: '#696685',
  tags: ['Vue', 'React', 'TypeScript'],
  visitors: [24, 32, 27, 45, 54, 42, 69, 84],
  palette: [
    '#535248',
    '#696685',
    '#a19ec2',
    '#e1e1e9',
  ],
  releases: [
    { framework: 'Vue', downloads: 328, status: 'Active' },
    {
      framework: 'React',
      downloads: 214,
      status: 'Pending',
      beta: true,
    },
  ],
  ...previews,
  code,
  website: repo,
  createdAt: 1735689600000,
  iconify,
}
const raw = shallowRef(JSON.stringify(data, null, 2))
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
      <JsonBloom v-if="enhanced" :icon="icons" :plugins="plugins" :data="data" :theme="theme" show-line-numbers @change="raw = JSON.stringify($event.data, null, 2)" />
      <pre v-else tabindex="0" aria-label="Raw JSON">{{ raw }}</pre>
    </div>
  </section>
</template>
