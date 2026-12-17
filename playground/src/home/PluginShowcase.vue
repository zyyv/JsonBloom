<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom, SvgIcon } from '@jsonbloom/vue'
import { shallowRef } from 'vue'
import { plugins } from '../plugins'
import { repo } from './repo'

defineProps<{ theme: 'light' | 'dark' }>()

const builtins = [
  {
    name: 'Color',
    icon: icons.palette,
    description: 'Click a swatch to inspect a color. Open Palette to compare a whole array of shades.',
    data: {
      accent: '#a19ec2',
      surface: '#1a1a1a',
      palette: [
        '#292831',
        '#a19ec2',
        '#dc8789',
        '#bd9976',
      ],
    },
  },
  {
    name: 'URL',
    icon: icons.link,
    description: 'Follow links, open an email draft or start a call directly from a JSON string.',
    data: { website: repo, email: 'hello@example.com', phone: '+12025550123' },
  },
  {
    name: 'Timestamp',
    icon: icons.timestamp,
    description: 'Read Unix timestamps and ISO dates in UTC while keeping the original values in view.',
    data: { createdAt: 1735689600000, updatedAt: '2025-01-03T09:00:00+08:00' },
  },
  {
    name: 'Tags',
    icon: icons.tags,
    description: 'Scan short lists of labels as inline badges. Fold the array to hide the details.',
    data: {
      tags: ['Design', 'Engineering', 'Research'],
    },
  },
  {
    name: 'Chart',
    icon: icons.chart,
    description: 'Open Chart beside a numeric array to see the trend. Move across the line to inspect each value.',
    data: {
      visits: [18, 30, 21, 54, 46, 61, 82],
    },
  },
]
const custom = [
  {
    name: 'Table',
    icon: icons.table,
    description: 'Open Table to compare records with matching keys side by side. Large tables render only the rows near the viewport.',
    data: {
      plants: [
        { name: 'Fern', water: 'Weekly' },
        { name: 'Aloe', water: 'Monthly' },
      ],
    },
  },
  {
    name: 'Code',
    icon: icons.origin,
    description: 'Read highlighted source inside a string. Use Format to tidy the snippet and Origin to restore the original text.',
    data: { code: 'function double(n){return n*2}' },
  },
  {
    name: 'Icon',
    icon: icons.sparkle,
    description: 'Preview Iconify names in any field. Plain names stay visible as text.',
    data: {
      icon: 'hugeicons:paint-board',
      weather: 'i-hugeicons-moon-slow-wind',
      fallback: { icon: 'palette' },
    },
  },
  {
    name: 'Status',
    icon: icons.status,
    description: 'Give status fields a visual cue. Active and Pending get distinct colors, and other values use a neutral badge.',
    data: {
      build: { status: 'Active' },
      review: { status: 'Pending' },
    },
  },
]
const groups = [
  { title: 'Built-in', items: builtins },
  { title: 'Playground extensions', items: custom },
]
const selected = shallowRef<typeof builtins[number] | typeof custom[number]>(builtins[0])
</script>

<template>
  <section id="plugins" class="joints">
    <div class="catalog">
      <h2>Plugins</h2>
      <p>Five plugins ship with JsonBloom. The playground adds four more using the same plugin API.</p>
      <div v-for="group in groups" :key="group.title" role="group" :aria-label="group.title">
        <h3>{{ group.title }}</h3>
        <div class="choices">
          <button v-for="item in group.items" :key="item.name" :aria-pressed="selected === item" @click="selected = item">
            <SvgIcon :path="item.icon" :size="19" />{{ item.name }}
          </button>
        </div>
      </div>
    </div>
    <div class="example">
      <div aria-live="polite">
        <h3>{{ selected.name }}</h3>
        <p>{{ selected.description }}</p>
      </div>
      <JsonBloom :key="selected.name" :data="selected.data" :icon="icons" :plugins="plugins" :theme="theme" />
    </div>
  </section>
</template>

<style scoped>
#plugins { display:grid; grid-template-columns: 48% 52% }
.catalog,.example { min-width:0; padding:44px 8% }
h2 { font-size:42px; letter-spacing:-2px; margin:0 }
#plugins p { font-size:17px; margin:14px 0 24px }
.catalog h3 { font:14px var(--mono); color:var(--jb-secondary); margin:22px 0 10px }
.choices { display:grid; grid-template-columns:repeat(3,1fr); border:solid var(--jb-line); border-width:1px 0 0 1px }
#plugins .choices button {
  flex-direction:column;
  gap:8px;
  padding:15px 0;
  border:solid var(--jb-line);
  border-width:0 1px 1px 0;
  font-size:14px;
}
.choices svg { stroke-width:1.6 }
#plugins .choices [aria-pressed=true] { color:var(--jb-halo); background:var(--jb-halo-bg) }
.example { border-left:1px solid var(--jb-line) }
.example h3 { margin:0; color:var(--jb-halo); font-size:30px; letter-spacing:-1px }
.example .jb { font-size:13px; font-family:var(--mono); border:1px solid var(--jb-line); max-height:380px; --jb-surface:var(--jb-page); }
@media(max-width:900px) {
  #plugins { grid-template-columns:100% }
  .catalog,.example { padding:30px 6% }
  .example { border-left:0; border-top:1px solid var(--jb-line) }
  .example .jb { font-size:13px; padding:14px 8px 14px 25px }
  #plugins .choices button { font-size:13px }
  h2 { font-size:34px }
}
</style>
