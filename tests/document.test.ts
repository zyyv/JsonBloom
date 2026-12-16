import { strict as assert } from 'node:assert'
import { it } from 'node:test'
import { errorLocation, jsonPath, searchDocument } from '../playground/src/document'

it('locates invalid JSON even when the engine omits the position', () => {
  for (const [source, expected] of [
    ['{\n"x": }', 'Line 2, column 6'],
    ['[true, null, {}, {"a":[]},]', 'Line 1, column 27'],
    ['{\r\n"key":', 'Line 2, column 7'],
  ]) {
    assert.equal(errorLocation(source, new Error('Invalid JSON')), expected)
  }
})

it('searches past yield boundaries, including keys and unusual paths', () => {
  const rows = Array.from({ length: 10001 }, (_, i) => ({ id: i }))
  const matches = [
    ...searchDocument({ rows }, '10000'),
  ].filter(Boolean)
  assert.deepEqual(matches, [
    [0, 10000, 0],
  ])
  assert.deepEqual([
    ...searchDocument({
      a: { Needle: false },
    }, 'needle'),
  ], [
    [0, 0],
  ])
  assert.equal(jsonPath(['x.y', 'a', 1]), '$["x.y"].a[1]')
})
