import { families, neighbors, slope } from './families.js'
import { xy, ink, cream, gold, mix } from './ink.js'
import { vehicle } from './vehicles.js'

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
export class Streets {
  constructor(announce, sfx, visible = () => true) {
    this.announce = announce
    this.sfx = sfx
    this.visible = visible
    this.cars = new Map()
    this.fights = []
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
        .filter((n) => n.id !== 'boat')
        .sort((a, b) => Math.hypot(old.x - a.x, old.y - a.y) - Math.hypot(old.x - b.x, old.y - b.y))
      this.start(f, g, t, car, old)
    }
  }
  locate(car, t) {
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
    const foeDir = reverse ? dir : (dir + 2) % 4
    const event = { x, y, dir, foe, foeDir, f, g, start: t, key: car?.key, size: old?.size || 1.1, stage: -1 }
    this.fights.push(event)
    this.announce(event)
    return event
  }
  clash(t, f) {
    const options = (f ? [f] : families).flatMap((a) =>
      neighbors(a)
        .filter((b) => b.id !== 'boat')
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
    this.fights = this.fights.filter((e) => t - e.start < 5.6)
    this.processStops(t)
    if (t >= this.next) {
      if (!this.fights.length) this.clash(t)
      this.next = t + 20 + Math.random() * 18
    }
    for (const c of this.cars.values()) this.locate(c, t)
    for (const e of this.fights) {
      const car = this.cars.get(e.key)
      if (car) {
        const k = clamp((t - e.start - 4.6) / 1)
        car.x = e.x + (car.x - e.x) * k
        car.y = e.y + (car.y - e.y) * k
        if (k < 0.5) car.dir = e.dir
      }
      const a = t - e.start,
        stage = Math.floor((a - 1) * 3.4)
      if (stage !== e.stage && stage >= 0 && stage < 9) this.sfx(stage === 7 && !!e.key)
      e.stage = stage
    }
  }
}

function flare(p, x, y, r, color) {
  const pts = []
  for (let i = 0; i < 18; i++) {
    const k = (i * Math.PI) / 9,
      d = i % 2 ? 0.34 * r : r * (1 + Math.sin(i * 11) * 0.32)
    pts.push([x + Math.cos(k) * d, y + Math.sin(k) * d])
  }
  p.glow(x, y, r * 2.7, '#ff6f22', 0.85)
  p.path(pts, color, '#ff9c32', 1.5)
  p.disc(x, y, r * 0.26, cream)
}
export function drawFight(p, e, t) {
  const a = t - e.start,
    killed = e.key && a >= 3.08
  const slide = 1 - clamp(a) ** 0.5 + clamp((a - 4.2) / 1.4) ** 2
  const x = e.x,
    y = e.y,
    u = e.foe.x,
    v = e.foe.y
  const dx = u - x,
    dy = v - y
  const ratio = slide * 0.76
  const X = u + dx * ratio,
    Y = v + dy * ratio
  const c = p.c
  c.save()
  c.globalAlpha = 1 - slide
  for (const [l, h] of [
    [x, y],
    [X, Y],
  ]) {
    p.glow(l, h, 60, '#ff5728', 0.55, 0.5)
    p.disc(l, h, 34, '#ff64321c', 16, '#ff8055', 1.8)
  }
  if (!e.key) vehicle(p, { family: e.f }, x, y, e.dir, e.size, 'running')
  vehicle(p, { family: e.g }, X, Y, e.foeDir, 1.12, 'running', false, e.f.id === 'boat')
  if (a >= 1 && a < 3.66) {
    const frame = (a - 1) * 3.4
    const dir = Math.floor(frame) % 2 || a >= 2.8
    const t = frame % 1
    const i = dir ? u : x,
      j = dir ? v : y,
      m = dir ? x : u,
      n = dir ? y : v
    if (t < 0.76) {
      p.line('#ff6319', 4, [i, j - 11], [m, n - 12])
      p.line('#fff2ac', 1.8, [i, j - 11], [m, n - 12])
      flare(p, i, j - 14, 15 * (1 - t * 0.6), '#ffdd50')
      flare(p, m, n - 10, 6 + t * 7, '#ffffad')
    }
    for (let i = 0; i < 9; i++) {
      const k = i * 33 + e.stage,
        w = Math.sin(k) * t * 26,
        z = Math.cos(k) * t * 24 - 10
      p.line(gold, 1.8, [m + w, n + z], [m + w * 1.24, n + z * 1.23])
    }
  }
  if (killed) {
    const b = a - 3.08
    if (b < 0.95) {
      c.globalAlpha = 1 - b
      p.disc(x, y - 10, 10 + b * 74, '#ff8c161a', 6 + b * 44, gold, 2)
      flare(p, x, y - 15, 43 - b * 27, '#ffad25')
      flare(p, x - 6, y - 24, 27 - b * 21, '#fff48a')
    }
    for (let i = 0; i < 11; i++) {
      const q = (b + i * 0.23) % 1.15
      c.globalAlpha = clamp(1 - q * 0.88) * (1 - slide)
      p.disc(
        x + Math.sin(i * 19) * q * 22 + q * 9,
        y - q * 70 - 12,
        8 + q * 15,
        mix('#ff6926', '#2c283f', clamp(q * 3)),
        9 + q * 16,
      )
    }
    c.globalAlpha = clamp(b * 6) * (1 - slide)
    c.translate(x, y - 61 - b * 10)
    c.rotate(-0.09)
    p.path(
      [
        [-38, -11],
        [38, -11],
        [38, 12],
        [-38, 12],
      ],
      '#932d2e',
      cream,
      1.3,
    )
    c.font = '900 15px Arial'
    c.textAlign = 'center'
    c.fillStyle = cream
    c.fillText('KILLED', 0, 6)
  }
  c.restore()
}
