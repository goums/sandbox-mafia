import assert from 'node:assert/strict'
import { test } from 'node:test'
import { families } from '../city/families.js'
import { combine, decode, kinds, states } from '../city/feed.js'
import { Streets } from '../city/action.js'
import { demo } from '../fixtures/demo.js'
import { KINDS, PROVIDER_IDS, STATES, validateDocument } from '../server/feed/spec.ts'

test('the city and producer share every family and v1 column encoding', () => {
  assert.deepEqual(
    families.map((f) => f.id),
    PROVIDER_IDS,
  )
  assert.deepEqual(states, STATES)
  assert.deepEqual(kinds, KINDS)
  const doc = demo(16).snapshot()
  validateDocument(doc)
  const { units } = decode(doc)
  assert.deepEqual(
    units.map((u) => u.family),
    families,
  )
})

test('a quiet city does not invent skirmishes between sleeping crews', () => {
  const doc = demo(16).snapshot()
  doc.units.s.fill(states.indexOf('sleeping'))
  doc.units.e.fill(0)
  const streets = new Streets(assert.fail, assert.fail)
  streets.update(combine([decode(doc)]), 0)
  for (let t = 0; t <= 120; t++) streets.step(t)
  assert.equal(streets.cars.size, 16)
  assert.equal(streets.fights.length, 0)
})
