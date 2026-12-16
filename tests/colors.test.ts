import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { colorPaint, createInspector, describeColor, isColor } from '@jsonbloom/core'

it('accepts mixed color models and preserves the exact JSON source', () => {
  const values = [
    '#abc',
    '#abcd',
    '#ABCDEF',
    '#12345678',
    'red',
    'transparent',
    'rgb(20% 5% 0%)',
    'rgba(255,0,0,.4)',
    'hsl(160 60% 40%)',
    'hsb(30, 55%, 80%)',
    'lab(45% 20 15)',
    'lch(50% 30 180)',
    'oklab(60% .1 .1)',
    'oklch(62% 0.18 270)',
  ]
  const node = createInspector()(values)
  assert.equal(node.kind, 'palette')
  assert.deepEqual(node.children().map(c => c.text), values)
  for (const value of values) {
    assert.ok(isColor(value))
    assert.match(colorPaint(value), /^#[\da-f]+$/i)
    assert.equal(describeColor(value).shades.length, 11)
  }
})
it('avoids treating IDs, malformed functions and arbitrary CSS as color values', () => {
  for (const value of [
    null,
    123,
    'bad',
    'abc',
    '2026',
    '123456',
    '#abcde',
    'var(--x)',
    'currentColor',
    'url(a)',
    'rgb(1 2)',
    '#fff; background:url(a)',
  ])
    assert.equal(isColor(value), false, String(value))
  assert.equal(createInspector()(['red', 'not-a-color']).kind, 'array')
  assert.equal(createInspector({
    plugins: [
      { id: 'color', disabled: true },
    ],
  })('red').kind, 'string')
  assert.equal(createInspector({
    rules: { id: 'color' },
  })({ id: 'abc' }).children()[0].kind, 'string')
})
it('converts colors, preserves alpha, and compares black and white text', () => {
  const red = describeColor('rgba(255, 0, 0, 0.5)')
  assert.equal(red.formats.HEX, '#FF000080')
  assert.equal(red.formats.HSL, 'hsl(0 100% 50% / 50%)')
  assert.equal(red.formats.RGB, 'rgb(255 0 0 / 50%)')
  assert.equal(red.opacity, 50)
  assert.match(red.formats.OKLCH, /50%\)$/)
  assert.equal(describeColor('#000').white, 21)
  assert.equal(describeColor('transparent').black, 21)
  assert.equal(describeColor('#fff').white, 1)
  assert.deepEqual(red.shades.map(({ step }) => step), [
    '50',
    '100',
    '200',
    '300',
    '400',
    '500',
    '600',
    '700',
    '800',
    '900',
    '950',
  ])
})
