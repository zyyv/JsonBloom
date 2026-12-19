<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { SvgIcon } from '@jsonbloom/vue'
import { computed, shallowRef } from 'vue'
import { examples } from './examples'
import { factories } from './generate'
import { repo } from './home/repo'
import { theme, themeLabel, toggleTheme } from './theme'
import './home/home.css'

const query = shallowRef('')
const options = [
  ['data', 'unknown', 'Pass parsed JSON. Replace the object to reset the tree.'],
  ['plugins', 'PluginEntry[]', 'Register plugins in order or disable a plugin by ID.'],
  ['theme', 'light | dark', 'Override the system color scheme.'],
  ['showLineNumbers', 'boolean', 'Show a gutter beside the tree. Off by default.'],
  ['expandDepth', 'number', 'Use -1 to collapse, 0 to open the root, or Infinity to expand.'],
  ['defaultPreview', 'boolean', 'Open preview panels on direct children of the root. Off by default.'],
  ['tableMaxHeight', 'number', 'Maximum table height in pixels. Defaults to 360.'],
  ['iframeOrigins', 'string[]', 'Allow exact trusted origins for sandboxed link previews. Empty by default.'],
  ['onChange', 'BooleanChange', 'Boolean toggles mutate the input. Subscribe with @change in Vue or onChange in React.'],
]
const matches = (text: string) => text.toLowerCase().includes(query.value.trim().toLowerCase())
const results = computed(() => examples.map(item => ({
  ...item,
  api: factories[item.id]
    ? `import { ${factories[item.id]} } from '@jsonbloom/plugin-${item.id}'`
    : item.id === 'status'
      ? 'defineViewPlugin({ id: "status", detect, annotate })'
      : `{ id: '${item.id}', disabled: true }`,
})).filter(item => matches(`${item.name} ${item.api} ${item.description}`)))
const props = computed(() => options.filter(row => matches(row.join(' '))))
</script>

<template>
  <div class="site">
    <header>
      <a class="brand" href="/"><span class="bloom-mark" />JsonBloom</a>
      <nav>
        <a href="/#start">Quick start</a>
        <button class="mode" :aria-label="themeLabel" @click="toggleTheme">
          <SvgIcon :path="theme === 'dark' ? icons.sun : icons.moon" :size="19" />
        </button>
        <a class="play" href="/play">Play</a>
      </nav>
    </header>
    <main class="joints">
      <aside>
        <h2>Documentation</h2>
        <input v-model="query" type="search" aria-label="Search API" placeholder="Search API…">
        <a href="#viewer">Viewer options</a>
        <a href="#plugins">Plugin API</a>
        <a :href="`${repo}#plugins`">Integration guide ↗</a>
      </aside>
      <article>
        <h2 id="viewer">
          Viewer options
        </h2>
        <p>Install @jsonbloom/vue or @jsonbloom/react and import its style.css. Use Get code in the <a href="/play">playground</a> for a complete component.</p>
        <section v-for="[name, type, description] in props" :key="name">
          <strong>{{ name }}</strong> <code>{{ type }}</code>
          <p>{{ description }}</p>
        </section>
        <h2 id="plugins">
          Plugin API
        </h2>
        <p>Built-ins are active by default. Pass the entry shown to disable one. For extensions, call the imported factory and pass its result in plugins. Code and Table also require the package’s style.css.</p>
        <section v-for="item in results" :key="item.id">
          <strong>{{ item.name }}</strong>
          <a :href="`/play?example=${item.id}`">Try example ↗</a>
          <p>{{ item.description }}</p>
          <code>{{ item.api }}</code>
        </section>
        <p v-if="!results.length && !props.length" role="status">
          No matches. Try “table” or “depth”.
        </p>
      </article>
    </main>
  </div>
</template>

<style scoped>
main { display:grid; grid-template-columns:260px minmax(0,1fr); align-items:start }
aside, article { padding:30px }
aside { position:sticky; top:0; display:grid; gap:15px; justify-items:start }
input { font:inherit; width:100%; min-width:0; padding:10px; background:var(--jb-panel); color:inherit; border:1px solid var(--jb-guide); border-radius:7px }
article { border-left:1px solid var(--jb-line); overflow-wrap:anywhere }
h2 { margin:0; letter-spacing:-.04em }
article h2 { font-size:32px }
article #plugins { margin-top:42px }
article section { padding:18px 0; border-top:1px solid var(--jb-line) }
.site p { font-size:15px; max-width:68ch; margin:10px 0 }
code { font:13px var(--mono); color:var(--jb-halo) }
strong { margin-right:12px }
.site main a { color:var(--jb-halo); text-decoration:underline; text-underline-offset:3px }
section a { float:right; font-size:13px }
@media(max-width:750px) {
  main { display:block }
  aside,article { position:static; padding:20px; border:none }
  .site nav a:first-child { display:none }
}
</style>
