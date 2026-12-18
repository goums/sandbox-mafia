import assert from 'node:assert/strict'
import { test } from 'node:test'
import { families } from '../city/families.js'
import { activity, combine, decode, states, timing } from '../city/feed.js'
import { Streets } from '../city/action.js'
import { demo } from '../fixtures/demo.js'
import { FORMAT, PROVIDER_IDS, STATES, validateDocument } from '../server/feed/spec.ts'
import { createFeedProducer } from '../server/feed/producer.ts'

test('the city and producer share every family and v1 column encoding', () => {
  const visible = families.map((f) => f.id)
  assert.deepEqual([...visible].sort(), PROVIDER_IDS.filter((id) => id !== 'avrea').sort())
  assert.deepEqual([families[13].id, families[13].i, families[13].j], ['groundbox', 3, 0])
  assert.deepEqual(states, STATES)
  const doc = demo(15).snapshot()
  const { units } = decode(doc)
  assert.deepEqual(
    units.map((u) => u.family),
    families,
  )
  const { zones, ...next } = doc
  const { z, k, ...columns } = doc.units
  next.format = FORMAT
  next.providers = PROVIDER_IDS.map(
    (id) => doc.providers.find((p) => p.id === id) ?? { id, status: 'ok', live: 0, recent: 0, at: 0 },
  )
  next.units = {
    ...columns,
    p: units.map((u) => PROVIDER_IDS.indexOf(u.family.id)),
    a: units.map((u) => u.ageBucket),
    e: units.map((u) => u.stoppedBucket),
  }
  validateDocument(next)
  assert.deepEqual(decode(next).units, units)
  doc.units.k[0] = 12
  assert.throws(() => decode(doc))
})

test('hidden provider units and stops never affect the roster, territory, notifications or fights', () => {
  const doc = demo(2).snapshot()
  doc.providers = [
    { id: 'avrea', status: 'ok' },
    { id: 'groundbox', status: 'ok' },
  ]
  const world = () => combine([decode(doc)])
  const before = world()
  assert.equal(before.stats.size, 15)
  assert.equal(before.units.size, 1)
  assert.equal(before.stats.get(families[13]).cpu, doc.units.c[1])
  const streets = new Streets(assert.fail, assert.fail)
  streets.update(before, 0)
  doc.units.s[0] = states.indexOf('stopped')
  doc.units.e[0] = Math.floor(Date.now() / 60000)
  const after = world()
  streets.update(after, 1)
  assert.deepEqual(activity(before, after), [])
  assert.equal(streets.cars.size, 1)
  assert.equal(after.stats.get(families[13]).recent, 0)
})

test('v1 times become approximate labels, even when merged with v2', () => {
  const now = Date.parse('2026-12-18T12:00:00Z')
  const doc = demo(4, now).snapshot(now)
  doc.units.a = [4, 5, 30, 120].map((min) => now / 60000 - min)
  doc.units.m = [0, 0.6, 1.9, 7.7]
  const legacy = decode(doc)
  assert.deepEqual(legacy.units.map(timing), ['under ~5 min', '~5–30 min', '~30 min–2 h', 'over ~2 h'])
  assert.deepEqual(
    legacy.units.map((u) => u.ram),
    [0, 0.5, 2, 8],
  )
  doc.units.s.fill(states.indexOf('stopped'))
  doc.units.e = [1, 5, 15, 31].map((min) => now / 60000 - min)
  assert.deepEqual(decode(doc).units.map(timing), [
    'under ~5 min ago',
    '~5–15 min ago',
    '~15–30 min ago',
    '~15–30 min ago',
  ])
  const v2 = {
    format: FORMAT,
    generatedAt: doc.generatedAt,
    providers: [{ id: 'boat', status: 'ok' }],
    units: { n: 1, id: [doc.units.id[0]], p: [0], s: [0], a: [0], e: [0], c: [1], m: [0.5] },
  }
  const { units, stats } = combine([legacy, decode(v2, 1)])
  assert.equal(units.size, 5)
  assert.equal(stats.get(families[0]).running, 2)
  const streets = new Streets(assert.fail, assert.fail)
  streets.update(combine([decode(v2)]), 0)
  const rotated = structuredClone(v2)
  rotated.units.id[0] = 'NewOpaqueId1'
  streets.update(combine([decode(rotated)]), 1)
  assert.equal(streets.cars.size, 1)
  assert.equal(streets.fights.length, 0)
  for (const [column, value] of [
    ['e', 1],
    ['e', 4],
    ['a', -1],
    ['a', 4],
    ['a', 1.5],
    ['s', 4],
  ]) {
    const invalid = structuredClone(v2)
    invalid.units[column][0] = value
    assert.throws(() => decode(invalid))
  }
})

test('a real v2 producer drives one hit, a parked wreck, then removal without another kill', async () => {
  let now = Date.parse('2026-12-18T12:00:00Z')
  const row = {
    id: 'private-sandbox',
    status: 'running',
    cpus: 2,
    memory_gb: 4.2,
    created_at: new Date(now - 10 * 60000).toISOString(),
    metadata: { name: 'private-job' },
  }
  let data = [row]
  const producer = createFeedProducer(
    { groundbox: 'synthetic-credential' },
    {
      fetchImpl: async () => Response.json({ data, next_cursor: null }),
      now: () => now,
      log: () => {},
    },
  )
  const hits = []
  const streets = new Streets(
    (e) => hits.push(e),
    () => {},
  )
  async function poll(t) {
    await producer.pollNow()
    const doc = JSON.parse(producer.snapshot.json)
    validateDocument(doc)
    assert.equal(doc.format, 'sandbox-activity-feed/v2')
    const snap = decode(doc)
    streets.update(combine([snap]), t)
    return snap
  }
  const [unit] = (await poll(0)).units
  assert.equal(unit.family.id, 'groundbox')
  assert.equal(unit.ram, 4)
  assert.equal(timing(unit), '~5–30 min')
  data = []
  now += 30000
  await poll(1)
  now += 301000
  const dead = await poll(2)
  assert.equal(hits.length, 1)
  assert.ok(dead.units[0].stoppedBucket)
  streets.step(9)
  assert.ok(streets.cars.get(unit.key).parked)
  const reloaded = new Streets(assert.fail, assert.fail)
  reloaded.update(combine([dead]), 0)
  assert.ok(reloaded.cars.get(unit.key).parked)
  now += 165000
  await poll(10)
  assert.equal(streets.cars.get(unit.key).stoppedBucket, 2)
  now += 31 * 60000
  await poll(11)
  now += 301000
  await poll(12)
  assert.equal(streets.cars.size, 0)
  assert.equal(hits.length, 1)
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
