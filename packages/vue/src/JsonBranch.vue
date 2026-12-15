<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { computed, shallowRef } from 'vue'
import ChevronRight from '~icons/hugeicons/arrow-right-01'
import ChartNoAxesCombined from '~icons/hugeicons/chart-no-axes-combined'
import Palette from '~icons/hugeicons/palette'
import Table2 from '~icons/hugeicons/table'
import ArrayPreview from './ArrayPreview.vue'
import ValueView from './ValueView.vue'
import { useViewer } from './viewer'

const { node, comma = false } = defineProps<{ node: JsonNode, comma?: boolean }>()
const viewer = useViewer()
const array = computed(() => node.type === 'array')
const group = computed(() => array.value || node.type === 'object')
const inline = computed(() => ['tags', 'palette'].includes(node.kind) && node.count <= 12)
const expanded = shallowRef<boolean>()
const open = computed(() => expanded.value ?? (viewer.props.expandDepth === undefined
  ? inline.value || !node.path.length || (node.path.length === 1 && !array.value)
  : node.path.length <= viewer.props.expandDepth))
const limit = shallowRef(30)
const children = computed(() => node.children(0, limit.value))
const preview = shallowRef(false)
const icon = computed(() => node.kind === 'chart'
  ? ChartNoAxesCombined
  : node.kind === 'table'
    ? Table2
    : node.kind === 'palette'
      ? Palette
      : null)
const custom = computed(() => Object.hasOwn(viewer.props.renderers ?? {}, node.kind)
  ? viewer.props.renderers?.[node.kind]
  : undefined)
</script>

<template>
  <div class="sj-branch" :style="{ '--sj-depth': node.path.length }">
    <div class="sj-line">
      <button v-if="node.count" type="button" class="sj-fold" :aria-expanded="open" :aria-label="String(node.key ?? 'root')" @click="expanded = !open">
        <ChevronRight width="15" height="15" aria-hidden="true" />
      </button>
      <span v-if="typeof node.key === 'string'" class="sj-key">{{ JSON.stringify(node.key) }}<span class="sj-punctuation">: </span></span>
      <template v-if="group">
        <span>{{ array ? '[' : '{' }}</span>
        <button v-if="node.count && !open" type="button" class="sj-summary" @click="expanded = true">
          … {{ node.count }} {{ array ? 'items' : 'fields' }}
        </button>
        <template v-if="inline && open">
          <template v-for="(child, i) in children" :key="i">
            <span v-if="i">, </span>
            <span v-if="node.kind === 'tags'" class="sj-tag">{{ JSON.stringify(child.value) }}</span>
            <ValueView v-else :node="child" literal />
          </template>
        </template>
        <span v-if="!node.count || !open || inline">{{ array ? ']' : '}' }}{{ comma ? ',' : '' }}</span>
        <button v-if="icon" class="sj-toggle" type="button" :aria-pressed="preview" @click="preview = !preview">
          <component :is="icon" width="14" height="14" aria-hidden="true" />{{ node.kind }}
        </button>
      </template>
      <template v-else>
        <ValueView :node="node" literal /><span v-if="comma">,</span>
      </template>
      <component :is="custom" v-if="custom" :node="node" />
      <span v-else-if="node.kind === 'timestamp'" class="sj-hint">{{ node.text }}</span>
    </div>
    <ArrayPreview v-if="icon && preview" :node="node" />
    <template v-if="open && node.count && !inline">
      <div class="sj-children">
        <JsonBranch v-for="(child, i) in children" :key="String(child.key)" :node="child" :comma="i < node.count - 1" />
        <button v-if="limit < node.count" type="button" class="sj-summary" @click="limit += 30">
          Show more · {{ limit }} of {{ node.count }}
        </button>
      </div>
      <div class="sj-line">
        {{ array ? ']' : '}' }}{{ comma ? ',' : '' }}
      </div>
    </template>
  </div>
</template>
