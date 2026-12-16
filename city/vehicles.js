import { ink, mix, gold, cream, paper, xy } from './ink.js'

const sprites = new Map()
function sedan(p, color, rear, wreck) {
  const chrome = wreck ? '#948381' : '#e7d5b9',
    tone = wreck ? '#665361' : color
  const shine = mix(tone, '#fff6d8', wreck ? 0.08 : 0.33),
    shade = mix(tone, ink, 0.39)
  const glass = wreck ? '#1e1c2c' : '#18304b'
  p.disc(0, 1, 26, '#060f23a6', 12)
  p.box(-17, -8, 34, 16, 3, 7, shine, shade, tone, ink, 1.7)
  if (!rear && !wreck) {
    p.box(8, -5, 10, 10, 10, 2, shine, tone, shade, ink, 0.8)
    for (let x = 10; x < 17; x += 2) p.wire(ink, 0.85, [x, 6, 11], [x, 6, 8])
  }
  p.wire(chrome, 1, [-16, 8, 6], [17, 8, 6], [17, -8, 6])
  const a = rear ? -4 : -10,
    b = rear ? 10 : 4,
    h = wreck ? 14 : 19
  p.face(
    glass,
    [
      [a - 3, 7, 10],
      [b + 3, 7, 10],
      [b, 6, h],
      [a, 6, h],
    ],
    ink,
    1.5,
  )
  p.face(
    glass,
    [
      [b + 3, 7, 10],
      [b + 3, -7, 10],
      [b, -6, h],
      [b, 6, h],
    ],
    ink,
    1.5,
  )
  p.wire(shine, 1, [a - 2, 7, 10], [a + 1, 6, h], [b, 6, h], [b + 3, 7, 10])
  p.wire(tone, 2, [(a + b) * 0.5, 7, 10], [(a + b) * 0.5, 6, h])
  p.wire('#7296aa', 1, [b + 2, -4, 11], [b + 1, 3, h - 1])
  p.box(a - 1, -6, b - a + 2, 12, h, 1.5, shine, tone, shade)
  if (!wreck) p.wire(mix(shine, cream, 0.48), 0.8, [a, 5, h + 1.5], [b, 5, h + 1.5], [b, -5, h + 1.5])
  for (const i of [-11, 11]) {
    const [x, y] = xy(i, 9, 4)
    p.disc(x, y, 4.5, '#0c1424', 5.3)
    p.disc(x, y, 2.6, chrome, 3.3)
    p.disc(x, y, 1.7, '#353344', 2.1)
    p.line(ink, 3, [x - 5, y - 3], [x - 2, y - 6], [x + 2, y - 5], [x + 5, y])
    p.line(tone, 1.6, [x - 5, y - 4], [x - 2, y - 6], [x + 2, y - 5], [x + 5, y - 1])
  }
  p.wire(chrome, 2, [18, 9, 3], [18, -9, 3])
  if (!rear) {
    p.face(
      ink,
      [
        [18, 4, 5],
        [18, -4, 5],
        [18, -4, 11],
        [18, 4, 11],
      ],
      chrome,
      0.8,
    )
    for (let i = -2; i <= 2; i += 2) p.wire(chrome, 0.65, [18, i, 5], [18, i, 10])
    p.wire(chrome, 1, [9, 0, 12], [18, 0, 12])
  }
  for (const i of [-6, 6]) {
    const [x, y] = xy(18, i, 8)
    p.disc(x, y, 2, wreck ? ink : rear ? '#ff594b' : cream, 2, ink, 0.7)
    if (!wreck) p.glow(x, y, 7, rear ? '#ff4214' : '#ffdc76', 0.82)
  }
  if (wreck) {
    p.line('#171421', 2, [-10, -19], [1, -8], [-1, -14], [5, -9])
    p.poly('#292131', [7, 0], [12, -5], [18, 1], [16, -6], [23, -4], [18, 5])
    p.line('#dc7543', 1.6, [7, -3], [12, 0], [17, -5])
  }
}
function launch(p, color, rear, wreck) {
  const tone = wreck ? '#655765' : color,
    trim = wreck ? '#827879' : '#ffe0aa'
  const hull = [
    [-21, -8],
    [11, -9],
    [26, 0],
    [11, 9],
    [-21, 8],
  ].map(([x, y]) => [rear ? -x : x, y])
  const edge = hull.map(([x, y]) => xy(x, y, 8))
  p.disc(0, 2, 28, '#102335af', 12, '#5ea2a7')
  for (let k = 0; k < 5; k++) {
    const next = (k + 1) % 5
    p.path([edge[k], edge[next], xy(...hull[next]), xy(...hull[k])], tone, ink, 1.4)
  }
  p.path(edge, trim, ink, 1.2)
  p.box(-11, -6, 20, 12, 8, 5, tone, tone, tone)
  p.box(-6, -5, 12, 10, 13, 5, '#6abbc8', '#20334c', '#335879')
  p.box(-7, -6, 14, 12, 18, 1, trim, tone, tone)
  p.line(ink, 1.5, [0, -19], [0, -28])
  p.poly(tone, [0, -28], [8, -26], [0, -23])
}
export function vehicle(p, u, x, y, dir, size, state, cheap = false, boat = u.family.id === 'boat') {
  const back = dir >= 2,
    wreck = state === 'stopped',
    flip = dir % 2 ? -1 : 1
  const key = `${u.family.id}${back}${wreck}${boat}`
  if (!sprites.has(key)) {
    sprites.set(
      key,
      paper(68, 74, 3, (q) => (boat ? launch : sedan)(q, u.family.color, back, wreck)),
    )
  }
  const c = p.c
  c.save()
  c.translate(x, y)
  c.scale(size * flip, size)
  const sign = back ? -1 : 1
  if (!cheap && (state === 'running' || state === 'deploying')) {
    if (boat) {
      for (const i of [-1, 1])
        p.line('#a5e6df88', 1.8, xy(-18 * sign, 7 * i), xy(-35 * sign, 11 * i), xy(-49 * sign, 14 * i))
    } else {
      c.save()
      c.scale(sign, sign)
      const beam = c.createLinearGradient(12, 7, 58, 26)
      beam.addColorStop(0, '#ffe99268')
      beam.addColorStop(1, '#ffe59600')
      p.poly(beam, [12, 5], [42, 35], [73, 20], [24, -1])
      c.restore()
    }
  }
  c.drawImage(sprites.get(key), -34, -37, 68, 74)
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
export function marker(p, x, y, state, color, t, s) {
  const c = p.c
  c.save()
  c.translate(x, y)
  c.scale(s, s)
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
    if (state === 'deploying') c.translate(0, Math.sin(t * 5) * 3)
    p.disc(0, 0, 8.5, ink, 8.5, signal, 1.4)
    if (state === 'deploying' || state === 'stopping') {
      c.scale(1, state === 'deploying' ? 1 : -1)
      p.line(signal, 2, [0, -4], [0, 4])
      p.line(signal, 2, [-3, 1], [0, 4], [3, 1])
      c.restore()
      return
    }
    c.font = 'bold 11px Arial'
    c.textAlign = 'center'
    c.fillStyle = signal
    c.fillText({ deploying: '↓', stopping: '↑', sleeping: 'Z', error: '!' }[state], 0, 4)
  }
  c.restore()
}
