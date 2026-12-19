<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom, SvgIcon } from '@jsonbloom/vue'
import { shallowRef } from 'vue'
import { examples, pluginGroups } from '../examples'
import { plugins } from '../plugins'

defineProps<{ theme: 'light' | 'dark' }>()
const selected = shallowRef(examples[0])
</script>

<template>
  <section id="plugins" class="joints">
    <div class="catalog">
      <h2>Plugins</h2>
      <div v-for="group in pluginGroups" :key="group.title" role="group" :aria-label="group.title">
        <h3>{{ group.title }} <span>{{ group.items.length }}</span></h3>
        <div class="choices">
          <button v-for="item in group.items" :key="item.id" :aria-pressed="selected === item" @click="selected = item">
            <SvgIcon :path="item.icon" :size="17" />{{ item.name }}
          </button>
        </div>
      </div>
    </div>
    <div class="example">
      <div aria-live="polite">
        <h3>{{ selected.name }}</h3>
        <p>{{ selected.description }}</p>
      </div>
      <div class="panel">
        <div class="caption">
          <span>{{ selected.id }}.json</span>
          <a :href="`/play?example=${selected.id}`"><SvgIcon :path="icons.play" :size="15" />Open in playground</a>
        </div>
        <JsonBloom :key="selected.id" default-preview :data="selected.data" :icon="icons" :plugins="plugins" :theme="theme" />
      </div>
    </div>
  </section>
</template>

<style scoped>
#plugins { display:grid; grid-template-columns: 39% 61% }
.catalog,.example { min-width:0; padding:44px clamp(24px, 3.5vw, 48px) }
h2 { font-size:42px; letter-spacing:-2px; margin:0 }
#plugins p { font-size:16px; margin:10px 0 24px; max-width:56ch }
.catalog h3 { font:13px var(--mono); color:var(--jb-secondary); margin:24px 0 10px }
.catalog h3 span { color:var(--jb-halo); padding-left:6px }
.choices { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px }
#plugins .choices button {
  justify-content:flex-start;
  padding:10px;
  border-radius:7px;
  font-size:14px;
}
.choices svg,.caption svg { stroke-width:1.65 }
#plugins .choices button:hover { background:var(--jb-panel) }
#plugins .choices [aria-pressed=true] { color:var(--jb-halo); background:var(--jb-halo-bg); font-weight:600 }
.example { border-left:1px solid var(--jb-line); background:var(--jb-panel) }
.example h3 { margin:0; font-size:30px; letter-spacing:-1px }
.panel { background:var(--jb-page); border:1px solid var(--jb-line); border-radius:10px; overflow:hidden }
.caption { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:14px 18px; border-bottom:1px solid var(--jb-line) }
.caption span { font:13px var(--mono); color:var(--jb-secondary) }
#plugins .caption a { font-size:13px; font-weight:600; color:var(--jb-halo); gap:5px }
.caption a:hover { text-decoration:underline; text-underline-offset:4px }
.example .jb { font-size:13px; font-family:var(--mono); max-height:400px; --jb-surface:var(--jb-page) }
@media(max-width:900px) {
  #plugins { grid-template-columns:100% }
  .catalog,.example { padding:26px 5% }
  .example { border-left:0; border-top:1px solid var(--jb-line) }
  .example .jb { padding:14px 8px 14px 25px }
  .choices { display:flex; flex-wrap:wrap }
  #plugins .choices button { font-size:13px; gap:5px; padding:9px 7px; border:1px solid var(--jb-line) }
  h2 { font-size:34px }
  .caption { padding:12px }
}
</style>
