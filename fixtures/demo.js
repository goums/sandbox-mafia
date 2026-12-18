import { families } from '../city/families.js'

const fields = ['id', 'p', 's', 'c', 'm', 'z', 'k', 'a', 'e']
const format = 'sandbox-activity-feed/v1'
const iso = (now) => new Date(now).toISOString().replace(/\.\d{3}Z$/, 'Z')
export function demo(size = 106, now = Date.now()) {
  const providers = families.map(({ id }) => ({ id, status: 'ok', live: 0, recent: 0, at: 0 }))
  const zones = ['night shift', 'downtown', 'the docks', 'back office']
  const cars = []
  let serial = 0
  function add(p, state, at) {
    serial++
    const id = [73856093, 19349663, 83492791]
      .map((n) => ((Math.imul(serial, n) >>> 0) % 1679616).toString(36).padStart(4, '0'))
      .join('')
    cars.push({
      id,
      p,
      s: state,
      c: [2, 4, 2, 8, 1, 4, 16][serial % 7],
      m: [4, 8, 8, 16, 2, 12, 32][serial % 7],
      z: serial % 4,
      k: 7,
      a: at,
      e: state === 4 ? at + 1 : 0,
    })
  }
  const minute = Math.floor(now / 60000)
  const dist = [...families.map((f) => f.index), 1, 4, 0, 6, 2, 1, 11, 7, 8]
  for (let i = 0; i < size; i++)
    add(
      dist[i % dist.length],
      i % 19 === 12 ? 5 : i % 15 === 5 ? 2 : i % 23 === 9 ? 4 : i % 17 === 7 ? 1 : 0,
      minute - 2 - (i % 20),
    )
  function snapshot(at = Date.now()) {
    for (const p of providers) {
      p.live = p.recent = 0
      p.at = Math.floor(at / 60000)
    }
    const units = { n: cars.length, ...Object.fromEntries(fields.map((k) => [k, cars.map((c) => c[k])])) }
    for (const c of cars) providers[c.p][c.s === 4 ? 'recent' : 'live']++
    return {
      format,
      generatedAt: iso(at),
      intervalSeconds: 10,
      recentMinutes: 30,
      zones,
      providers: providers.map((p) => ({ ...p })),
      units,
    }
  }
  function stop(id, at = Date.now()) {
    const c = cars.find((c) => c.id === id)
    if (c && c.s !== 4) {
      c.s = 4
      c.e = Math.floor(at / 60000)
    }
    return snapshot(at)
  }
  function tick(at = Date.now()) {
    const m = Math.floor(at / 60000)
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i]
      if (c.s === 4 && c.e < m - 30) cars.splice(i, 1)
      else if (c.s === 1) c.s = 0
      else if (c.s === 3) stop(c.id, at)
    }
    const running = cars.filter((c) => c.s === 0)
    const sleeping = cars.filter((c) => c.s === 2)
    if (sleeping.length && Math.random() < 0.28) sleeping[Math.floor(Math.random() * sleeping.length)].s = 0
    if (running.length && Math.random() < 0.62)
      running[Math.floor(Math.random() * running.length)].s = Math.random() < 0.25 ? 2 : 3
    if (cars.filter((c) => c.s !== 4).length < size) add(Math.floor(Math.random() * families.length), 1, m)
    return snapshot(at)
  }
  return { snapshot, stop, tick }
}
