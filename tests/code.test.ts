import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { createInspector } from '@superjson/core'
import { codeParser, formatCode } from '../packages/ui/src/code'

it('formats supported snippets with their Prettier parsers', async () => {
  const inspect = createInspector()
  for (const [source, expected] of [
    ['const a=1', 'babel'],
    ['const n:number=1', 'typescript'],
    ['{"id":1}', 'json'],
    ['<div   id="a">ok</div>', 'html'],
    ['.a{color:red}', 'css'],
    ['# Title\n- item', 'markdown'],
    ['name:   test\nport: 3000', 'yaml'],
  ]) {
    const node = inspect(source)
    assert.equal(node.kind, 'code')
    const parser = codeParser(node)
    assert.ok(parser)
    assert.equal(parser, expected)
    const formatted = await formatCode(source, parser)
    assert.notEqual(formatted, source)
    assert.equal(await formatCode(formatted, parser), formatted)
  }
  assert.equal(codeParser(inspect('def greet():\n    print("Hello")')), undefined)
  assert.equal(codeParser(inspect('const x = 1'.padEnd(100_001))), undefined)
  await assert.rejects(formatCode('const x =', 'babel'))
})
