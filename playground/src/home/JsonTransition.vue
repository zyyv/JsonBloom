<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { JsonBloom, SvgIcon } from '@jsonbloom/vue'
import { onMounted, onUnmounted, shallowRef } from 'vue'
import { plugins } from '../plugins'
import { theme } from '../theme'

const data = {
  name: 'JsonBloom',
  color: '#A19EC2',
  tags: ['Vue', 'React'],
  status: 'Active',
  public: true,
  views: [8, 17, 12, 27, 21, 36],
}
const raw = shallowRef(JSON.stringify(data, null, 2))
const enhanced = shallowRef(true)
const playing = shallowRef(false)
let timer: ReturnType<typeof setTimeout>

function show(value: boolean) {
  clearTimeout(timer)
  enhanced.value = value
  if (playing.value)
    timer = setTimeout(show, value ? 5800 : 1700, !value)
}
function stopInteraction(event: Event) {
  if ((event.target as Element).closest('.jb'))
    select(true)
}
function select(value: boolean) {
  playing.value = false
  show(value)
}
function togglePlayback() {
  playing.value = !playing.value
  show(playing.value ? false : enhanced.value)
}
onMounted(() => {
  playing.value = !matchMedia('(prefers-reduced-motion: reduce)').matches
  show(true)
})
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <div class="stage" @focusin="stopInteraction" @pointerdown="stopInteraction">
    <div class="window" :class="{ enhanced, playing }">
      <div class="controls">
        <button :aria-pressed="!enhanced" @click="select(false)">
          JSON
        </button>
        <span aria-hidden="true">→</span>
        <button :aria-pressed="enhanced" @click="select(true)">
          <span class="bloom-mark" aria-hidden="true" />JsonBloom
        </button>
        <button class="playback" :aria-label="playing ? 'Pause animation' : 'Play animation'" :title="playing ? 'Pause' : 'Play'" @click="togglePlayback">
          <SvgIcon :path="playing ? 'M8 5v14M16 5v14' : icons.play" :size="16" />
        </button>
      </div>
      <Transition name="reveal" mode="out-in">
        <JsonBloom v-if="enhanced" :data="data" :theme="theme" :plugins="plugins" :icon="icons" show-line-numbers default-preview @change="raw = JSON.stringify($event.data, null, 2)" />
        <pre v-else>{{ raw }}</pre>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.stage {
  container-type:inline-size;
  min-width:0;
  padding-block:20px;
  display:grid;
  place-items:center;
  border-left:1px solid var(--jb-line);
  background:radial-gradient(var(--jb-line) .85px,transparent 1px) center/17px 17px;
}
.window {
  width:84%;
  max-width:480px;
  background:var(--jb-page);
  border:1px solid var(--jb-guide);
  border-radius:10px;
  box-shadow:0 12px 30px -15px color-mix(in srgb,var(--jb-ink) 32%, transparent), 0 3px 0 var(--jb-raised);
  overflow:hidden;
}
.controls {
  display:flex;
  align-items:center;
  gap:8px;
  padding:0 4%;
  height:36px;
  font-size:12px;
  border-bottom:1px solid var(--jb-line);
  background:var(--jb-panel);
  color:var(--jb-muted);
}
.stage .controls button { height:100%; position:relative; gap:5px; font-size:12px; font-weight:600; color:var(--jb-secondary) }
.stage .controls button[aria-pressed=true] { color:var(--jb-halo) }
.controls button::after {
  content:'';
  position:absolute;
  inset:auto 0 -1px;
  height:2px;
  background:currentColor;
  transform:scaleX(0);
  transition:transform .35s;
}
.controls button[aria-pressed=true]::after { transform:scaleX(1) }
.controls .bloom-mark { width:16px; height:16px; background:currentColor }
.controls .playback { margin-left:auto; width:28px }
.window { height:478px }
.window .jb,.window pre { box-sizing:border-box; height:442px; overflow:auto; margin:0; font:13px/1.85 var(--mono); --jb-surface:var(--jb-page); padding:14px }
.window pre { padding-left:9% }
.window :deep(.jb-chart strong) { font-size:22px }
.window :deep(.jb-chart svg) { height:84px }
.reveal-enter-active,.reveal-leave-active { transition:opacity .24s, transform .24s }
.reveal-enter-from,.reveal-leave-to { opacity:0; transform:translateY(5px) }
@container (max-width:480px) {
  .window { width:92% }
  .window .jb,.window pre { font-size:12px; padding-inline:6px }
}
@media (max-width:700px) {
  .stage { padding-block:26px; border-left:0; border-top:1px solid var(--jb-line) }
}
@media (prefers-reduced-motion:reduce) {
  .window *,.window *::after { transition:none !important; animation:none !important }
}
</style>
