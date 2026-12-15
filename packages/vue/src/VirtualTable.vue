<script setup lang="ts">
import type { JsonNode } from '@superjson/core'
import { rowWindow, tableRows } from '@superjson/core'
import { computed, shallowRef } from 'vue'
import ValueView from './ValueView.vue'
import { useViewer } from './viewer'

const { node } = defineProps<{ node: JsonNode }>()
const viewer = useViewer()
const rowHeight = 40
const top = shallowRef(0)
const maxHeight = computed(() => Math.max(rowHeight * 2, viewer.props.tableMaxHeight ?? 360))
const columns = computed(() => Object.keys((node.value as object[])[0]))
const range = computed(() => rowWindow(node.count, top.value, maxHeight.value - rowHeight, rowHeight))
const rows = computed(() => {
  const { start, end } = range.value
  return tableRows(node.children(start, end - start), columns.value)
})
function scroll(event: Event) {
  top.value = (event.currentTarget as HTMLElement).scrollTop
}
</script>

<template>
  <div class="sj-scroll" :style="{ 'maxHeight': `${maxHeight}px`, '--row-height': `${rowHeight}px` }" tabindex="0" @scroll.passive="scroll">
    <table :aria-rowcount="node.count + 1" :style="{ minWidth: `${columns.length * 164}px` }">
      <thead>
        <tr>
          <th v-for="name in columns" :key="name" scope="col" :title="name">
            {{ name }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="range.before" aria-hidden="true">
          <td :colspan="columns.length" class="spacer" :style="{ height: `${range.before}px` }" />
        </tr>
        <tr v-for="(row, i) in rows" :key="range.start + i" :aria-rowindex="range.start + i + 2">
          <td v-for="cell in row" :key="String(cell.key)">
            <div class="cell" :title="cell.text">
              <component :is="viewer.props.renderers![cell.kind]" v-if="Object.hasOwn(viewer.props.renderers ?? {}, cell.kind)" :node="cell" />
              <ValueView v-else :node="cell" />
            </div>
          </td>
        </tr>
        <tr v-if="range.after" aria-hidden="true">
          <td :colspan="columns.length" class="spacer" :style="{ height: `${range.after}px` }" />
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.sj-scroll {
  overflow: auto;
  overflow-anchor: none;
  overscroll-behavior: contain;
}
table {
  border-spacing: 0;
  table-layout: fixed;
  width: 100%;
  text-align: left;
  white-space: nowrap;
  font-size: 13px;
}
td, th {
  padding: 0;
}
.cell, th {
  height: var(--row-height);
  padding: 0 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: var(--row-height);
  box-shadow: inset 0 -1px #eeeef4;
}
th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #fafafd;
  color: #686c82;
}
tr:hover {
  background: #faf9ff;
}
</style>
