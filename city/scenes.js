import { clamp } from './action.js'
import { assets } from './assets.js'
import { cream, gold, ink, mix, paper } from './ink.js'
import { vehicle } from './vehicles.js'
import { rescueBoat, serviceCar, walker } from './locals.js'

const tau = Math.PI * 2
const fract = (x) => x - Math.floor(x)
const noise = (n) => fract(Math.sin(n * 713.31) * 4093.89)
const sparks = ['#ffa638', '#fff4a8', '#fffadb', '#ff7d32']
const smoke = new Map()

function cloud(p, x, y, r, shade, alpha) {
  if (!smoke.has(shade)) {
    smoke.set(
      shade,
      paper(80, 80, 1, (q) => {
        const g = q.c.createRadialGradient(-8, -12, 1, 0, 0, 39)
        g.addColorStop(0, mix(shade, '#bebcce', 0.19))
        g.addColorStop(0.58, shade)
        g.addColorStop(1, shade + '00')
        q.disc(0, 0, 40, g)
      }),
    )
  }
  const c = p.c
  c.save()
  c.globalAlpha *= clamp(alpha)
  c.drawImage(smoke.get(shade), x - r, y - r, 2 * r, 2 * r)
  c.restore()
}

function flare(p, x, y, r, angle) {
  const pts = []
  for (let i = 0; i < 18; i++) {
    const k = (i * Math.PI) / 9 + angle,
      d = i % 2 ? 0.32 * r : r * (1 + Math.sin(i * 11) * 0.32)
    pts.push([x + Math.cos(k) * d, y + Math.sin(k) * d])
  }
  p.glow(x, y, r * 2.7, '#ff7022', 0.94)
  p.path(pts, '#ffe569', '#ff8e1a', 1.15)
  p.disc(x, y, r * 0.32, cream)
}

function fragments(p, x, y, t, n, strength, glass = false) {
  if (t < 0 || t > 1) return
  const c = p.c
  c.save()
  c.globalAlpha *= 1 - t ** 2
  for (let i = 1; i <= n; i++) {
    const angle = tau * noise(i),
      radius = (0.16 + noise(i + 43) * 0.92) * strength
    const dx = Math.sin(angle) * radius,
      dy = Math.cos(angle) * radius * 0.6
    const u = x + t * dx,
      v = y + t * dy - strength * t * (1 - t) * noise(i + 67) * 1.8
    if (glass) {
      const r = 1.3 + noise(i + 12) * 2.86
      p.poly(
        i % 2 ? '#d6fcff' : '#71c9ff',
        [u, v],
        [u + r * Math.cos(angle + t * 16), v - r],
        [u + r * 1.5, v + 1],
      )
    } else {
      p.line(sparks[i % 4], i % 2 ? 1.5 : 1, [u, v], [u + dx * 0.11, v + dy * 0.08 - 1])
    }
  }
  c.restore()
}

function rim(p, actor, color, scale) {
  const c = p.c
  c.save()
  c.translate(actor.x, actor.y)
  c.scale(scale, scale * 0.49)
  p.glow(0, 0, 45, color, 0.73)
  c.lineWidth = 2
  c.strokeStyle = color
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.arc(0, 0, 30, (i * tau) / 4 + 0.12, ((i + 1) * tau) / 4 - 0.12)
    c.stroke()
  }
  c.restore()
}

function passenger(p, actor, other, role, boat) {
  const flip = other.x > actor.x ? 1 : -1
  const x = actor.x + flip * (boat ? 12 : 9)
  const y = actor.y - (boat ? 10 : 9)
  walker(p, 0, x, y, flip > 0 ? 0 : 1, role, 1.25, true)
  p.line('#202336', 3, [x, y - 5], [x + flip * 7, y - 5], [x + flip * 10, y - 7])
  p.line('#d89968', 2, [x + flip * 9, y - 7], [x + flip * 11, y - 7])
  p.line('#303041', 2.4, [x + flip * 9, y - 8], [x + flip * 16, y - 8])
  return { x: x + flip * 17, y: y - 8 }
}

function exchange(p, e, t, from, to) {
  const stage = Math.floor((t - 0.52) / 0.46)
  if (stage < 0 || stage >= 6) return
  const source = stage % 2 ? to : from
  const target = stage % 2 ? e : e.foe
  const elapsed = t - 0.52 - stage * 0.46
  const round = Math.floor(elapsed / 0.085)
  const f = fract(elapsed / 0.085)
  const x = target.x + noise(stage + round) * 17 - 8
  const y = target.y - 10 - noise(stage * 7 + round) * 8
  if (round < 3) {
    const b = Math.min(1, f + 0.11),
      a = Math.max(0, b - Math.min(0.38, 19 / Math.hypot(x - source.x, y - source.y)))
    const trace = (v) => [source.x + (x - source.x) * v, source.y + (y - source.y) * v]
    p.line('#ff7519b5', 2.8, trace(a), trace(b))
    p.line('#fff5bb', 1.16, trace(a), trace(b))
    p.disc(...trace(b), 1.67, cream)
    if (f < 0.62) flare(p, source.x, source.y, 11 - f * 8, round + stage)
    if (f > 0.57) flare(p, x, y, 6 * (1.25 - f), f)
  }
  fragments(p, target.x, target.y - 11, elapsed / 0.39, 12, 29)
  if (stage === 3 || stage === 5) fragments(p, e.x, e.y - 17, elapsed / 0.48, 13, 38, true)
}

function skid(p, e, a) {
  e.track ??= []
  if (!e.track.length || a - e.track.at(-1).time > 0.017) {
    e.track.push({ x: e.x, y: e.y, time: a, slide: e.slide, dir: e.dir })
  }
  while (e.track.length && a - e.track[0].time > 1.65) e.track.shift()
  if (e.shore) return
  for (let i = 1; i < e.track.length; i++) {
    const from = e.track[i - 1],
      to = e.track[i],
      age = a - to.time
    if (to.slide < 0.08 && !(e.key && to.time > 3.03 && to.time < 4.06)) continue
    const s = to.dir % 2 ? -1 : 1
    for (const k of [-1, 1]) {
      p.line('#0b0e19a8', 2.4, [from.x + 5 * k, from.y - 5 * s * k], [to.x + 5 * k, to.y - 5 * s * k])
    }
    if (i % 3 === 0 && age < 0.7)
      cloud(p, to.x, to.y - 4 - age * 22, 8 + age * 16, '#92a0b7', 0.58 - age * 0.85)
  }
}

function ride(p, family, pos, size, dead = false) {
  const c = p.c
  c.save()
  c.translate(pos.x, pos.y)
  if (pos.yaw) c.rotate(pos.yaw)
  vehicle(p, { family }, 0, 0, pos.dir, size, dead ? 'stopped' : 'running')
  c.restore()
}

function damage(p, e, a) {
  if (!e.key) return
  for (let i = 0; i < Math.min(8, Math.floor(a * 2.5)); i++) {
    const x = e.x + noise(i + 2) * 26 - 13,
      y = e.y - 9 - noise(i + 71) * 12
    p.disc(x, y, 1.25, ink, 1.4, '#ded9c2', 0.42)
  }
  if (a > 3.03) {
    fragments(p, e.x, e.y - 9, (a - 3.03) / 0.89, 14, 58, true)
    const t = clamp((a - 3.03) / 1.31)
    if (!e.shore && t < 1) {
      p.disc(e.x - 48 * t, e.y - 4 - 20 * Math.abs(Math.sin(t * 7)) * (1 - t), 5, '#0f1222', 6, '#3a3842')
      p.disc(e.x - 48 * t, e.y - 4 - 20 * Math.abs(Math.sin(t * 7)) * (1 - t), 2.4, '#b8bec4', 3)
    }
  }
}
function fountain(p, e, a) {
  const { x, y } = e.hydrant
  const t = a - 4.06
  if (t < 0) {
    p.c.drawImage(assets.hydrant, x - 11, y - 26, 22, 30)
    return
  }
  const c = p.c
  c.save()
  c.globalAlpha *= clamp(9 - a)
  const power = clamp(t * 4) * clamp(1 - t * 0.19)
  p.disc(x, y, 22 * power, '#53b4de72', 9 * power)
  for (let i = 0; i < 24; i++) {
    const phase = fract(t * 1.5 + noise(i + 11))
    const dx = (noise(i + 82) - 0.5) * 64 * power
    const dy = (47 + noise(i + 70) * 43) * power
    const at = (k) => [x + k * k * dx, y - dy * k * (1 - k) * 4]
    const [u, v] = at(phase)
    p.line(i % 2 ? '#88dfffd4' : '#d4fdfff0', i % 3 ? 1.43 : 2.4, at(Math.max(0, phase - 0.085)), [u, v])
    p.disc(u, v, 1.38, '#e9fcff')
  }
  const k = clamp(t * 1.3)
  c.translate(x + 27 * k, y - 21 * (1 - k) - Math.abs(Math.sin(8 * k)) * 30 * (1 - k))
  c.rotate(8 * k)
  c.drawImage(assets.hydrant, -8, -14, 16, 23)
  c.restore()
}
function volume(p, x, y, frame, scale = 1, stretch = 1) {
  const w = 237 * scale,
    h = 284 * scale * stretch
  p.c.drawImage(
    assets.fireball,
    (frame % 8) * 320,
    Math.floor(frame / 8) * 384,
    320,
    384,
    x - w / 2,
    y - (h * 315) / 384,
    w,
    h,
  )
}

function debris(p, x, y, t) {
  const c = p.c
  for (let i = 1; i <= 74; i++) {
    const angle = 2.4 * i,
      distance = 53 + 117 * noise(i + 3)
    const q = t / (0.44 + 0.89 * noise(i + 49))
    if (q >= 1.62) continue
    const arc = (a) => {
      const phase = a < 1 ? a : a < 1.42 ? a - 1 : a - 1.42
      const period = a < 1 ? 1 : a < 1.42 ? 0.42 : 0.2
      const height = (180 + noise(i + 30) * 350) * phase * (period - phase)
      const d = distance * (1 - Math.exp(-1.85 * a))
      return [x + Math.cos(angle) * d, y + Math.sin(angle) * d * 0.51 - height]
    }
    const [u, v] = arc(q)
    c.save()
    c.globalAlpha *= clamp((1.62 - q) * 2)
    if (i % 6) {
      const tail = arc(Math.max(0, q - 0.043))
      p.line('#ff61174f', 3.3, tail, [u, v])
      p.line(sparks[i % 4], 1.37, tail, [u, v])
      if (i % 3 === 1) p.glow(u, v, 6, '#ff802a', 0.77)
    } else {
      c.translate(u, v)
      c.rotate(q * i * 0.58)
      p.path(
        [
          [-4, 0],
          [-3, -3],
          [5, -1],
          [4, 3],
        ],
        i % 4 ? '#282032' : '#544252',
        '#f08339',
        0.74,
      )
    }
    c.restore()
  }
}

export function blastLight(p, e) {
  const b = e.age - 5.16
  if (b < 0 || b > 1.48) return
  const c = p.c
  c.save()
  c.globalCompositeOperation = 'lighter'
  const pulse = Math.exp(-b * 3.3)
  p.glow(e.x, e.y - 36, 332, '#ff7727', 0.94 * pulse, 0.86)
  p.glow(e.x, e.y - 12, 176, '#fff3b4', clamp(1 - b * 6))
  c.restore()
}

function fire(p, e, a) {
  if (a < 4.05) return
  const b = a - 5.16
  const x = e.x + (e.dir === 0 || e.dir === 3 ? 10 : -10),
    y = e.y - 9
  const c = p.c
  c.save()
  const smokeAge = a - 4.05
  for (let i = 0; i < 16; i++) {
    const k = fract(smokeAge * 0.57 + noise(i + 12))
    if (k > smokeAge * 0.57) continue
    const u = x + 22 * k + Math.sin(i * 17 + a) * k * 14
    cloud(p, u, y - 98 * k, 6 + k * 21, i % 2 ? '#252436' : '#454357', 0.88 - k * 0.81)
  }
  if (b >= 0 && b < 0.81) {
    const k = b / 0.81
    const r = 17 + 157 * (1 - (1 - k) ** 2)
    c.save()
    c.globalAlpha *= (1 - k) ** 2
    p.disc(e.x, e.y, r, '#ff97222f', r * 0.51, '#ffb24769', 11)
    p.disc(e.x, e.y, r, '#ffffff00', r * 0.51, '#ffe3a9', 2.1)
    c.restore()
  }
  if (b >= 0 && b < 3) {
    const frame = Math.min(63, Math.floor((128 * b) / (1.6 + Math.sqrt(2.56 + 5.6 * b))))
    p.glow(e.x, e.y - 35, 132, '#ff5512', clamp(1.1 - b))
    volume(p, e.x, e.y, frame)
    if (b < 0.14) p.glow(e.x, e.y - 14, 100, '#fffde2', 1 - b / 0.14)
  }
  if (a > 4.45 && a < 10.5 && (b < 0 || b > 0.88)) {
    const k = clamp((a - 4.45) * 2.6) * clamp((10.5 - a) / 2.9) * (b < 0 ? 1 : 0.63 * clamp((b - 0.88) * 2.4))
    p.glow(x, y, 63 * k, '#ff611a', 0.91, 0.7)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 5; i++) {
      const phase = fract(a * (1.18 + noise(i) * 0.57) + noise(i + 22))
      const u = x + (i - 2) * 4 + phase * 5
      const size = (0.18 + 0.1 * noise(i + 43)) * Math.sin(phase * Math.PI) * k
      volume(p, u, y - 7 * phase, Math.floor(12 + phase * 20), size * 0.7, 1.95)
    }
    c.globalCompositeOperation = 'source-over'
  }
  if (b >= 0 && b < 2.16) debris(p, e.x, e.y, b)
  c.restore()
}

export function drawFight(p, e) {
  const a = e.age
  if (a < 0) return
  const c = p.c
  c.save()
  c.globalAlpha *= clamp((e.key ? 11 : 7.6) - a)
  if (e.key && e.f.id !== 'boat') fountain(p, e, a)
  if (a < 5.6) {
    skid(p, e, a)
    c.save()
    c.globalAlpha *= clamp(((e.key ? 5.6 : 4.9) - a) * 6)
    rim(p, e, '#ffb550', e.size)
    if (!e.launchKey || e.f.id !== 'boat')
      ride(p, e.f, e, e.size * (1 - 0.22 * clamp((a - 5.16) * 4)), a >= 5.16 && e.key)
    damage(p, e, a)
    c.restore()
  }
  if (a < 6.89) {
    c.save()
    c.globalAlpha *= clamp((e.key ? 6.88 : 5.53) - a)
    if (a < 4.36) rim(p, e.foe, '#ff7357', 1.09)
    if (!e.launchKey || e.g.id !== 'boat') ride(p, e.g, e.foe, 1.13)
    c.restore()
  }
  if (a > 0.27 && a < 3.4) {
    const from = passenger(p, e, e.foe, 0, e.f.id === 'boat')
    const to = passenger(p, e.foe, e, 1, e.g.id === 'boat')
    exchange(p, e, a, from, to)
  }
  if (e.key) {
    fragments(p, e.x, e.y - 5, (a - 4.06) / 0.51, 22, 55)
    fire(p, e, a)
  }
  if (a >= 4.12) {
    serviceCar(p, 0, e.police, a, 1.07, true)
    if (e.shore) rescueBoat(p, 0, e.policeBoat, a, a < 6.1)
    if (e.chasePolice && a > 4.86 && a < 7.01 && e.g.id !== 'boat') {
      c.save()
      c.globalAlpha *= clamp((a - 4.86) * 3) * clamp(7.01 - a)
      serviceCar(p, 0, e.patrol, a, 1.08, true)
      c.restore()
    }
    if (e.key && a >= 5.62) {
      serviceCar(p, 1, e.ambulance, a, 1.14, true)
      if (e.shore) rescueBoat(p, 1, e.medicBoat, a, a < 7.46)
      if (a > 7.44) walker(p, 1, e.ambulance.x + 18, e.ambulance.y + 6, 0, 0, 1.1)
    }
  }
  c.restore()
}
