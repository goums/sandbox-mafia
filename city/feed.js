import { families, byId } from './families.js'

export const states = ['running', 'deploying', 'sleeping', 'stopping', 'stopped', 'error']
const ages = ['under ~5 min', '~5–30 min', '~30 min–2 h', 'over ~2 h']
const stops = ['', 'under ~5 min', '~5–15 min', '~15–30 min']
const fields = ['id', 'p', 's', 'c', 'm', 'a', 'e']
const legacyFields = [...fields, 'z', 'k']

export function timing({ ageBucket, stoppedBucket }) {
  return stoppedBucket ? `${stops[stoppedBucket]} ago` : (ages[ageBucket] ?? 'Unknown')
}

function legacyUnit(now, start, end, state, gb) {
  const age = now - start
  const since = now - end
  return {
    ram: !gb ? 0 : gb < 1 ? Math.max(0.5, Math.round(gb * 2) / 2) : Math.round(gb),
    ageBucket: !start ? undefined : age < 5 ? 0 : age < 30 ? 1 : age < 120 ? 2 : 3,
    stoppedBucket: state !== 'stopped' ? 0 : !end ? 3 : since < 5 ? 1 : since < 15 ? 2 : 3,
  }
}

export function decode(doc, slot = 0) {
  const { units: u, providers, format } = doc
  const legacy = format === 'sandbox-activity-feed/v1'
  const columns = legacy ? legacyFields : fields
  const generated = Date.parse(doc.generatedAt)
  if (
    (!legacy && format !== 'sandbox-activity-feed/v2') ||
    !Number.isFinite(generated) ||
    !Array.isArray(providers) ||
    (legacy && !Array.isArray(doc.zones)) ||
    !Number.isInteger(u?.n) ||
    u.n < 0 ||
    u.n > 50000 ||
    !columns.every((k) => Array.isArray(u[k]) && u[k].length === u.n)
  )
    throw Error('Unreadable feed')
  const units = []
  for (let i = 0; i < u.n; i++) {
    const family = byId.get(providers[u.p[i]]?.id)
    if (!family) continue
    const state = states[u.s[i]],
      id = u.id[i]
    const a = u.a[i],
      e = u.e[i],
      ram = u.m[i]
    if (
      !Number.isInteger(u.s[i]) ||
      !state ||
      typeof id !== 'string' ||
      !/^[\w-]{12}$/.test(id) ||
      ![u.c[i], a, e].every((n) => Number.isInteger(n) && n >= 0) ||
      u.c[i] > 4096 ||
      !Number.isFinite(ram) ||
      ram < 0 ||
      ram > 65536 ||
      (legacy &&
        (typeof doc.zones[u.z[i]] !== 'string' || !Number.isInteger(u.k[i]) || u.k[i] < 0 || u.k[i] > 11)) ||
      (!legacy && (a >= ages.length || e >= stops.length || (state === 'stopped') !== Boolean(e)))
    )
      throw Error('Invalid unit')
    units.push({
      key: `${slot}:${family.id}:${id}`,
      id,
      family,
      state,
      cpu: u.c[i],
      ...(legacy ? legacyUnit(generated / 60000, a, e, state, ram) : { ageBucket: a, stoppedBucket: e, ram }),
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
      if (u.stoppedBucket) s.recent++
      else s.live++
      if (u.state === 'running') {
        s.running++
        s.cpu += u.cpu
      }
    }
  }
  for (const s of stats.values()) {
    if (s.status === 'error') {
      s.status = 'offline'
      s.temporarilyOffline = true
    }
  }
  return { stats, units }
}

export function activity(previous, current) {
  const changes = []
  const interrupted = (f) =>
    previous.stats.get(f).temporarilyOffline || current.stats.get(f).temporarilyOffline
  for (const unit of current.units.values()) {
    const old = previous.units.get(unit.key)
    if (old?.state === unit.state || unit.state === 'stopped' || interrupted(unit.family)) continue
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
    if (delta && !interrupted(f))
      changes.push({
        f,
        kind: delta > 0 ? 'up' : 'down',
        label: delta > 0 ? 'Family grows' : 'Family shrinks',
        detail: `${count} running`,
      })
  }
  const leader = (world) =>
    families.reduce((a, b) => (world.stats.get(b).running > world.stats.get(a).running ? b : a))
  const f = leader(current),
    last = leader(previous)
  if (
    current.stats.get(f).running &&
    !interrupted(f) &&
    !interrupted(last) &&
    (f !== last || !previous.stats.get(f).running)
  )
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
