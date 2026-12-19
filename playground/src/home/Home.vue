<script setup lang="ts">
import { HighlightedCode } from '@jsonbloom/plugin-code'
import { icons } from '@jsonbloom/plugin-icon'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, shallowRef } from 'vue'
import { defaults } from '../config'
import { generate } from '../generate'
import { theme, themeLabel, toggleTheme } from '../theme'
import CopyButton from './CopyButton.vue'
import Demo from './Demo.vue'
import JsonTransition from './JsonTransition.vue'
import PluginShowcase from './PluginShowcase.vue'
import { repo } from './repo'
import './home.css'

const framework = shallowRef('Vue')
const complete = shallowRef(false)
const setup = computed(() => generate(framework.value, defaults, theme.value))
const pkg = computed(() => `@jsonbloom/${framework.value.toLowerCase()}`)
const command = computed(() => `npm i ${pkg.value}`)
const snippet = computed(() => {
  if (complete.value)
    return setup.value.snippet
  const imports = `import { JsonBloom } from '${pkg.value}'
import '${pkg.value}/style.css'

const data = {
  color: '#696685',
  tags: ['Vue', 'React'],
}`
  return framework.value === 'Vue'
    ? `<script setup>
${imports}
<\/script>

<template>
  <JsonBloom :data="data" />
</template>`
    : `${imports}

export function Inspector() {
  return <JsonBloom data={data} />
}`
})
</script>

<template>
  <div class="site">
    <header>
      <a class="brand" href="/"><span class="bloom-mark" aria-hidden="true" />JsonBloom</a>
      <nav aria-label="Main">
        <a class="docs" href="/docs">Docs</a>
        <a href="#plugins">Plugins</a>
        <a href="#start">Quick start</a>
        <button class="mode" :title="themeLabel" :aria-label="themeLabel" @click="toggleTheme">
          <SvgIcon :path="theme === 'dark' ? icons.sun : icons.moon" :size="21" />
        </button>
        <a class="play" href="/play"><SvgIcon :path="icons.play" :size="18" />Play</a>
      </nav>
    </header>
    <main>
      <section class="hero joints">
        <div class="intro">
          <h1>JSON in<br><em>full bloom.</em></h1>
          <p>An interactive JSON viewer for Vue and React. Explore tables, plot arrays and decode strings right inside your data.</p>
          <div class="actions">
            <a class="try" href="/play"><SvgIcon :path="icons.play" :size="17" />Playground</a>
            <CopyButton :text="command" label="Copy install command">
              <code><span>$</span> {{ command }}</code>
            </CopyButton>
          </div>
        </div>
        <JsonTransition />
      </section>
      <div class="hatch joints" />
      <Demo :theme="theme" />
      <div class="hatch joints" />
      <PluginShowcase :theme="theme" />
      <div class="hatch joints" />
      <section id="start" class="joints">
        <div>
          <h2>Quick start</h2>
          <p>Choose your framework and pass a parsed JSON object to the viewer.</p>
          <div class="options">
            <button v-for="name in ['Vue', 'React']" :key="name" :aria-pressed="framework === name" @click="framework = name">
              {{ name }}
            </button>
          </div>
          <label class="complete"><input v-model="complete" type="checkbox"> Include playground plugins</label>
          <CopyButton :text="complete ? setup.command : command" label="Copy package command">
            {{ complete ? 'Copy install command' : command }}
          </CopyButton>
        </div>
        <div class="source">
          <div class="source-bar">
            <span><SvgIcon :path="icons.file" :size="17" />{{ framework === 'Vue' ? (complete ? 'Inspector.vue' : 'App.vue') : 'Inspector.tsx' }}</span>
            <CopyButton :key="framework" :text="snippet" label="Copy example">
              Copy
            </CopyButton>
          </div>
          <div class="source-body">
            <span class="gutter" aria-hidden="true">{{ snippet.split('\n').map((_, i) => i + 1).join('\n') }}</span>
            <pre :key="framework" tabindex="0" :aria-label="`${framework} example`"><HighlightedCode :source="snippet" :language="framework === 'Vue' ? 'vue' : 'tsx'" /></pre>
          </div>
        </div>
      </section>
    </main>
    <footer class="joints">
      <a href="/">JsonBloom ↑</a>
      <a :href="`${repo}/blob/HEAD/LICENSE`">MIT License ↗</a>
      <a class="git" :href="repo" aria-label="GitHub">
        <svg width="21" height="21" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.48-2.7-.95-2.7-.95-.36-.93-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.22.83 1.22.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.88.31-1.59.82-2.15-.08-.2-.35-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.43 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.75-3.66 3.95.29.25.54.74.54 1.5v2.19c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
      </a>
    </footer>
  </div>
</template>
