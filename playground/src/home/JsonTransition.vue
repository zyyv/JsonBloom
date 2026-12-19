<script setup lang="ts">
import { icons } from '@jsonbloom/plugin-icon'
import { chartPath } from '@jsonbloom/ui'
import { SvgIcon } from '@jsonbloom/vue'
import { onMounted, onUnmounted, shallowRef } from 'vue'

const views = [8, 17, 12, 27, 21, 36]
const line = chartPath(views.map((value, i) => ({
  x: 8 + i * 308 / (views.length - 1),
  y: 88 - value * 2,
})))
const enhanced = shallowRef(true)
const playing = shallowRef(false)
let timer: ReturnType<typeof setTimeout>

function show(value: boolean) {
  clearTimeout(timer)
  enhanced.value = value
  if (playing.value)
    timer = setTimeout(show, value ? 5800 : 1700, !value)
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
  <div class="stage">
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
      <div class="lines">
        <div>{</div>
        <div class="field" style="--step: 0">
          "name": <span class="string">"JsonBloom"</span>,
        </div>
        <div class="field" style="--step: 1">
          "version": <span class="string">"0.0.1"</span>,
        </div>
        <div class="field" style="--step: 2">
          "icon": <span class="symbol"><SvgIcon :path="icons.palette" :size="15" /></span><span class="string">"hugeicons:paint-board"</span>,
        </div>
        <div class="field" style="--step: 3">
          "color": <span class="swatch" /><span class="string">"#A19EC2"</span>,
        </div>
        <div class="field" style="--step: 4">
          "tags": [<span class="tag">"Vue"</span>, <span class="tag">"React"</span>],
        </div>
        <div class="field" style="--step: 5">
          "status": <span class="status"><i />"Active"</span>,
        </div>
        <div class="field" style="--step: 6">
          "public": <span class="bool"><i />true</span>,
        </div>
        <div class="field" style="--step: 7">
          "createdAt": <span class="numbers">1735689600</span><span class="date">Jan 1, 2025 UTC</span>,
        </div>
        <div class="field" style="--step: 8">
          "views": [<span class="numbers">{{ views.join(',') }}</span>]
          <svg class="chart" viewBox="0 0 324 92" role="img" aria-label="Views rising from 8 to 36">
            <defs>
              <linearGradient id="area" x2="0" y2="1">
                <stop stop-color="currentColor" stop-opacity=".3" />
                <stop offset="1" stop-color="currentColor" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path d="M8 16H316M8 40H316M8 64H316M8 88H316" stroke="var(--jb-line)" stroke-dasharray="3 4" />
            <g class="trace">
              <path :d="`${line}L316 88H8Z`" fill="url(#area)" />
              <path :d="line" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" />
            </g>
          </svg>
        </div>
        <div>}</div>
      </div>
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
.lines {
  padding:12px 3% 12px 0;
  font:13px/1.9 var(--mono);
  min-height:calc(11lh + min(21cqw, 104px));
  counter-reset:row;
  white-space:nowrap;
}
.lines > div { position:relative; padding-left:12% }
.lines > div::before {
  counter-increment:row;
  content:counter(row);
  position:absolute;
  left:2%;
  width:2ch;
  text-align:right;
  color:var(--jb-muted);
  font-size:12px;
  line-height:24.7px;
}
.lines .field { padding-left:15%; --delay:0s }
.playing.enhanced .field { --delay:calc(.27s * var(--step)) }
.field > span,.status i { transition-property:color,background-color,width,margin-left,margin-right,padding,transform; transition-duration:.38s; transition-timing-function:cubic-bezier(.2,.8,.2,1); transition-delay:var(--delay) }
.playing.enhanced .field::after {
  content:'';
  pointer-events:none;
  position:absolute;
  inset:0 0 auto 10%;
  height:1.9em;
  background:linear-gradient(90deg, transparent, var(--jb-halo-bg), transparent) 200% 0 / 65% 100% no-repeat;
  animation:scan .8s ease-out var(--delay) both;
}
@keyframes scan {
  from { background-position:-190% 0; opacity:0 }
  35% { opacity:.55 }
  to { background-position:290% 0; opacity:0 }
}
.enhanced .string { color:var(--jb-unripe) }
.symbol,.swatch,.status i { display:inline-block; width:0; transform:scale(0); vertical-align:middle }
.symbol { height:15px; color:var(--jb-halo); overflow:hidden }
.enhanced .symbol { width:15px; margin-right:.45em; transform:scale(1) }
.date { display:inline-block; vertical-align:middle; overflow:hidden; width:0; color:var(--jb-secondary); font-size:12px }
.enhanced .date { width:15ch; margin-left:1em }
.enhanced .bool { color:var(--jb-constant) }
.bool i {
  display:inline-block;
  vertical-align:middle;
  width:0;
  height:1em;
  border-radius:1em;
  background:radial-gradient(circle at 70% 50%,var(--jb-page) .33em,transparent .36em), currentColor;
  transition:width .3s var(--delay),margin .3s var(--delay);
}
.enhanced .bool i { width:1.65em; margin-right:.4em }
.swatch { height:1em; background:#a19ec2; border-radius:.2em }
.enhanced .swatch { width:1em; margin-right:.45em; transform:scale(1) }
.enhanced .tag,.enhanced .status { padding:.14em .35em; border-radius:.35em; background:var(--jb-halo-bg); color:var(--jb-halo) }
.enhanced .status { background:var(--jb-life-bg); color:var(--jb-life) }
.status i { height:.5em; border-radius:50%; background:currentColor }
.enhanced .status i { width:.5em; margin-right:.42em; transform:scale(1) }
.enhanced .numbers { color:var(--jb-regolith) }
.chart {
  display:block;
  width:95%;
  color:var(--jb-halo);
  max-height:0;
  opacity:0;
  transition:max-height .5s ease var(--delay),opacity .4s ease var(--delay);
}
.enhanced .chart { max-height:min(21cqw,104px); opacity:1 }
.trace { clip-path:inset(0 100% 0 0); transition:clip-path .9s ease calc(var(--delay) + .25s) }
.enhanced .trace { clip-path:inset(0) }
@container (max-width:480px) {
  .window { width:91% }
  .date { display:none }
  .lines .field { padding-left:14% }
}
@container (max-width:350px) {
  .window { width:95% }
  .lines { font-size:min(13px,3.8cqw) }
  .lines > div::before { font-size:inherit; line-height:inherit }
  .lines .field { padding-left:12% }
  .enhanced .tag { padding-inline:.15em }
}
@media (max-width:700px) {
  .stage { padding-block:26px; border-left:0; border-top:1px solid var(--jb-line) }
}
@media (prefers-reduced-motion:reduce) {
  .window *,.window *::after { transition:none !important; animation:none !important }
}
</style>
