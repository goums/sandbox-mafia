import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { Streets } from '../city/action.js'
import { families } from '../city/families.js'
import { activity, combine, decode } from '../city/feed.js'
import { demo } from '../fixtures/demo.js'
import { variation } from '../city/sound.js'
import { height, tier } from '../city/town.js'

test('every quarter has four distinct rooflines based only on the running count', () => {
  assert.deepEqual([0, 1, 2, 3, 6, 7, 300].map(tier), [0, 1, 1, 2, 2, 3, 3])
  for (const family of families) {
    const levels = [0, 1, 3, 7].map((count) => height(family, count))
    assert.ok(
      levels.every((h, i) => !i || h > levels[i - 1]),
      family.name,
    )
  }
})

test('the city log reports arrivals, sleep, changes in size and a new leader once', () => {
  const doc = demo(2).snapshot()
  const snapshot = () => combine([decode(doc)])
  const before = snapshot()
  assert.deepEqual(activity(before, snapshot()), [])
  doc.units.s[0] = 2
  const after = snapshot()
  const reports = activity(before, after)
  assert.deepEqual(
    reports.map((e) => e.kind),
    ['moon', 'down', 'crown'],
  )
  assert.equal(reports[2].f.id, 'munito')
  assert.ok(after.units.has(reports[0].key))
  assert.deepEqual(activity(after, after), [])
  const arrivals = activity(combine([]), before)
  assert.deepEqual(
    arrivals.map((e) => e.kind),
    ['car', 'car', 'up', 'up', 'crown'],
  )
  assert.equal(activity(combine([]), combine([decode(demo(300).snapshot())])).length, 5)
})

test('provider failures and recovery stay quiet without reclassifying individual sandbox errors', () => {
  const family = families.find((f) => f.id === 'runcloud')
  const doc = demo(1).snapshot()
  doc.units.p[0] = family.index
  const healthy = combine([decode(doc)])
  const failed = demo(0).snapshot()
  failed.providers[family.index].status = 'error'
  const offline = combine([decode(failed)])
  assert.equal(offline.stats.get(family).status, 'offline')
  assert.ok(offline.stats.get(family).temporarilyOffline)
  assert.deepEqual(activity(healthy, offline), [])
  assert.deepEqual(activity(offline, healthy), [])
  assert.equal(healthy.stats.get(family).status, 'ok')
  assert.equal(failed.providers[family.index].status, 'error')
  doc.units.s[0] = 5
  assert.equal(decode(doc).units[0].state, 'error')
})

test('a stop produces timed combat bulletins through the arrival of both responders', () => {
  const sample = demo(15)
  const log = []
  const streets = new Streets(
    (scene) => log.push([scene, 'start']),
    () => {},
    () => true,
    (scene, kind) => log.push([scene, kind]),
  )
  const doc = sample.snapshot()
  streets.update(combine([decode(doc)]), 0)
  streets.update(combine([decode(sample.stop(doc.units.id[2]))]), 1)
  for (let i = 0; i <= 180; i++) streets.step(1 + i * 0.05)
  assert.deepEqual(
    log.map(([, kind]) => kind),
    ['start', 'gun', 'crash', 'skull', 'siren', 'cross'],
  )
  assert.ok(log.every(([scene]) => scene === log[0][0]))
  assert.equal(streets.fights.length, 0)
})

test('sound choices never repeat immediately, even across interleaved effects', () => {
  const last = new Map()
  for (let i = 0; i < 50; i++) {
    for (const name of ['skid', 'burst', 'police', 'ambulance', 'rev', 'crash', 'tyre', 'horn', 'hit']) {
      const index = variation(name)
      assert.ok(Number.isInteger(index) && index >= 0 && index < 4)
      assert.notEqual(index, last.get(name))
      last.set(name, index)
    }
  }
})

test('the complete WebP budget includes all tiers and the 64-frame volume atlas', async () => {
  const folder = new URL('../city/', import.meta.url)
  const names = (await readdir(folder)).filter((n) => n.endsWith('.webp'))
  const sizes = new Map()
  let bytes = 0
  for (const name of names) {
    const data = await readFile(new URL(name, folder))
    sizes.set(name, [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1])
    bytes += data.length
  }
  assert.deepEqual(sizes.get('fireball.webp'), [8 * 320, 8 * 384])
  for (const i of [0, 1]) assert.deepEqual(sizes.get(`stores-${i}.webp`), [4 * 352, 4 * 352])
  for (const i of [0, 1, 3]) assert.ok(sizes.has(`pier-${i}.webp`))
  for (const i of [0, 1, 3, 'marina', 'mill', 'villa', 'yard', 'garden'])
    assert.ok(sizes.has(`grounds-${i}.webp`))
  assert.ok(bytes < 8_000_000, `${bytes} bytes`)
})
