import { ink, mix, gold, paper, xy } from './ink.js'
import { assets } from './assets.js'
import { families } from './families.js'

const cache = new Map()
let headlights
function beams() {
  if (!headlights)
    headlights = paper(80, 64, 2, (p) => {
      const c = p.c
      c.translate(-38, -16)
      c.rotate(0.47)
      for (const y of [-6, 6]) {
        c.save()
        c.translate(16, y)
        c.scale(1, 0.27)
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 48)
        g.addColorStop(0, '#ffe59cb0')
        g.addColorStop(0.38, '#ffdf9747')
        g.addColorStop(1, '#ffe59800')
        p.poly(g, [0, -6], [55, -48], [55, 48], [0, 6])
        c.restore()
      }
    })
  return headlights
}
function model(family, back, boat, wreck, variant, level, lit) {
  const row = boat ? families.length + (wreck ? 2 : 1) : wreck ? families.length : family.index
  const column = 2 * (wreck ? 1 : variant) + Number(back)
  const key = (row * 6 + column) * 10 + level + (lit ? 5 : 0)
  if (!cache.has(key)) {
    const w = lit ? 108 : 68,
      h = lit ? 80 : 60
    const left = lit && back ? -74 : -34,
      top = -40
    const tile = paper(w, h, level, (p) => {
      const c = p.c
      c.translate(-w / 2 - left, -h / 2 - top)
      c.imageSmoothingQuality = 'high'
      if (lit) {
        const sign = back ? -1 : 1
        c.save()
        c.scale(sign, sign)
        c.drawImage(beams(), -2, -16, 80, 64)
        c.restore()
      }
      if (boat) {
        p.glow(0, 2, 27, '#0e2337', 0.87, 0.46)
      } else {
        p.glow(0, 1, 30, '#051020', 0.86, 0.48)
        c.save()
        c.transform(1, 0.51, -1, 0.51, 0, 0)
        c.fillStyle = '#080e1a94'
        c.beginPath()
        c.roundRect(-18, -8, 36, 17, 5)
        c.fill()
        c.restore()
      }
      c.drawImage(assets.fleet, column * 272, row * 240, 272, 240, -34, -40, 68, 60)
    })
    cache.set(key, { tile, left, top, w, h })
  }
  return cache.get(key)
}
export function vehicle(p, u, x, y, dir, size, state, cheap = false, boat = u.family.id === 'boat') {
  const c = p.c
  const back = dir >= 2,
    flip = dir % 2 ? -1 : 1
  const variant = u.cpu >= 8 || u.ram >= 16 ? 2 : u.cpu <= 2 && u.ram <= 4 ? 0 : 1
  const density = (p.density ?? 1) * size
  const scale = density >= 2.1 ? 4 : density > 1 ? 2 : 1
  const active = !cheap && (state === 'running' || state === 'deploying')
  const { tile, left, top, w, h } = model(
    u.family,
    back,
    boat,
    state === 'stopped',
    variant,
    scale,
    active && !boat,
  )
  c.save()
  c.translate(x, y)
  c.scale(size * flip, size)
  const sign = back ? -1 : 1
  if (active && boat && !u.moored) {
    for (const i of [-1, 1]) {
      p.line('#a5e6df88', 1.8, xy(-18 * sign, 7 * i), xy(-35 * sign, 11 * i), xy(-49 * sign, 14 * i))
      p.line('#a5e6df55', 1, xy(-23 * sign, 4 * i), xy(-46 * sign, 9 * i))
    }
  }
  c.drawImage(tile, left, top, w, h)
  c.restore()
}

export const stateNames = {
  running: 'On the job',
  deploying: 'Arriving',
  sleeping: 'Lying low',
  stopping: 'Leaving',
  stopped: 'Killed',
  error: 'Busted',
}
export const signals = {
  running: '#80f2ae',
  deploying: '#68e4ff',
  sleeping: '#c5baff',
  stopping: gold,
  stopped: '#ac9298',
  error: '#ff685b',
}
const badges = new Map()
export function marker(p, x, y, state, color, t, s) {
  const key = state === 'running' ? color : state
  if (!badges.has(key)) {
    badges.set(
      key,
      paper(20, 20, 3, (pen) => badge(pen, state, color)),
    )
  }
  const offset = state === 'deploying' ? Math.sin(t * 5) * 3 * s : 0
  p.c.drawImage(badges.get(key), x - 10 * s, y - 10 * s + offset, 20 * s, 20 * s)
}
function badge(p, state, color) {
  const c = p.c
  if (state === 'running') {
    p.path(
      [
        [-6, -4],
        [0, -2],
        [6, -4],
        [0, 3],
      ],
      mix(color, '#ffffff', 0.58),
      ink,
      1.5,
    )
  } else if (state === 'stopped') {
    p.line('#271b2b', 4, [-3, -3], [3, 3])
    p.line('#271b2b', 4, [3, -3], [-3, 3])
    p.line('#df9e85', 1.6, [-3, -3], [3, 3])
    p.line('#df9e85', 1.6, [3, -3], [-3, 3])
  } else {
    const signal = signals[state]
    p.disc(0, 0, 8.5, ink, 8.5, signal, 1.4)
    if (state === 'deploying' || state === 'stopping') {
      c.scale(1, state === 'deploying' ? 1 : -1)
      p.line(signal, 2, [0, -4], [0, 4])
      p.line(signal, 2, [-3, 1], [0, 4], [3, 1])
      return
    }
    c.font = 'bold 11px Arial'
    c.textAlign = 'center'
    c.fillStyle = signal
    c.fillText({ deploying: '↓', stopping: '↑', sleeping: 'Z', error: '!' }[state], 0, 4)
  }
}
