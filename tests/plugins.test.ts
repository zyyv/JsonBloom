import type { NodeProps, ViewerProps } from '@superjson/vue'
import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { builtins, createInspector, definePlugin, plugins } from '@superjson/core'
import { defineVuePlugin, SuperJson, vueBuiltins } from '@superjson/vue'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

function render(props: ViewerProps) {
  return renderToString(createSSRApp({
    render: () => h(SuperJson, props),
  }))
}

it('lists every default detector by name in registration order', () => {
  const inspect = createInspector()
  assert.deepEqual(Object.keys(plugins), builtins.map(plugin => plugin.name))
  for (const [name, plugin] of Object.entries(plugins))
    assert.equal(inspect.getPlugin(name), plugin)
  assert.equal(inspect.getPlugin('status'), undefined)
  assert.equal(createInspector({
    builtins: [plugins.color],
  })('#abc').kind, 'color')
})

it('keeps registrations local and breaks ties in registration order', () => {
  const first = definePlugin({
    name: 'first',
    detect: ({ type }) => type === 'string',
  })
  const inspect = createInspector({
    plugins: [
      first,
      {
        name: 'second',
        detect: () => 100,
      },
    ],
  })
  assert.equal(inspect('#abc').kind, 'first')
  assert.equal(inspect.getPlugin('first'), first)
  assert.equal(createInspector()('#abc').kind, 'color')
  assert.equal(createInspector({ builtins: [] })('#abc').kind, 'string')
  assert.equal(createInspector({
    plugins: [
      first,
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
      color,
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
    disabled: ['color'],
  })(input).children()[0].kind, 'number')
})

it('binds views to the selected plugin and preserves explicit renderer overrides', async () => {
  const plugin = defineVuePlugin({
    name: 'url',
    detect: ({ type }) => type === 'string',
    renderer: ({ node }: NodeProps) => h('b', node.text),
  })
  const props = {
    data: 'local',
    plugins: [plugin],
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
    plugins: [plugin],
  })
  assert.match(html, /<i>1<\/i>.*<i>2<\/i>/)
  assert.match(html, /numbers<\/button>/)
  assert.match(html, /sj-swatch/)
  assert.doesNotMatch(html, /href=|lazy content/)
})
