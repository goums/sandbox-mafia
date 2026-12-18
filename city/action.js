import { families, neighbors, slope } from './families.js'
import { xy } from './ink.js'

export const clamp = (x, l = 0, h = 1) => Math.max(l, Math.min(h, x))
export function point(f, phase, parked = false) {
  const boat = f.id === 'boat'
  const r = parked ? 136 : 154
  const path = boat
    ? [
        [-101, 157],
        [154, 157],
        [154, 310],
        [-101, 310],
      ]
    : [
        [-r, -r],
        [r, -r],
        [r, r],
        [-r, r],
      ]
  const t = (((phase % 1) + 1) % 1) * 4,
    k = Math.floor(t),
    [a, b] = path[k],
    [x, y] = path[(k + 1) % 4]
  const [u, v] = xy(a + (x - a) * (t - k), b + (y - b) * (t - k))
  return { x: f.x + u, y: f.y + v + (boat ? 12 : 0), dir: k }
}
export function unitSize(u) {
  return clamp(0.75 + Math.log2(1 + u.cpu + u.ram / 3) * 0.125, 0.83, 1.56)
}
function opposing(f, g) {
  return g.i > f.i ? 0.375 : g.i < f.i ? 0.875 : g.j > f.j ? 0.625 : 0.125
}
function openCurb(cars, car, origin, sign) {
  const edge = sign === 1 ? 0.645 : 0.355
  if (!car) return Math.floor(origin) + edge
  const occupied = []
  for (const other of cars.values()) {
    if (other !== car && other.family === car.family && other.parked)
      occupied.push((other.curb ?? other.phase) % 1)
  }
  const slots = (
    sign === 1
      ? [0.645, 0.605, 0.685, 0.565, 0.715, 0.445, 0.405, 0.365, 0.325, 0.285]
      : [0.355, 0.395, 0.315, 0.435, 0.285, 0.555, 0.595, 0.635, 0.675, 0.715]
  ).filter((s) => sign * (s - (origin % 1)) > 0.16)
  const gap = (n) => Math.min(...occupied.map((a) => Math.abs(n - a)))
  const finish = slots.find((s) => gap(s) > 0.031) ?? slots.reduce((a, b) => (gap(a) > gap(b) ? a : b))
  return Math.floor(origin) + finish
}
export class Streets {
  constructor(announce, sfx, visible = () => true, report = () => {}) {
    this.announce = announce
    this.report = report
    this.sfx = sfx
    this.visible = visible
    this.cars = new Map()
    this.fights = []
    this.aftermath = []
    this.pending = []
    this.next = 7
  }
  update(world, t) {
    const groups = new Map()
    const next = new Map()
    for (const u of world.units.values()) {
      const old = this.cars.get(u.key)
      const parked = !['running', 'deploying', 'stopping'].includes(u.state)
      const group = u.family.id + parked
      if (!groups.has(group)) groups.set(group, [])
      const queue = groups.get(group)
      const car = { ...u, parked, size: unitSize(u) }
      if (old && u.state === 'stopped') {
        car.curb = old.curb ?? old.phase
        car.berth = old.berth
        if (old.state !== 'stopped') this.pending.push({ ...old })
      }
      queue.push(car)
      next.set(u.key, car)
    }
    for (const queue of groups.values()) {
      queue.sort((a, b) => a.id.localeCompare(b.id))
      queue.forEach((car, i) => {
        car.slot = (i + 0.33) / queue.length
        car.size *= clamp(Math.sqrt((car.family.id === 'boat' ? 10 : 15) / queue.length), 0.36, 1)
        if (car.state === 'stopped') car.size *= 0.8
        this.locate(car, t)
      })
    }
    this.cars = next
    this.processStops(t)
  }
  processStops(t) {
    while (this.pending.length && this.fights.length < 2) {
      const old = this.pending.shift()
      const car = this.cars.get(old.key)
      if (car?.state !== 'stopped') continue
      const f = old.family
      const [g] = neighbors(f)
        .filter((n) => n.id !== 'boat' || (f.id === 'munito' && old.dir === 2))
        .sort((a, b) => Math.hypot(old.x - a.x, old.y - a.y) - Math.hypot(old.x - b.x, old.y - b.y))
      this.start(f, g, t, car, old)
    }
  }
  locate(car, t) {
    if (car.berth) {
      Object.assign(car, car.berth)
      return
    }
    const f = car.family
    let phase = car.slot + f.index * 0.081 + t * 0.026
    if (car.parked) {
      phase = car.curb ?? car.slot + 0.18
      if (f.id === 'boat') {
        const slot = car.curb ?? car.slot
        Object.assign(car, {
          x: f.x - 101 + (slot % 1) * 160,
          y: f.y + 82 + (slot % 1) * 160 * slope,
          dir: 1,
        })
        return
      }
    }
    car.phase = phase
    Object.assign(car, point(f, phase, car.parked))
  }
  start(f, g, t, car, old) {
    if (this.fights.length >= 2) return
    const h = f.id === 'boat' ? 0.125 : opposing(f, g)
    const pos = old || point(f, h - (0.039 + Math.random() * 0.018))
    const { x, y, dir } = pos
    const reverse = old && (old.phase * 4) % 1 > 0.5
    const foe = old
      ? old.phase === undefined
        ? point(f, 0.39)
        : point(f, old.phase + (reverse ? -0.069 : 0.069), old.parked)
      : point(f, h + 0.061)
    const shore = f.id === 'boat' || g.id === 'boat'
    const origin = old?.phase ?? h - 0.05
    const sign = origin % 1 < 0.5 ? 1 : -1
    const finish = openCurb(this.cars, car, origin, sign)
    const event = {
      x,
      y,
      dir,
      foe,
      f,
      g,
      start: t,
      key: car?.key,
      size: old?.size || 1.1,
      origin,
      sign,
      finish,
      shore,
      old,
      chasePolice: Math.random() < 0.66,
      stage: -1,
      age: -1,
    }
    if (shore) quay(event, 0)
    if (car) {
      if (shore) car.berth = quayStop(event)
      else car.curb = finish
    }
    this.fights.push(event)
    this.next = Math.max(this.next, t + 14)
    this.announce(event)
    return event
  }
  clash(t, f) {
    const options = (f ? [f] : families).flatMap((a) =>
      neighbors(a)
        .filter((b) => b.id !== 'boat' || (!f && a.id === 'munito'))
        .map((b) => [a, b]),
    )
    const nearby = options.filter(([a, b]) =>
      this.visible(point(a, a.id === 'boat' ? 0.125 : opposing(a, b))),
    )
    const choices = nearby.length ? nearby : options
    const [a, b] = choices[Math.floor(Math.random() * choices.length)]
    return this.start(a, b, t)
  }
  step(t) {
    this.aftermath = this.aftermath
      .concat(this.fights.filter((e) => t - e.start >= 5.6))
      .filter((e) => t - e.start < (e.key ? 11 : 7.6))
      .slice(-2)
    this.fights = this.fights.filter((e) => t - e.start < 5.6)
    this.processStops(t)
    if (t >= this.next) {
      if (!this.fights.length && [...this.cars.values()].some((car) => car.state === 'running')) this.clash(t)
      this.next = t + 20 + Math.random() * 18
    }
    for (const c of this.cars.values()) this.locate(c, t)
    for (const e of [...this.fights, ...this.aftermath]) {
      const a = t - e.start,
        prev = e.age
      e.age = a
      const before = e.dir
      if (e.shore) quay(e, a)
      else pursuit(e, a)
      const car = this.cars.get(e.key)
      if (car) {
        car.x = e.x
        car.y = e.y
        car.dir = e.dir
      }
      const stage = Math.floor((a - 0.52) / 0.46)
      if (stage !== e.stage && stage >= 0 && stage < 6)
        this.sfx('burst', stage % 2 === 1 ? e.foe : e, stage % 2 === 1 ? e.g : e.f)
      e.stage = stage
      if (before !== e.dir && !e.shore && prev >= 0 && a < 3) this.sfx('skid', e)
      function crossed(time) {
        return a >= time && prev < time && a - time < 0.35
      }
      if (crossed(0)) this.sfx('rev', e.foe)
      if (crossed(0.52)) this.report(e, 'gun', 'Shots fired')
      if (crossed(1.8)) this.sfx('rev', e)
      if (crossed(3.04) && e.key) this.sfx('tyre', e)
      if (crossed(3.47) && e.f.id !== 'boat') this.sfx('skid', e)
      if (crossed(4.06) && e.key) {
        this.sfx('crash', e)
        this.report(e, 'crash', e.f.id === 'boat' ? 'Launch disabled' : 'Crash')
      }
      if (crossed(5.16) && e.key) {
        this.sfx('hit', e)
        this.report(e, 'skull', 'Killed')
      }
      if (crossed(4.23)) this.sfx('police', e.police)
      if (crossed(5.8) && e.key) this.sfx('ambulance', e.ambulance)
      if (crossed(6.1)) this.report(e, 'siren', 'Police arrive')
      if (crossed(7.46) && e.key) this.report(e, 'cross', 'Ambulance arrives')
    }
  }
}

function road(f, phase, sign, curb = 0, drift = true) {
  const pos = point(f, phase)
  const turn = ((((phase * 4 + 0.5) % 1) + 1) % 1) - 0.5
  const slide = drift ? Math.max(0, 1 - Math.abs(turn) * 6) : 0
  if (curb) {
    const park = point(f, phase, true)
    pos.x += (park.x - pos.x) * curb
    pos.y += (park.y - pos.y) * curb
  }
  if (sign < 0) pos.dir = (pos.dir + 2) % 4
  pos.yaw = slide * sign * (turn < 0 ? 0.32 : -0.31)
  pos.slide = slide
  return pos
}
function assignTarget(e, target) {
  e.x = target.x
  e.y = target.y
  e.dir = target.dir
  e.yaw = target.yaw ?? 0
  e.slide = target.slide ?? 0
}
function pursuit(e, a) {
  const { origin, finish, sign, f } = e
  const d = finish - origin
  const ramp =
    a < 2.86
      ? a * 0.276
      : a < 3.38
        ? 0.78936 + (a - 2.86) * 0.05
        : 0.81536 + 0.18464 * (1 - (1 - clamp((a - 3.38) / 0.68)) ** 2)
  const skid = clamp((a - 3.3) / 0.76)
  const shake = a > 0.58 && a < 3.2 ? Math.sin(a * 11) * 0.085 : 0
  const phase = e.key ? origin + d * ramp : origin + d * a * 0.29
  e.level = f.i + f.j + Number(phase % 1 >= 0.25 && phase % 1 < 0.75)
  const target = road(f, phase, sign, e.key ? skid : 0)
  target.yaw += shake + (e.key ? sign * 0.53 * Math.sin(skid * Math.PI) : 0)
  assignTarget(e, target)
  const fleeing = clamp((a - 4.19) / 2.7)
  const gap = 0.083 + 0.012 * Math.sin(a * 3.4)
  const attacker = phase - sign * gap + (e.key ? sign * fleeing * 0.32 : 0)
  e.foe = road(f, attacker, sign, -0.89 * clamp((a - 4.12) * 3))
  e.hydrant = road(f, finish + sign * 0.014, sign, 1, false)
  const arrival = clamp((a - 4.15) / 1.96)
  const med = clamp((a - 5.73) / 1.74)
  const scene = e.key ? finish : phase
  const police = scene + sign * (0.061 + 0.27 * (1 - arrival) ** 2)
  e.police = road(f, police, -sign)
  e.ambulance = road(f, finish - sign * (0.062 + 0.26 * (1 - med) ** 2), sign)
  e.patrol = road(f, attacker - sign * 0.088, sign, -0.87)
}
function coast(u, v, dir, water = false) {
  const [x, y] = xy(u, v, water ? -12 : 0)
  return { x, y, dir }
}
function quayStop(e) {
  return e.f.id === 'boat' ? coast(242, 241, 0, true) : coast(277, 159, 2)
}
function quay(e, a) {
  const run = 1 - (1 - clamp(a / 3.96)) ** 2
  const exit = clamp((a - 4.1) / 2.75)
  const launch = coast(
    153 + 89 * run + (e.f.id === 'boat' && e.key ? 0 : exit * 200),
    349 - 108 * run,
    run < 0.65 ? 3 : 0,
    true,
  )
  const sedan = coast(439 - 162 * run - (e.g.id === 'boat' && e.key ? 0 : exit * 345), 159, 2)
  const victim = e.f.id === 'boat'
  if (e.old && victim && a < 1.6) {
    const start = e.old
    const corner = coast(151, 495, 3, true)
    const k = clamp(a / 0.78)
    const l = clamp((a - 0.78) / 0.82)
    launch.x = start.x * (1 - k) + corner.x * (k - l) + launch.x * l
    launch.y = start.y * (1 - k) + corner.y * (k - l) + launch.y * l
    if (k < 1) launch.dir = 0
  }
  assignTarget(e, victim ? launch : sedan)
  e.foe = victim ? sedan : launch
  e.hydrant = coast(259, 143, 2)
  e.police = coast(318 + 321 * (1 - clamp((a - 4.15) / 1.98)) ** 2, 159, 2)
  e.ambulance = coast(194 - 281 * (1 - clamp((a - 5.73) / 1.76)) ** 2, 159, 0)
  e.patrol = coast(372 - exit * 345, 159, 2)
}
