import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const task = process.argv[2]
assert.ok(['check', 'pack', 'trust'].includes(task))
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const packages = readdirSync('packages').map(dir => JSON.parse(readFileSync(`packages/${dir}/package.json`, 'utf8')))
for (const pkg of packages) {
  assert.equal(pkg.version, version, pkg.name)
  assert.equal(pkg.repository.url, 'git+https://github.com/zyyv/JsonBloom.git')
  assert.equal(pkg.publishConfig.access, 'public')
}
if (task === 'trust') {
  execFileSync('npm', ['whoami'], { stdio: 'inherit' })
  for (const pkg of packages) {
    execFileSync('npm', [
      'trust',
      'github',
      pkg.name,
      '--repo',
      'zyyv/JsonBloom',
      '--file',
      'publish.yml',
      '--allow-publish',
    ], { stdio: 'inherit' })
  }
}
else {
  if (task === 'pack')
    assert.equal(process.env.GITHUB_REF, `refs/tags/v${version}`)
  const dest = task === 'pack'
    ? 'release-packs'
    : mkdtempSync(join(tmpdir(), 'jb-pack-'))
  execFileSync('pnpm', [
    '--filter',
    './packages/*',
    'pack',
    '--pack-destination',
    dest,
  ])
  const files = readdirSync(dest)
  assert.equal(files.length, packages.length)
  for (const pkg of packages) {
    const file = join(dest, `${pkg.name.slice(1).replace('/', '-')}-${version}.tgz`)
    const manifest = execFileSync('tar', ['-xOzf', file, 'package/package.json'], { encoding: 'utf8' })
    assert.equal(JSON.parse(manifest).name, pkg.name)
    assert.doesNotMatch(manifest, /"(?:workspace|catalog):/)
    const contents = execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).split('\n')
    assert.ok(contents.includes('package/dist/index.js'), file)
    assert.ok(contents.includes('package/dist/index.d.ts'), file)
    console.log('Verified', file)
  }
}
