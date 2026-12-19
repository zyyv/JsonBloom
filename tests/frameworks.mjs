import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const cwd = mkdtempSync(join(tmpdir(), 'jsonbloom-ssr-'))
process.stdout.write(`${cwd}\n`)
execFileSync('pnpm', [
  '--filter',
  './packages/*',
  'pack',
  '--pack-destination',
  cwd,
])
const packs = readdirSync(cwd).filter(file => /jsonbloom-(?:vue|react|core|ui)-/.test(file))
assert.equal(packs.length, 4)
const write = (file, content) => writeFileSync(join(cwd, file), content)
function run(bin, ...args) {
  return execFileSync(bin, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NUXT_TELEMETRY_DISABLED: '1' },
  })
}
write('package.json', '{"private":true,"type":"module"}')
run('npm', 'install', '--no-audit', '--no-fund', ...packs, 'vue@3', 'react@19', 'react-dom@19', 'next@16', 'nuxt@4')
mkdirSync(join(cwd, 'app'))
write('app/layout.jsx', 'export default function Layout({ children }) { return <html><body>{children}</body></html> }')
write('app/page.jsx', `'use client'
import { JsonBloom } from '@jsonbloom/react'
import '@jsonbloom/react/style.css'
export default function Page() { return <JsonBloom data={{color:'#abc'}} /> }`)
write('next.config.mjs', 'export default { output: "export" }')
run('./node_modules/.bin/next', 'build', '--webpack')
assert.match(readFileSync(join(cwd, 'out/index.html'), 'utf8'), /class="jb-swatch"/)
write('app/app.vue', `<script setup>
import { JsonBloom } from '@jsonbloom/vue'
import '@jsonbloom/vue/style.css'
</script>
<template><JsonBloom :data="{color:'#abc'}" /></template>`)
write('nuxt.config.ts', 'export default defineNuxtConfig({ compatibilityDate: \'2025-07-15\' })')
run('./node_modules/.bin/nuxt', 'generate')
assert.match(readFileSync(join(cwd, '.output/public/index.html'), 'utf8'), /class="jb-swatch"/)
rmSync(cwd, { recursive: true })
