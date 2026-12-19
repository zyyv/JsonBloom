<script setup lang="ts">
import type { Config } from './config'
import { computed, shallowRef, useTemplateRef } from 'vue'
import { generate } from './generate'
import CopyButton from './home/CopyButton.vue'
import { shareLink } from './session'
import { theme } from './theme'

const props = defineProps<{ config: Config, framework: string, source: string, preset: string, invalid: boolean }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const share = shallowRef(false)
const include = shallowRef(false)
const code = computed(() => generate(props.framework, props.config, theme.value))
const link = computed(() => shareLink(props.preset, props.config, props.framework === 'React', theme.value, include.value ? props.source : undefined))
function open(sharing: boolean) {
  share.value = sharing
  include.value = false
  dialog.value?.showModal()
}
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" aria-labelledby="export-title">
    <div class="dialog-bar">
      <h2 id="export-title">
        {{ share ? 'Share playground' : `${framework} setup` }}
      </h2>
      <button aria-label="Close" @click="dialog?.close()">
        ✕
      </button>
    </div>
    <template v-if="share">
      <p>The link includes the original example and your viewer settings. Edits and imported files are excluded by default.</p>
      <label><input v-model="include" type="checkbox" :disabled="invalid"> Include current JSON</label>
      <p v-if="include">
        Anyone with the link can read the JSON. Remove secrets and personal information first.
      </p>
      <p v-if="link.length > 16000" role="alert">
        This link is too long. Use a smaller document or share settings only.
      </p>
      <template v-else>
        <pre>{{ link }}</pre>
        <CopyButton :key="link" :text="link" label="Copy link">
          Copy link
        </CopyButton>
      </template>
    </template>
    <template v-else>
      <p>Install the dependencies, then pass your parsed JSON to Inspector through the data prop.</p>
      <CopyButton :text="code.command" label="Copy install command">
        Copy install command
      </CopyButton>
      <pre>{{ code.command }}</pre>
      <CopyButton :text="code.snippet" label="Copy component">
        Copy Inspector.{{ framework === 'Vue' ? 'vue' : 'tsx' }}
      </CopyButton>
      <pre tabindex="0">{{ code.snippet }}</pre>
    </template>
  </dialog>
</template>

<style scoped>
dialog { box-sizing:border-box; width:min(680px,94vw); max-height:86dvh; padding:22px; background:var(--jb-page); color:var(--jb-ink); border:1px solid var(--jb-line); border-radius:16px }
dialog::backdrop { background:#15142666; backdrop-filter:blur(4px) }
.dialog-bar { display:flex; align-items:center; justify-content:space-between }
h2 { margin:0; font-size:20px }
p { line-height:1.55; color:var(--jb-secondary) }
pre { max-height:38dvh; overflow:auto; padding:14px; background:var(--jb-panel); border:1px solid var(--jb-line); border-radius:8px; font:13px/1.65 var(--mono); white-space:pre-wrap; overflow-wrap:anywhere }
label { display:flex; align-items:center; gap:7px; accent-color:var(--jb-halo) }
dialog :deep(.copy) { background:var(--jb-halo-bg); color:var(--jb-halo) }
dialog :deep([role=status]) { font-size:12px }
</style>
