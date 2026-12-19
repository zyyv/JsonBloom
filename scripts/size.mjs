import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

function size(dir, pattern) {
  return readdirSync(dir, { recursive: true }).filter(file => pattern.test(file)).reduce((total, file) => total + gzipSync(readFileSync(`${dir}/${file}`)).length, 0)
}
let passed = true
function check(name, bytes, budget) {
  console.log(`${name}: ${(bytes / 1024).toFixed(1)} / ${budget} KiB gzip`)
  passed &&= bytes > 0 && bytes <= budget * 1024
}
const budgets = {
  'core': 10,
  'ui': 14,
  'react': 14,
  'vue': 14,
  'plugin-icon': 14,
  'plugin-code': 6,
}
for (const dir of readdirSync('packages'))
  check(dir, size(`packages/${dir}/dist`, /\.(?:js|css)$/), budgets[dir] ?? 6)
check('Playground (all chunks)', size('playground/dist/assets', /\.(?:js|css)$/), 1600)
assert.ok(passed, 'Missing output or bundle over budget')
