import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Streets, point } from '../city/action.js'
import { byId, slope } from '../city/families.js'
import { decode, combine } from '../city/feed.js'
import { demo } from '../fixtures/demo.js'

const munito = byId.get('munito')
const boat = byId.get('boat')
const localY = (pos) => (pos.y - (Math.abs(pos.x) < 100 && pos.y > 270 ? 12 : 0)) / slope / 2 - pos.x / 2

test('a hit moves through a bend, slows down, and leaves the wreck where the crash ended', () => {
  const cues = []
  const streets = new Streets(
    () => {},
    (name) => cues.push(name),
  )
  const sample = demo(45)
  const doc = sample.snapshot()
  streets.update(combine([decode(doc)]), 0)
  const victim = [...streets.cars.values()].find((u) => u.family === munito && u.state === 'running')
  Object.assign(victim, { phase: 0.13 }, point(munito, 0.13))
  streets.update(combine([decode(sample.stop(victim.id))]), 0)
  const e = streets.fights[0]
  const headings = new Set()
  const measure = (a, b) => {
    streets.step(a)
    const { x, y } = e
    streets.step(b)
    return Math.hypot(e.x - x, e.y - y)
  }
  for (let i = 0; i < 120; i++) {
    streets.step(i / 60)
    headings.add(e.dir)
  }
  assert.ok(headings.size > 1)
  const running = measure(2.1, 2.3)
  const beat = measure(2.9, 3.1)
  assert.ok(beat < running * 0.35)
  for (let t = 3.12; t < 8; t += 0.03) streets.step(t)
  assert.equal(streets.fights.length, 0)
  assert.equal(streets.aftermath[0], e)
  const wreck = streets.cars.get(victim.key)
  assert.equal(wreck.state, 'stopped')
  assert.ok(Math.hypot(e.police.x - wreck.x, e.police.y - wreck.y) < 140)
  assert.ok(Math.hypot(e.ambulance.x - wreck.x, e.ambulance.y - wreck.y) < 140)
  for (const cue of ['burst', 'rev', 'skid', 'tyre', 'crash', 'hit', 'police', 'ambulance'])
    assert.ok(cues.includes(cue), cue)
  streets.step(12)
  assert.equal(streets.aftermath.length, 0)
  assert.ok(Math.hypot(e.x - wreck.x, e.y - wreck.y) < 0.01)
})

test('Boat skirmishes pair one launch with one car on opposite sides of the seawall', () => {
  const streets = new Streets(
    () => {},
    () => {},
  )
  const scene = streets.clash(0, boat)
  assert.ok(scene.shore)
  assert.equal(scene.f, boat)
  assert.notEqual(scene.g, boat)
  for (let t = 0; t <= 5; t += 0.1) {
    streets.step(t)
    assert.ok(localY(scene) > 190)
    assert.ok(localY(scene.foe) < 190)
  }
})

test('a stopped launch stays on the water and brings the ambulance to dry land', () => {
  const s = new Streets(
    () => {},
    () => {},
  )
  const feed = demo(30)
  const { units } = feed.snapshot()
  s.update(combine([decode(feed.snapshot())]), 0)
  s.update(combine([decode(feed.stop(units.id[0]))]), 0)
  const event = s.fights[0]
  assert.equal(event.f, boat)
  for (let t = 0; t < 8; t += 0.1) {
    s.step(t)
    assert.ok(localY(event) > 190)
    assert.ok(localY(event.foe) < 190)
    assert.ok(localY(event.ambulance) < 190)
  }
  s.step(12)
  assert.equal(s.cars.get(event.key).state, 'stopped')
  assert.ok(localY(s.cars.get(event.key)) > 190)
})
