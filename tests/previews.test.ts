import { strict as assert } from 'node:assert'
import { Buffer } from 'node:buffer'
import { it } from 'node:test'
import { createInspector } from '@jsonbloom/core'
import { base64Plugin } from '@jsonbloom/plugin-base64'
import { codePlugin } from '@jsonbloom/plugin-code'
import { jsonStringPlugin } from '@jsonbloom/plugin-json-string'
import { markdownPlugin } from '@jsonbloom/plugin-markdown'
import { createModel } from '@jsonbloom/ui'

const plugins = [
  jsonStringPlugin(),
  base64Plugin(),
  markdownPlugin(),
]
const inspect = createInspector({ plugins })

it('prefers structured previews over code and restores code when disabled', () => {
  const withCode = createInspector({
    plugins: [
      codePlugin(),
      ...plugins,
    ],
  })
  assert.equal(withCode('{"n":1}').pluginId, 'json-string')
  assert.equal(withCode('# Heading\n\nText').pluginId, 'markdown')
  assert.equal(withCode('const sum = (a,b) => a+b').pluginId, 'code')
  const fallback = createInspector({
    plugins: [
      jsonStringPlugin({ disabled: true }),
      codePlugin(),
    ],
  })
  assert.equal(fallback('[1,2]').pluginId, 'code')
})

it('only parses complete arrays and objects, with bounded read-only recursion', () => {
  for (const value of [
    'true',
    '[] trailing',
    '{bad}',
    '"string"',
    '42',
  ])
    assert.equal(inspect(value).type, inspect(value).kind)
  const data = '  {"enabled":false,"inner":"[1,2]","id":9007199254740993}  '
  const model = createModel({
    data,
    plugins: [
      jsonStringPlugin({ maxDepth: 1 }),
    ],
  })
  const panel = model.panelContent(model.root)
  assert.ok(panel && 'tree' in panel)
  assert.equal(panel, model.panelContent(model.root))
  assert.equal(panel.copy, data)
  const [flag, inner] = panel.tree.root.children()
  assert.equal(panel.tree.toggleBoolean(flag), undefined)
  assert.equal(inner.kind, 'string')
  const nested = createModel({ data, plugins })
  const content = nested.panelContent(nested.root)
  assert.ok(content && 'tree' in content)
  assert.equal(content.tree.root.children()[1].pluginId, 'json-string')
})

it('decodes UTF-8 and checks image signatures and canonical padding', () => {
  const encoded = Buffer.from('你好，JsonBloom 🌱').toString('base64')
  assert.equal(inspect('SGVsbG8=').meta?.text, 'Hello')
  assert.equal(inspect(encoded).meta?.text, '你好，JsonBloom 🌱')
  assert.equal(inspect('data:text/plain;charset=utf-8;base64,SGk=').meta?.text, 'Hi')
  assert.equal(inspect({ base64: 'SGk=' }).children()[0].meta?.text, 'Hi')
  const gif = 'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
  assert.equal(inspect(gif).meta?.src, `data:image/gif;base64,${gif}`)
  for (const base64 of [
    'SGm=',
    '////',
    'AAEC',
    'not-base64',
    'data:image/png;base64,SGk=',
    'ordinary',
  ])
    assert.notEqual(inspect({ base64 }).children()[0].pluginId, 'base64')
})

it('renders Markdown as inert content and keeps the original source for copy', () => {
  const data = '# Hello\n\n**world** [label](javascript:alert(1)) ![alt](https://example.org/a)\n\n<script>alert(1)</script>'
  const model = createModel({ data, plugins })
  const panel = model.panelContent(model.root)
  assert.ok(panel && 'element' in panel)
  assert.equal(panel.copy, data)
  assert.equal(panel.element.tag, 'article')
  assert.match(JSON.stringify(panel.element), /"strong"/)
  assert.doesNotMatch(JSON.stringify(panel.element), /javascript:|example.org|"script"|"img"/)
  assert.notEqual(inspect('plain text').pluginId, 'markdown')
  assert.notEqual(inspect(`# ${'x'.repeat(65_536)}`).pluginId, 'markdown')
})
