import { assets } from './assets.js'
import { families } from './families.js'
import { xy, paper } from './ink.js'

const sprites = new Map()
const routes = [
  [-850, -510, 510, 170, 0],
  [-510, -850, 170, 170, 0],
  [-850, -170, -170, 510, 2],
  [-1190, -850, 510, -170, 2],
  [-170, -510, 850, 170, 3],
  [-850, -170, 510, 170, 2],
  [-1190, -510, 850, -170, 3],
  [-850, -850, -510, 510, 0],
  [-170, -170, 1190, 170, 2],
]

export function serviceCar(p, role, pos, t, size, active = false) {
  const back = pos.dir >= 2 ? 1 : 0,
    flip = pos.dir % 2 ? -1 : 1
  const scale = p.density > 1.35 ? 3 : 1.5
  const id = `${role}:${back}:${scale}`
  if (!sprites.has(id)) {
    sprites.set(
      id,
      paper(68, 60, scale, (q) => {
        q.c.imageSmoothingQuality = 'high'
        q.glow(0, 11, 31, '#040b1d', 0.93, 0.48)
        q.c.drawImage(assets.civic, back * 272, role * 240, 272, 240, -34, -30, 68, 60)
      }),
    )
  }
  const c = p.c
  c.save()
  c.translate(pos.x, pos.y)
  if (pos.yaw) c.rotate(pos.yaw)
  c.scale(size * flip, size)
  if (active) {
    p.glow(0, 0, 63, Math.sin(t * 17) > 0 ? '#ff3824' : '#1984ff', 0.5, 0.51)
  }
  c.drawImage(sprites.get(id), -34, -40, 68, 60)
  if (role < 2) {
    const a = Math.sin(t * (active ? 18 : 5)) > 0
    const color = role === 1 || a ? '#ff3227' : '#229aff'
    const x = role === 1 ? 0 : (back ? 4 : -4) + (a ? -3 : 3)
    const y = role === 1 ? -25 : back ? -22 : -26
    p.glow(x, y, active ? 27 : 11, color, active ? 1 : 0.72)
    p.disc(x, y, active ? 2.3 : 1.65, '#fff1c5')
  }
  c.restore()
}
export function rescueBoat(p, role, pos, t, moving) {
  const c = p.c
  const light = role || Math.sin(t * 18) > 0 ? '#ff362e' : '#249bff'
  c.save()
  c.translate(pos.x, pos.y)
  c.scale(pos.dir === 3 ? -1.2 : 1.2, 1.2)
  p.glow(0, 4, 45, light, 0.55, 0.46)
  if (moving) {
    for (const side of [-1, 1]) p.line('#d1faff99', 2, xy(18, side * 8), xy(42, side * 14), xy(68, side * 17))
  }
  c.drawImage(assets.rescue, 272, role * 240, 272, 240, -34, -40, 68, 60)
  p.glow(-5, -24, 20, light, 0.9)
  p.disc(-5, -24, 2, '#ffffeb')
  c.restore()
}
export function walker(p, role, x, y, dir, step, size = 1, crop = false) {
  const frame = (step & 3) * 2 + Number(dir >= 2)
  const c = p.c
  c.save()
  c.translate(x, y)
  c.scale(dir % 2 ? 1 : -1, 1)
  if (!crop) p.disc(0, 0, 5.5 * size, '#0813227a', 2.4 * size)
  const h = crop ? 20 : 40
  c.drawImage(
    assets.people,
    frame * 72,
    role * 120,
    72,
    h * 3,
    -12 * size,
    -(crop ? 20 : 35) * size,
    24 * size,
    h * size,
  )
  c.restore()
}

function loop(x, y, w, h, t) {
  let a = t % (2 * (w + h)),
    dir = 0
  if (a < w) x += a
  else if (a < w + h) {
    x += w
    y += a - w
    dir = 1
  } else if (a < 2 * w + h) {
    x += 2 * w + h - a
    y += h
    dir = 2
  } else {
    y += 2 * w + 2 * h - a
    dir = 3
  }
  const [u, v] = xy(x, y)
  return { x: u, y: v, dir }
}

let lastHorn = -1
export function cityTraffic(p, t, visible, sound, events) {
  const n = Math.floor(t / 7)
  for (let i = 0; i < routes.length; i++) {
    const [a, b, u, v, k] = routes[i]
    const pos = loop(a, b, u - a, v - b, t * (k === 0 ? 59 : 42) + i * 446 + 1010)
    if (!visible(pos, 42)) continue
    if (
      events.some(
        (e) =>
          Math.hypot(pos.x - e.x, pos.y - e.y) < 105 || Math.hypot(pos.x - e.foe.x, pos.y - e.foe.y) < 54,
      )
    )
      continue
    serviceCar(p, k, pos, t, k === 3 ? 0.83 : 0.79)
    if (n !== lastHorn && k !== 0) {
      sound('horn', pos)
      lastHorn = n
    }
  }
}
export function pavement(p, t, visible, level) {
  for (const f of families) {
    if (f.index === 0 || f.i + f.j !== level || !visible(f, 245)) continue
    for (let i = 0; i < 5; i++) {
      const role = (i + f.index) % 4
      const sec = t * (role === 1 ? 9 : 13) + i * 89 + f.index * 37
      const d = sec % 388
      const a = d < 194 ? d : 388 - d
      const right = i % 2 === 0
      const [u, v] = right ? xy(121, a - 97, 4) : xy(a - 97, 121, 4)
      const dir = (right ? 1 : 0) + (d < 194 ? 0 : 2)
      walker(p, role, f.x + u, f.y + v, dir, Math.floor(sec * 0.6), 0.94)
    }
  }
}
