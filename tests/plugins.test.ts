import type { NodeProps, ViewerProps } from '@jsonbloom/vue'
import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { builtins, createInspector, definePlugin, plugins } from '@jsonbloom/core'
import { defineVuePlugin, JsonBloom, vueBuiltins } from '@jsonbloom/vue'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

function render(props: ViewerProps) {
  return renderToString(createSSRApp({
    render: () => h(JsonBloom, props),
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

it('groups color and link display kinds under their plugin IDs', () => {
  const data = {
    color: '#abc',
    colors: ['red', 'blue'],
    page: 'https://example.org/',
    avatar: 'https://example.org/profile',
    email: 'user@example.org',
  }
  const inspect = createInspector({
    builtins: [
      plugins.color(),
      plugins.url(),
    ],
  })
  assert.deepEqual(inspect(data).children().map(n => [n.pluginId, n.kind]), [
    ['color', 'color'],
    ['color', 'palette'],
    ['url', 'url'],
    ['url', 'image'],
    ['url', 'email'],
  ])
  const disabled = createInspector({
    plugins: [
      plugins.color({ disabled: true }),
      plugins.url({ disabled: true }),
    ],
  })
  assert.deepEqual(disabled(data).children().map(n => n.kind), [
    'string',
    'array',
    'string',
    'string',
    'string',
  ])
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
  assert.match(html, /jb-swatch/)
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
      { id: 'url', disabled: true },
      { id: 'chart', disabled: false },
    ],
    rules: { forced: 'color' },
  }
  const inspect = createInspector(options)
  assert.equal(inspect.getPlugin('color'), replacement())
  assert.equal(inspect.getPlugin('Custom color'), undefined)
  assert.equal(inspect.getPlugin('url'), undefined)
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
  assert.match(html, /jb-swatch/)
  assert.doesNotMatch(html, /href=|lazy content/)
})

it('leaves snippets as escaped strings without a user plugin', async () => {
  for (const builtins of [undefined, vueBuiltins]) {
    const html = await render({
      data: { code: 'function add(a,b){return a+b;}', body: '<script>alert(1)</script>' },
      builtins,
    })
    assert.match(html, /function add/)
    assert.match(html, /&lt;script&gt;/)
    assert.doesNotMatch(html, /<script>|<pre|aria-label="Format"/)
  }
})

it('loads both optional packages without a browser', async () => {
  const { codePlugin, codeProps } = await import('@jsonbloom/plugin-code')
  const { iconPlugin } = await import('@jsonbloom/plugin-icon')
  const inspect = createInspector({
    plugins: [
      iconPlugin(),
      codePlugin(),
    ],
  })
  for (const create of [iconPlugin, codePlugin]) {
    assert.equal(create({ disabled: true }).disabled, true)
    assert.equal(create().disabled, undefined)
  }
  const [icon, snippet] = inspect({ icon: 'hugeicons:paint-board', code: 'const answer = 42' }).children()
  assert.equal(icon.pluginId, 'icon')
  assert.match(iconPlugin().annotate(icon)?.image ?? '', /hugeicons\/paint-board\.svg/)
  assert.equal(snippet.pluginId, 'code')
  assert.equal(codeProps(snippet).language, 'JavaScript')
  const plain = inspect({ icon: 'palette' }).children()[0]
  assert.equal(iconPlugin().detect(plain), false)
  assert.equal(iconPlugin().annotate(plain), undefined)
  for (const value of ['unknown', 'constructor', '__proto__'])
    assert.notEqual(inspect({ icon: value }).children()[0].pluginId, 'icon')
})

it('resolves Iconify values independently of the field name', async () => {
  const { iconPlugin } = await import('@jsonbloom/plugin-icon')
  const plugin = iconPlugin()
  const inspect = createInspector({
    plugins: [plugin],
  })
  for (const value of [
    'i-hugeicons:moon-slow-wind',
    'hugeicons:moon-slow-wind',
    'i-hugeicons-moon-slow-wind',
    'hugeicons-moon-slow-wind',
    'mdi-light-home',
    'fluent-emoji-high-contrast-sun',
  ]) {
    const node = inspect({ weather: value }).children()[0]
    assert.equal(node.pluginId, 'icon')
    const image = plugin.annotate(node)?.image
    assert.ok(image)
    const url = new URL(image)
    assert.equal(url.origin, 'https://api.iconify.design')
    assert.equal(url.pathname, value.includes('hugeicons')
      ? '/hugeicons/moon-slow-wind.svg'
      : `/${value.replace(/-([a-z]+)$/, '/$1')}.svg`)
  }
  for (const value of [
    'unknown:moon',
    'i-unknown-moon',
    'mdi:',
    'mdi--home',
    'mdi:home:foo',
    'mdi:../home',
    'mdi:home?x',
    'mdi:<svg>',
    'palette',
  ]) {
    assert.notEqual(inspect({ weather: value }).children()[0].pluginId, 'icon')
  }
})
