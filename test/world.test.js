import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decode, combine, states } from '../city/feed.js'
import { demo } from '../fixtures/demo.js'
import { byId, families, neighbors } from '../city/families.js'
import { Streets, point, unitSize } from '../city/action.js'
import { height } from '../city/town.js'

const now = Date.parse('2026-12-16T18:43:30Z')
const build = (doc) => combine([decode(doc)])
test('demo documents have parallel columns and correct per-provider totals', () => {
  const fake = demo(300, now)
  let doc = fake.snapshot(now)
  assert.equal(doc.units.n, 300)
  for (let tick = 0; tick < 15; tick++) {
    assert.equal(doc.format, 'sandbox-activity-feed/v1')
    assert.equal(doc.providers.length, 15)
    assert.equal(doc.providers[13].id, 'groundbox')
    assert.equal(doc.providers[14].id, 'archil')
    assert.equal(doc.zones.length, 4)
    const w = build(doc)
    assert.equal(w.units.size, doc.units.n)
    for (const u of w.units.values()) {
      assert.match(u.id, /^[\w-]{12}$/)
      assert.ok(states.includes(u.state))
      assert.ok([0, 1, 2, 3].includes(u.ageBucket))
      assert.equal(u.stoppedBucket !== 0, u.state === 'stopped')
      for (const field of ['zone', 'kind', 'start', 'end']) assert.ok(!(field in u))
    }
    for (const p of doc.providers) {
      const stats = w.stats.get(byId.get(p.id))
      assert.equal(stats.recent, p.recent)
      assert.equal(stats.live, p.live)
    }
    doc = fake.tick(now + tick * 10000)
  }
})
test('provider and zone indexes are document-local, opaque ids never alias across feeds', () => {
  const a = demo(2, now).snapshot(now),
    b = structuredClone(a)
  b.providers = [{ id: 'future' }, { id: 'boat', status: 'disabled' }]
  b.zones[b.units.z[1]] = 'ci run'
  b.units.c[1] = 7
  const { stats, units } = combine([decode(a, 0), decode(b, 1)])
  assert.equal(units.size, 3)
  assert.equal(stats.get(byId.get('boat')).running, 2)
  assert.equal(stats.get(byId.get('boat')).cpu, 11)
  assert.equal(stats.get(byId.get('boat')).status, 'ok')
  assert.equal([...units.values()][2].family.id, 'boat')
  assert.ok(!JSON.stringify([...units.values()]).includes('ci run'))
  assert.equal(stats.get(byId.get('munito')).cpu, 2)
  b.units.k.pop()
  assert.throws(() => decode(b))
})
test('a live-to-stopped transition causes exactly one hit and the wreck expires', () => {
  const fake = demo(45, now)
  const doc = fake.snapshot(now)
  const events = []
  const streets = new Streets(
    (e) => events.push(e),
    () => {},
  )
  streets.update(build(doc), 0)
  assert.equal(events.length, 0)
  const id = doc.units.id[1]
  const stopped = build(fake.stop(id, now))
  streets.update(stopped, 1)
  streets.update(stopped, 2)
  assert.equal(events.length, 1)
  const [e] = events
  assert.ok(neighbors(e.f).includes(e.g))
  streets.step(6.8)
  assert.equal(streets.fights.length, 0)
  assert.equal(streets.cars.get(e.key).state, 'stopped')
  assert.equal(streets.cars.get(e.key).parked, true)
  streets.update(build(fake.tick(now + 31 * 60000)), 8)
  assert.ok(!streets.cars.has(e.key))
  assert.equal(events.length, 1)
})
test('skirmishes have a two-scene cap and never change activity', () => {
  const streets = new Streets(
    () => {},
    () => {},
  )
  const world = build(demo(300, now).snapshot(now))
  streets.update(world, 0)
  for (const f of families) streets.clash(0, f)
  assert.equal(streets.fights.length, 2)
  for (const { f, g } of streets.fights) assert.ok(neighbors(f).includes(g))
  streets.step(6)
  assert.equal(streets.fights.length, 0)
  for (const [key, u] of world.units) assert.equal(streets.cars.get(key).state, u.state)
})
test('a burst of stops is staged rather than dropped or played all at once', () => {
  const fake = demo(15, now)
  const doc = fake.snapshot(now)
  const events = []
  const streets = new Streets(
    (e) => events.push(e),
    () => {},
  )
  streets.update(build(doc), 0)
  fake.stop(doc.units.id[1], now)
  fake.stop(doc.units.id[2], now)
  streets.update(build(fake.stop(doc.units.id[3], now)), 1)
  assert.equal(streets.fights.length, 2)
  streets.step(6.9)
  assert.equal(streets.fights.length, 1)
  assert.equal(new Set(events.map((e) => e.key)).size, 3)
})
test('running territory and vehicle scales respond to resources', () => {
  for (const f of families) assert.ok(height(f, 16) > height(f, 1))
  assert.ok(unitSize({ cpu: 8, ram: 16 }) > unitSize({ cpu: 1, ram: 4 }))
})
test('hits near a waterfront corner approach along the same street', () => {
  const f = byId.get('munito')
  const streets = new Streets(
    () => {},
    () => {},
  )
  for (const phase of [0.002, 0.249, 0.251, 0.49, 0.501, 0.749, 0.751, 0.999]) {
    const old = { ...point(f, phase), phase }
    streets.fights = []
    const event = streets.start(f, byId.get('briq'), 1, { key: 'unit' }, old)
    assert.equal(event.foe.dir, old.dir)
    assert.ok(Math.abs(event.foe.x - event.x) > 75)
  }
})
