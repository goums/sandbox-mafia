import { families, byId } from './families.js'

export const states = ['running', 'deploying', 'sleeping', 'stopping', 'stopped', 'error']
export const kinds = [
  'none',
  'project',
  'repo',
  'env',
  'run',
  'stack',
  'template',
  'fleet',
  'workspace',
  'org',
  'prefix',
  'other',
]
const fields = ['id', 'p', 's', 'c', 'm', 'z', 'k', 'a', 'e']
const format = 'sandbox-activity-feed/v1'

export function decode(doc, slot = 0) {
  const { units: u, providers, zones } = doc
  if (
    doc.format !== format ||
    !Array.isArray(providers) ||
    !Array.isArray(zones) ||
    !Number.isInteger(u?.n) ||
    u.n < 0 ||
    !fields.every((k) => Array.isArray(u[k]) && u[k].length === u.n)
  )
    throw Error('Unreadable feed')
  const units = []
  for (let i = 0; i < u.n; i++) {
    const family = byId.get(providers[u.p[i]]?.id)
    if (!family) continue
    const state = states[u.s[i]],
      zone = zones[u.z[i]],
      kind = kinds[u.k[i]],
      id = u.id[i]
    if (
      !state ||
      typeof zone !== 'string' ||
      !kind ||
      typeof id !== 'string' ||
      !/^[\w-]{12}$/.test(id) ||
      ![u.c[i], u.m[i], u.a[i], u.e[i]].every((n) => Number.isFinite(n) && n >= 0)
    )
      throw Error('Invalid unit')
    units.push({
      key: `${slot}:${family.id}:${id}`,
      id,
      family,
      state,
      zone,
      kind,
      cpu: u.c[i],
      ram: u.m[i],
      start: u.a[i],
      end: u.e[i],
    })
  }
  return { units, providers }
}

export function combine(snapshots) {
  const stats = new Map(
    families.map((f) => [f, { running: 0, cpu: 0, recent: 0, live: 0, status: 'offline' }]),
  )
  const units = new Map()
  const order = ['offline', 'disabled', 'ok', 'auth', 'error']
  for (const snap of snapshots) {
    if (!snap) continue
    for (const p of snap.providers) {
      const s = stats.get(byId.get(p.id))
      if (s && order.indexOf(p.status) > order.indexOf(s.status)) s.status = p.status
    }
    for (const u of snap.units) {
      units.set(u.key, u)
      const s = stats.get(u.family)
      if (u.state === 'stopped') s.recent++
      else s.live++
      if (u.state === 'running') {
        s.running++
        s.cpu += u.cpu
      }
    }
  }
  return { stats, units }
}

export function activity(previous, current) {
  const changes = []
  for (const unit of current.units.values()) {
    const old = previous.units.get(unit.key)
    if (old?.state === unit.state || unit.state === 'stopped') continue
    if (unit.state === 'sleeping')
      changes.push({ kind: 'moon', label: 'Lying low', f: unit.family, key: unit.key })
    else if (!old || (unit.state === 'running' && old.state === 'sleeping'))
      changes.push({
        kind: 'car',
        label: old ? 'Back on the job' : 'New arrival',
        f: unit.family,
        key: unit.key,
      })
  }
  for (const f of families) {
    const count = current.stats.get(f).running,
      delta = count - previous.stats.get(f).running
    if (delta)
      changes.push({
        f,
        kind: delta > 0 ? 'up' : 'down',
        label: delta > 0 ? 'Family grows' : 'Family shrinks',
        detail: `${count} running`,
      })
  }
  const leader = (world) =>
    families.reduce((a, b) => (world.stats.get(b).running > world.stats.get(a).running ? b : a))
  const f = leader(current)
  if (current.stats.get(f).running && (f !== leader(previous) || !previous.stats.get(f).running))
    changes.push({ f, kind: 'crown', label: 'Takes the lead', detail: '#1 in Vibe City' })
  return changes.slice(-5)
}

export function subscribe(urls, receive) {
  const slots = urls.map(() => ({ delay: 30000 }))
  const controller = new AbortController()
  async function poll(url, i) {
    const s = slots[i]
    try {
      const response = await fetch(url, {
        cache: 'no-cache',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      })
      if (!response.ok && !(response.status === 304 && s.data)) throw Error('No snapshot')
      const tag = response.headers.get('ETag')
      if (response.status !== 304 && (!tag || tag !== s.tag)) {
        const doc = await response.json()
        s.data = decode(doc, i)
        s.delay = Math.max(10, Number(doc.intervalSeconds) || 30) * 1000
        s.tag = tag
        s.generated = Date.parse(doc.generatedAt)
      }
      s.failed = Date.now() - s.generated > Math.max(120000, 4 * s.delay)
    } catch {
      s.failed = true
    }
    if (controller.signal.aborted) return
    s.timer = setTimeout(() => poll(url, i), s.delay)
    receive(
      combine(slots.map((a) => a.data)),
      slots.every((a) => a.failed)
        ? 'offline'
        : slots.some((a) => a.failed)
          ? 'partial'
          : slots.every((a) => a.data)
            ? 'online'
            : 'connecting',
    )
  }
  urls.forEach(poll)
  return () => {
    controller.abort()
    slots.forEach((s) => clearTimeout(s.timer))
  }
}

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
  const dist = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 4, 0, 6, 2, 1, 11, 7, 8]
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
    if (cars.filter((c) => c.s !== 4).length < size) add(Math.floor(Math.random() * 15), 1, m)
    return snapshot(at)
  }
  return { snapshot, stop, tick }
}
