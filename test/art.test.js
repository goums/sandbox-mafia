import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { families } from '../city/families.js'

test('the published art includes every district, landscape and fleet layer within the asset budget', async () => {
  const names = [
    'waterfront',
    'buoy',
    'fleet',
    'people',
    'civic',
    'hydrant',
    ...Array.from({ length: 6 }, (_, i) => `outer-${i}`),
    ...families.flatMap((f) => [`hq-${f.index}`, `yard-${f.index}`]),
  ]
  let bytes = 0
  for (const name of names) {
    const image = await readFile(new URL(`../city/${name}.webp`, import.meta.url))
    assert.equal(image.toString('ascii', 8, 12), 'WEBP', name)
    assert.equal(image.readUInt32LE(4) + 8, image.length, name)
    if (name === 'fleet') {
      assert.equal(image.toString('ascii', 12, 16), 'VP8X')
      assert.equal(image.readUIntLE(24, 3) + 1, 272 * 6)
      assert.equal(image.readUIntLE(27, 3) + 1, 240 * (families.length + 3))
    }
    bytes += image.length
  }
  assert.ok(bytes < 8_000_000, `${bytes} bytes of baked art`)
})
