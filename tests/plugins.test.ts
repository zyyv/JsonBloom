import type { NodeProps, ViewerProps } from '@superjson/vue'
import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { builtins, codeLanguage, createInspector, definePlugin, plugins } from '@superjson/core'
import { defineVuePlugin, SuperJson, vueBuiltins } from '@superjson/vue'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

function render(props: ViewerProps) {
  return renderToString(createSSRApp({
    render: () => h(SuperJson, props),
  }))
}

it('lists every default detector by ID in registration order', () => {
  const inspect = createInspector()
  assert.deepEqual(Object.keys(plugins), builtins.map(plugin => plugin.id))
  for (const [name, plugin] of Object.entries(plugins))
    assert.equal(inspect.getPlugin(name), plugin())
  assert.equal(inspect.getPlugin('status'), undefined)
  assert.equal(createInspector({
    builtins: [
      plugins.color(),
    ],
  })('#abc').kind, 'color')
})

it('keeps explicit built-ins below user factories and scopes switches to one inspector', async () => {
  const brand = definePlugin({
    id: 'brand',
    detect: () => 1,
  })
  const color = definePlugin({
    id: 'color',
    detect: () => false,
  })
  assert.equal(createInspector({
    plugins: [
      plugins.color(),
      brand(),
    ],
  })('#abc').kind, 'brand')
  assert.equal(createInspector({
    plugins: [
      plugins.color(),
      color(),
    ],
  })('#abc').kind, 'string')
  const inspect = createInspector({
    plugins: [
      plugins.color({ disabled: true }),
      brand({ disabled: true }),
    ],
  })
  assert.equal(inspect('#abc').kind, 'string')
  assert.equal(inspect.getPlugin('brand'), undefined)
  const html = await render({
    data: '#abc',
    plugins: [
      plugins.color({ disabled: false }),
    ],
  })
  assert.match(html, /sj-swatch/)
})

it('prioritizes user matches over higher built-in scores and falls back on a miss', () => {
  const inspect = createInspector({
    plugins: [
      {
        id: 'brand',
        detect: ({ value }) => value === '#abc'
          ? 1
          : false,
      },
    ],
  })
  assert.equal(inspect('#abc').pluginId, 'brand')
  assert.equal(inspect('#def').pluginId, 'color')
})

it('uses IDs for replacement, lookup, rules and disabling', () => {
  const replacement = definePlugin({
    id: 'color',
    name: 'Custom color',
    detect: () => false,
    format: () => 'custom',
  })
  const options = {
    plugins: [
      replacement(),
      { id: 'email', disabled: true },
      { id: 'chart', disabled: false },
    ],
    rules: { forced: 'color' },
  }
  const inspect = createInspector(options)
  assert.equal(inspect.getPlugin('color'), replacement())
  assert.equal(inspect.getPlugin('Custom color'), undefined)
  assert.equal(inspect.getPlugin('email'), undefined)
  assert.equal(inspect.getPlugin('chart'), plugins.chart())
  assert.equal(inspect('#abc').kind, 'string')
  assert.equal(inspect({ forced: '#abc' }).children()[0].text, 'custom')
})

it('keeps registrations local and breaks ties in registration order', () => {
  const first = definePlugin({
    name: 'first',
    detect: ({ type }) => type === 'string',
  })
  const inspect = createInspector({
    plugins: [
      first(),
      {
        name: 'second',
        detect: () => 100,
      },
    ],
  })
  assert.equal(inspect('#abc').kind, 'first')
  assert.equal(inspect.getPlugin('first'), first())
  assert.equal(createInspector()('#abc').kind, 'color')
  assert.equal(createInspector({ builtins: [] })('#abc').kind, 'string')
  assert.equal(createInspector({
    plugins: [
      first(),
      {
        name: 'high',
        detect: () => 101,
      },
    ],
  })('#abc').kind, 'high')
})

it('replaces a name completely and checks disabled and accepts before forcing', () => {
  const color = definePlugin({
    name: 'color',
    accepts: value => typeof value === 'number',
    detect: () => false,
    format: ({ value }) => `color-${value}`,
  })
  const options = {
    plugins: [
      color(),
      {
        name: 'color',
        detect: () => true,
      },
    ],
    rules: { a: 'color', b: 'color', c: 'missing' },
  }
  const input = {
    a: 2,
    b: '#abc',
    c: '#abc',
    d: '#abc',
  }
  const nodes = createInspector(options)(input).children()
  assert.equal(nodes[0].text, 'color-2')
  assert.deepEqual(nodes.slice(1).map(node => node.kind), ['string', 'string', 'string'])
  assert.equal(createInspector({
    ...options,
    plugins: [
      ...options.plugins,
      { id: 'color', disabled: true },
    ],
  })(input).children()[0].kind, 'number')
})

it('binds views to the selected plugin and preserves explicit renderer overrides', async () => {
  const plugin = defineVuePlugin({
    id: 'url',
    detect: ({ type }) => type === 'string',
    renderer: ({ node }: NodeProps) => h('b', node.text),
  })
  const props = {
    data: 'local',
    plugins: [
      plugin(),
    ],
  }
  const html = await render(props)
  assert.match(html, /&quot;local&quot;.*<b>local<\/b>/)
  assert.doesNotMatch(html, /href=/)
  const override = await render({
    ...props,
    renderers: {
      url: () => h('em', 'override'),
    },
  })
  assert.match(override, /<em>override<\/em>/)
  assert.doesNotMatch(override, /<b>/)
})

it('supports selective presets, inline items and lazy custom panels', async () => {
  assert.deepEqual(vueBuiltins.map(p => p.name), builtins.map(p => p.name))
  const plugin = defineVuePlugin({
    name: 'numbers',
    detect: ({ type }) => type === 'array',
    inline: () => true,
    itemView: ({ node }: NodeProps) => h('i', node.text),
    panel: () => h('div', 'lazy content'),
  })
  const html = await render({
    data: {
      a: [1, 2],
      b: '#abc',
      c: 'https://example.org',
    },
    builtins: vueBuiltins.filter(p => p.name === 'color'),
    plugins: [
      plugin(),
    ],
  })
  assert.match(html, /<i>1<\/i>.*<i>2<\/i>/)
  assert.match(html, /numbers<\/button>/)
  assert.match(html, /sj-swatch/)
  assert.doesNotMatch(html, /href=|lazy content/)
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

it('renders raw code as escaped text and respects rules and disabled plugins', async () => {
  const data = { code: 'function add(a,b){return a+b;}', status: '200' }
  for (const builtins of [undefined, vueBuiltins]) {
    const html = await render({ data, builtins })
    assert.match(html, /<pre[^>]*><code[^>]*>function add\(a,b\)\{return a\+b;/)
    for (const action of ['Format', 'Copy'])
      assert.ok(html.includes(`aria-label="${action}"`))
  }
  assert.doesNotMatch(await render({
    data,
    plugins: [
      { id: 'code', disabled: true },
    ],
  }), /<pre/)
  assert.match(await render({
    data: { body: 'hello' },
    rules: { body: 'code' },
  }), /<pre/)
  assert.doesNotMatch(await render({
    data: { code: '200' },
  }), /<pre/)
  const markup = await render({ data: '<script>alert(1)</script>' })
  assert.match(markup, /&lt;script&gt;/)
  assert.doesNotMatch(markup, /<script>/)
})
