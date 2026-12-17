import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { createInspector } from '@jsonbloom/core'
import { code, codeLanguage } from '../packages/plugin-code/src/detect'
import { codeParser, formatCode } from '../packages/plugin-code/src/format'
import { highlight } from '../packages/plugin-code/src/highlight'

it('highlights detected source without changing markup or line breaks', async () => {
  const source = 'const answer = "<script>"\r\n\r\n'
  const node = createInspector({
    plugins: [code],
  })(source)
  assert.equal(node.meta?.language, 'JavaScript')
  const parts = await highlight(source, 'JavaScript')
  assert.ok(parts?.some(part => part.color?.startsWith('light-dark(')))
  assert.equal(parts?.map(part => part.text).join(''), source)
  assert.equal(await highlight(source, 'Code'), undefined)
})

it('formats supported snippets with their Prettier parsers', async () => {
  const inspect = createInspector({
    plugins: [code],
  })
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
    const parser = codeParser(node.text, String(node.meta?.language))
    assert.ok(parser)
    assert.equal(parser, expected)
    const formatted = await formatCode(source, parser)
    assert.notEqual(formatted, source)
    assert.equal(await formatCode(formatted, parser), formatted)
  }
  assert.equal(codeParser('def greet():\n    print("Hello")', 'Python'), undefined)
  assert.equal(codeParser('const x = 1'.padEnd(100_001), 'JavaScript'), undefined)
  await assert.rejects(formatCode('const x =', 'babel'))
})

it('detects snippets across languages and skips plain text', () => {
  for (const [value, expected] of [
    ['def hello(name):\n    print(name)', 'Python'],
    ['fn main() { println!("hello"); }', 'Rust'],
    ['SELECT id FROM users WHERE active = 1', 'SQL'],
    ['interface User { name: string }', 'TypeScript'],
    ['package main\nfunc main() {}', 'Go'],
    ['body{color:red}', 'CSS'],
    ['Hello (world)', undefined],
  ])
    assert.equal(codeLanguage({ key: 'body', value }), expected)
})

it('requires explicit registration and respects rules and disabled plugins', () => {
  const source = 'const a=1'
  assert.equal(createInspector()(source).kind, 'string')
  assert.equal(createInspector({
    plugins: [
      code,
      { id: 'code', disabled: true },
    ],
  })(source).kind, 'string')
  assert.equal(createInspector({
    plugins: [code],
    rules: { body: 'code' },
  })({ body: 'hello' }).children()[0].kind, 'code')
})
