import { test } from 'node:test'
import assert from 'node:assert/strict'
import { point, Streets } from '../city/action.js'
import { byId, slope } from '../city/families.js'
import { combine, decode } from '../city/feed.js'

const boat = byId.get('boat')
function water(pos) {
  const sum = (pos.y - 12) / slope
  const u = (sum + pos.x) / 2,
    v = (sum - pos.x) / 2
  assert.ok(u > -150 && v > 190)
  assert.ok(u > 127 || v > 362)
  if (v < 464) for (const pier of [-99, 0, 99]) assert.ok(Math.abs(u - pier) > 13)
  return [u, v]
}
function fleet(...states) {
  const units = { n: states.length, s: states }
  units.id = states.map((_, i) => `harbor${String(i).padStart(6, '0')}`)
  units.e = states.map((s) => Number(s === 4))
  for (const k of ['p', 'c', 'm', 'a']) units[k] = states.map(() => 0)
  return combine([
    decode({
      format: 'sandbox-activity-feed/v2',
      generatedAt: new Date().toISOString(),
      providers: [{ id: 'boat', status: 'ok' }],
      units,
    }),
  ])
}

test('the harbor loop follows the seawall, pauses between the piers and stays in water', () => {
  let alongside = 0,
    moored = 0
  for (let i = 0; i < 1000; i++) {
    const pos = point(boat, i / 1000)
    const [u, v] = water(pos)
    if (v < 290) alongside++
    if (pos.moored) {
      assert.ok(u < -13 && u > -86 && v < 450)
      moored++
    }
    assert.ok(v < 540)
  }
  assert.ok(alongside > 300)
  assert.ok(moored > 20)
})

test('real stops bring water crews to separate wrecks without adding feed units or replaying old hits', () => {
  const hits = []
  const streets = new Streets(
    (e) => hits.push(e),
    () => {},
  )
  streets.update(fleet(0, 0, 2, 4), 0)
  assert.equal(hits.length, 0)
  const stopped = fleet(4, 4, 2, 4)
  streets.update(stopped, 1)
  streets.update(stopped, 2)
  assert.equal(hits.length, 2)
  for (let i = 0; i <= 90; i++) {
    streets.step(1 + i / 10)
    for (const e of hits) {
      water(e)
      water(e.policeBoat)
      water(e.medicBoat)
    }
  }
  for (const e of hits) {
    const wreck = streets.cars.get(e.key)
    assert.ok(water(wreck)[1] < 240)
    for (const responder of [e.policeBoat, e.medicBoat])
      assert.ok(Math.hypot(responder.x - wreck.x, responder.y - wreck.y) < 100)
  }
  streets.step(13)
  assert.equal(streets.cars.size, 4)
  assert.equal(new Set([...streets.cars.values()].map((c) => `${c.x}:${c.y}`)).size, 4)
  streets.update(fleet(), 14)
  assert.equal(streets.cars.size, 0)
})
