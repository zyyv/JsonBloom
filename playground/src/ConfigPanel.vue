<script setup lang="ts">
import type { Config } from './config'
import { icons } from '@jsonbloom/plugin-icon'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, shallowRef } from 'vue'
import { defaults, fonts } from './config'
import { pluginGroups } from './examples'
import { plugins } from './plugins'

const config = defineModel<Config>({ required: true })
const open = shallowRef(!matchMedia('(max-width: 860px)').matches)
const names = pluginGroups.flatMap(group => group.items.map(item => item.id))
function field<K extends keyof Config>(key: K) {
  return computed({
    get: () => config.value[key],
    set: (value: Config[K]) => {
      config.value = { ...config.value, [key]: value }
    },
  })
}
const fontFamily = field('fontFamily')
const fontSize = field('fontSize')
const showLineNumbers = field('showLineNumbers')
const tableMaxHeight = field('tableMaxHeight')
const enabled = computed({
  get: () => names.filter(name => !config.value.plugins.some(entry => entry.id === name && entry.disabled)),
  set: (selected: string[]) => {
    config.value = {
      ...config.value,
      plugins: [
        ...plugins,
        ...names.filter(name => !selected.includes(name)).map(id => ({ id, disabled: true })),
      ],
    }
  },
})
</script>

<template>
  <aside class="config" aria-label="Viewer config">
    <div class="heading">
      <button class="toggle" :aria-expanded="open" aria-controls="settings" @click="open = !open">
        <SvgIcon :path="icons.settings" :size="18" />
        Config
        <SvgIcon :path="open ? icons.up : icons.down" :size="14" />
      </button>
      <button class="reset" @click="config = defaults">
        <SvgIcon :path="icons.reset" :size="15" />Reset
      </button>
    </div>
    <div v-show="open" id="settings">
      <div class="group">
        <label class="font">
          Font family
          <select v-model="fontFamily" :style="{ fontFamily }">
            <option v-for="font in fonts" :key="font.name" :value="font.family" :style="{ fontFamily: font.family }">
              {{ font.name }}
            </option>
          </select>
        </label>
        <label class="slider">
          Font size
          <span>{{ fontSize }} px</span>
          <input v-model.number="fontSize" type="range" min="10" max="24" step="1" aria-label="Font size">
        </label>
      </div>
      <div class="group">
        <label>
          Line numbers
          <input v-model="showLineNumbers" type="checkbox" role="switch">
        </label>
        <label class="slider">
          Table max height
          <span>{{ config.tableMaxHeight }} px</span>
          <input v-model.number="tableMaxHeight" type="range" min="80" max="800" step="20" :disabled="!enabled.includes('table')">
        </label>
      </div>
      <div v-for="group in pluginGroups" :key="group.title" class="group" role="group" :aria-label="group.title">
        <h2>{{ group.title }} <span>{{ group.items.filter(item => enabled.includes(item.id)).length }} / {{ group.items.length }}</span></h2>
        <div class="plugins">
          <label v-for="item in group.items" :key="item.id" :title="item.description">
            <input v-model="enabled" type="checkbox" :value="item.id" :aria-label="item.id">
            {{ item.name }}
          </label>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.config {
  position: sticky;
  top: 16px;
  max-height: calc(100dvh - 32px);
  overflow: auto;
  flex: 0 0 288px;
  background: var(--jb-panel);
  border: 1px solid var(--jb-line);
  border-radius: 12px;
  color: var(--jb-ink);
  accent-color: var(--jb-halo);
}
.heading, label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.heading {
  padding: 10px 12px 10px 18px;
}
.toggle {
  padding-left: 0;
  font-weight: 630;
}
.toggle svg, .reset, .slider span {
  color: var(--jb-halo);
}
.reset {
  padding: 6px 9px;
}
.reset:hover {
  background: var(--jb-halo-bg);
}
.group {
  padding: 16px 18px;
  border-top: 1px solid var(--jb-line);
  display: grid;
  gap: 12px;
}
label, input, select {
  cursor: pointer;
}
input {
  margin: 0;
}
select {
  padding: 5px 8px;
  width: 78px;
  border: 1px solid var(--jb-line);
  border-radius: 6px;
  background: var(--jb-panel);
  font: inherit;
  color: inherit;
}
.font {
  display: grid;
}
.font select {
  width: 100%;
  padding: 8px 10px;
  font-size: 14px;
}
.font select:hover, .font select:focus-visible {
  border-color: var(--jb-halo);
}
@supports (appearance: base-select) {
  .font select, .font select::picker(select) {
    appearance: base-select;
  }
  .font select::picker(select) {
    margin-block: 4px;
    padding: 4px;
    background: var(--jb-panel);
    color: var(--jb-ink);
    border: 1px solid var(--jb-line);
    border-radius: 9px;
    box-shadow: 0 6px 20px #0002;
  }
  .font select::picker-icon {
    color: var(--jb-secondary);
  }
  .font option {
    padding: 9px 8px;
    border-radius: 5px;
    cursor: pointer;
  }
  .font option::after {
    content: 'Aa 01';
    margin-left: auto;
    color: var(--jb-secondary);
  }
  .font option:hover, .font option:focus-visible {
    background: var(--jb-raised);
  }
  .font option:checked {
    color: var(--jb-halo);
    background: var(--jb-halo-bg);
  }
}
[role=switch] {
  appearance: none;
  width: 32px;
  height: 18px;
  padding: 3px;
  border-radius: 10px;
  background: var(--jb-track);
}
[role=switch]::before {
  content: '';
  display: block;
  background: var(--jb-panel);
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
[role=switch]:checked {
  background: var(--jb-halo);
}
[role=switch]:checked::before {
  transform: translateX(14px);
}
.slider {
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}
.slider input {
  width: 100%;
}
h2 {
  margin: 0;
  font-size: 14px;
}
.plugins {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 8px;
}
.plugins label {
  justify-content: start;
  padding-block: 5px;
  font-size: 13px;
}
.plugins label:hover { color: var(--jb-halo) }
.plugins label:has(:not(:checked)) { color: var(--jb-secondary) }
h2 span {
  float: right;
  font: 12px/1.6 var(--mono);
  color: var(--jb-secondary);
}
.plugins input {
  width: 15px;
  height: 15px;
}
@media (max-width: 860px) {
  .config {
    position: static;
    max-height: none;
  }
}
</style>
