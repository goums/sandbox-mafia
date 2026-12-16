import { cream, gold, ink, mix, random, xy } from './ink.js'
import { block, slope, families } from './families.js'

const road = '#213049',
  paving = '#435573',
  dark = '#15223a',
  neon = '#ff866c'
const quay = '#7a8292'
const border = (n, h, t = 14) => [
  [-n + t, -n, h],
  [n - t, -n, h],
  [n, -n + t, h],
  [n, n - t, h],
  [n - t, n, h],
  [-n + t, n, h],
  [-n, n - t, h],
  [-n, -n + t, h],
]
const types = [
  'wharf',
  'club',
  'works',
  'hotel',
  'casino',
  'bank',
  'jazz',
  'villa',
  'cinema',
  'villa',
  'hotel',
  'works',
  'jazz',
  'cinema',
  'bank',
]
const signs = [
  'PIER 9',
  'VELVET',
  'BRICK CO.',
  'HOTEL',
  'CASINO',
  'TRUST',
  'JAZZ',
  'PALMS',
  'CINEMA',
  'GARDEN',
  'HOTEL',
  'DEPOT',
  'BISTRO',
  'RACING',
  'BANK',
]
export function height(f, count) {
  const floors = Math.min(4, Math.ceil(Math.sqrt(count) / 1.5))
  return [57, 94, 62, 98, 100, 65, 75, 62, 72, 62, 113, 64, 68, 63, 71][f.index] + floors * 15
}
export function sea(p) {
  const rand = random(663)
  const c = p.c
  const g = c.createLinearGradient(300, -800, -300, 930)
  g.addColorStop(0, '#152442')
  g.addColorStop(0.68, '#0e556d')
  g.addColorStop(1, '#123650')
  c.fillStyle = g
  c.fillRect(-3200, -2000, 6400, 4000)
  for (let i = 0; i < 3100; i++) {
    const x = rand() * 4060 - 2030,
      y = rand() * 2320 - 1100,
      w = 3 + rand() * 20
    p.line(i % 3 ? '#6accd323' : '#091c3444', 1 + rand() * 2, [x, y], [x + w, y])
    if (i % 6 === 0) p.line('#96ece93b', 1, [x + w - 1, y + 4], [x + w * 1.5, y + 4])
  }
}
export function islandRoads(p) {
  const rand = random(143)
  const a = -870,
    b = 530,
    d = 190
  const island = (e, z) => [
    [a - e, a - e, z],
    [b + e, a - e, z],
    [b + e, d + e, z],
    [-150 + e, d + e, z],
    [-150 + e, b + e, z],
    [a - e, b + e, z],
  ]
  for (const [size, color] of [
    [58, '#1c9ba033'],
    [32, '#29a6a633'],
    [14, '#23969e77'],
    [4, '#9ae6cc99'],
  ])
    p.face(color, island(size, -18))
  for (const [z, color] of [
    [-18, '#101c32'],
    [-11, '#39475a'],
    [-6, '#485c71'],
    [0, quay],
  ])
    p.face(color, island(0, z))
  const g = p.c.createLinearGradient(-500, -750, 50, 520)
  g.addColorStop(0, '#18243a')
  g.addColorStop(0.54, road)
  g.addColorStop(1, '#28374d')
  p.face(g, island(-8, 0))
  for (const f of families) {
    if (f.id === 'boat') continue
    const c = p.c
    c.save()
    c.translate(f.x, f.y)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        const x = a * 116,
          y = b * 72
        const [u, v] = xy(x, y)
        p.glow(u, v, 119, f.color, 0.19, 0.53)
        p.glow(u * 1.2, v * 1.2, 79, '#f99c56', 0.24, 0.55)
      }
    }
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    const u = (i - 2.5) * block
    for (let v = -850; v < (i === 3 ? 170 : 510); v += 26) {
      if (Math.abs(((v + 850) % 340) - 170) > 132) continue
      if (i < 3 || v < 170) p.slab(u - 0.9, v, 1.8, 13, 0, '#95a5ac90')
      if (i < 3 || v < 170) p.slab(v, u - 0.9, 13, 1.8, 0, '#95a5ac90')
    }
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = -20; k <= 20; k += 8) {
        const x = (i - 1.5) * block,
          y = (j - 1.5) * block
        for (const a of [-50, 39]) {
          p.slab(x + k, y + a, 4, 11, 0, '#8d9ca872')
          p.slab(x + a, y + k, 11, 4, 0, '#8d9ca872')
        }
      }
    }
  }
  for (let k = -850; k < 510; k += 56) {
    for (const side of [0, 1]) {
      const e = side ? (k > -150 ? 184 : 524) : k > 180 ? -156 : 524
      const x = side ? k : e,
        y = side ? e : k
      p.box(x - 3, y - 3, 6, 6, -2, 6, '#93969a', '#38455c', dark)
      const [u, v] = xy(x, y)
      p.disc(u, v - 4, 2, gold)
      if (k % 2 === 0)
        for (let i = 0; i < 16; i++) {
          const dx = (rand() - 0.5) * 12
          p.line('#ffc47755', 1.5, [u + dx - 2, v + 23 + i * 3], [u + dx + rand() * 8, v + 23 + i * 3])
        }
    }
  }
  for (const [x, y] of [
    [990, 225],
    [270, 720],
    [-1100, 53],
    [360, 660],
    [-355, 1110],
    [-109, 418],
  ])
    buoy(p, x, y)
}

function buoy(p, x, y) {
  p.disc(x, y, 12, '#082337', 5, '#56a4ac')
  p.disc(x, y - 3, 9, '#bc5053', 4)
  p.line(ink, 3, [x - 5, y - 3], [x, y - 21], [x + 5, y - 3])
  p.disc(x, y - 22, 3, neon)
  p.glow(x, y - 22, 16, '#ff503a', 0.6)
}
function lamp(p, x, y, size = 1) {
  const [u, v] = xy(x, y, 4),
    top = v - 35 * size
  p.glow(u, v, 51, '#ffc365', 0.54, 0.55)
  p.line(ink, 3, [u, v], [u, top])
  p.line('#9197a0', 0.8, [u + 1, v], [u + 1, top])
  p.disc(u, v - 1, 3, ink, 2)
  p.poly(ink, [u - 6, top - 9], [u, top - 14], [u + 6, top - 9], [u + 3, top + 1], [u - 3, top + 1])
  p.glow(u, top - 5, 31, '#ffaf37', 0.72)
  p.poly(cream, [u - 3.4, top - 8], [u + 3.4, top - 8], [u + 2, top - 1], [u - 2, top - 1])
}
function doorman(p, x, y, color, flip = 1) {
  const c = p.c
  c.save()
  c.translate(...xy(x, y, 5))
  c.scale(flip, 1)
  p.disc(-1, 1, 8, '#080e22aa', 3)
  p.line('#0a1020', 3, [-3, 0], [-2, -7], [2, -7], [3, 0])
  p.path(
    [
      [-5, -12],
      [-2, -15],
      [2, -15],
      [5, -12],
      [4, -5],
      [-4, -5],
    ],
    '#233045',
    '#080e1f',
    1.5,
  )
  p.poly(cream, [-2, -14], [3, -14], [1, -8])
  p.line(color, 1.6, [1, -13], [1, -9])
  p.disc(1, -16, 3.8, '#e7a878', 3.8, ink)
  p.path(
    [
      [-4, -18],
      [-3, -22],
      [3, -23],
      [5, -18],
    ],
    '#202434',
    ink,
    1.3,
  )
  p.line(color, 1.4, [-4, -19], [4, -19])
  p.line('#080e1f', 2, [-6, -18], [7, -18])
  p.line('#9c6245', 1.4, [4, -15], [8, -14])
  p.disc(8, -14, 0.9, neon)
  c.restore()
}
function palm(p, x, y, size = 1, flip = 1) {
  const [u, v] = xy(x, y, 5)
  const c = p.c
  c.save()
  c.translate(u, v)
  c.scale(size * flip, size)
  p.disc(3, 0, 15, '#0a172f88', 6)
  p.path(
    [
      [-3, 0],
      [0, -28],
      [7, -56],
      [12, -56],
      [5, -28],
      [3, 0],
    ],
    '#554559',
    ink,
    1.7,
  )
  p.line('#ce8961', 1.5, [2, -2], [4, -27], [10, -55])
  for (let a = 6; a < 45; a += 6) p.line(ink, 1, [a * 0.15 - 3, -a], [a * 0.18 + 1, -a - 2])
  c.translate(9, -53)
  for (let i = 0; i < 8; i++) {
    c.save()
    c.rotate([-2.7, -1.98, -0.95, -0.4, 0.16, 2.75, 2.05, 0.99][i])
    c.scale([0.86, 0.7, 0.84, 1, 0.97, 0.95, 0.63, 0.73][i], i === 5 ? -1 : 0.88)
    p.path(
      [
        [0, 0],
        [6, -7],
        [16, -10],
        [25, -8],
        [35, 0],
        [25, -3],
        [25, 0],
        [20, -3],
        [20, 1],
        [13, -3],
        [11, 1],
        [8, -1],
      ],
      ['#1f7069', '#319074', '#318271', '#2f9d7c', '#17615e', '#247261', '#11505a', '#16535a'][i],
      dark,
      1.3,
    )
    p.line(i < 4 ? '#72be8d' : '#3a876f', 1, [1, -1], [12, -7], [21, -7], [29, -4])
    c.restore()
  }
  c.restore()
}
function shrub(p, x, y, r = 15) {
  const [u, v] = xy(x, y, 6)
  p.disc(u, v, r + 4, '#0a152b99', r * 0.54)
  for (const [a, b, s] of [
    [-0.45, -0.5, 0.68],
    [0.3, -0.65, 0.8],
    [0.77, -0.3, 0.46],
    [-0.15, -0.25, 0.63],
  ]) {
    const l = u + a * r,
      t = v + b * r
    p.disc(l, t, s * r, '#164752', s * r * 0.94, dark)
    p.disc(l, t - s * r * 0.3, s * r * 0.89, '#206361', s * r * 0.62)
    p.disc(l + 2, t - s * r * 0.6, s * r * 0.55, '#338573', s * r * 0.32)
  }
}
function tank(p, x, y, h) {
  const [u, v] = xy(x, y, h)
  for (const d of [-11, 11]) {
    p.line(dark, 2.5, [u + d, v], [u + d * 0.7, v - 21], [u - d, v])
    p.line('#a37d77', 1, [u + d + 1, v], [u + d * 0.7 + 1, v - 21])
  }
  p.path(
    [
      [u - 15, v - 39],
      [u + 15, v - 39],
      [u + 15, v - 17],
      [u + 9, v - 13],
      [u - 9, v - 13],
      [u - 15, v - 17],
    ],
    '#724d55',
    ink,
    2,
  )
  for (let i = -8; i < 13; i += 4) p.line(i < 0 ? '#493b4b' : '#aa7460', 2, [u + i, v - 37], [u + i, v - 15])
  for (let i of [-31, -20])
    p.line(dark, 2, [u - 15, v + i], [u - 7, v + i + 3], [u + 7, v + i + 3], [u + 15, v + i])
  p.path(
    [
      [u - 18, v - 38],
      [u, v - 48],
      [u + 18, v - 38],
      [u + 9, v - 34],
      [u - 9, v - 34],
    ],
    '#344761',
    ink,
    1.5,
  )
  p.line('#9a9da6', 1, [u, v - 48], [u + 18, v - 38])
}
function side(p, x, y, w, d, dir) {
  return dir === 1
    ? (i, z, out = 0) => [x + i, y + d + out, z]
    : (i, z, out = 0) => [x + w + out, y + d - i, z]
}
function windows(p, x, y, w, d, base, h, rand, step, style) {
  for (const dir of [1, -1]) {
    const a = side(p, x, y, w, d, dir),
      span = dir === 1 ? w : d
    const n = Math.max(2, Math.floor((span - 4) / step)),
      pitch = (span - 6) / n
    for (let k = 0; k < n; k++) {
      const i = 3 + k * pitch + pitch * 0.24,
        j = i + pitch * 0.52
      for (let z = base + 6; z <= base + h - 11; z += 16) {
        const light = rand(),
          color = light < 0.49 ? '#20314a' : light < 0.71 ? '#db8e58' : light < 0.89 ? '#ffce79' : '#86ccc2'
        const b = style === 'bank' ? base + h - 8 : z + 9
        p.face(color, [a(i, z), a(j, z), a(j, b), a(i, b)], dark, 1.5)
        p.wire('#232e43', 0.9, a(i, b - 3), a(j, b - 3))
        p.wire(dir === 1 ? '#8a7580' : '#ba9790', 1, a(i - 1, z - 1), a(j + 1, z - 1))
        if (style === 'bank') break
      }
    }
  }
}
function awning(p, x, y, w, d, z, dir, color) {
  const a = side(p, x, y, w, d, dir)
  const n = 9,
    span = (dir === 1 ? w : d) - 4
  for (let i = 0; i < n; i++) {
    const l = 2 + (i * span) / n,
      r = l + span / n
    const dye = i % 2 ? '#ffd99b' : color
    p.face(dye, [a(l, z), a(r, z), a(r, z - 6, 9), a(l, z - 6, 9)])
    p.face(mix(dye, ink, 0.28), [a(l, z - 6, 9), a(r, z - 6, 9), a(r, z - 10, 9), a(l, z - 10, 9)])
  }
}
function store(p, x, y, w, d, h, rand, theme, kind) {
  const col = ['#706780', '#706073', '#55617c', '#89595f', '#536e82'][kind % 5]
  p.box(x, y, w, d, 4, h, '#546079', mix(col, dark, 0.3), col)
  windows(p, x, y, w, d, 4, h, rand, 12)
  p.box(x - 2, y - 2, w + 4, d + 4, h + 3, 4, '#79859c', '#443e5d', '#555169')
  p.slab(x + 2, y + 2, w - 4, d - 4, h + 7, '#39445c')
  if (kind % 2) tank(p, x + w * 0.52, y + d * 0.42, h + 7)
  else {
    p.box(x + 6, y + 6, 15, 13, h + 7, 6, '#8994a1', '#37425b', '#666478')
    for (let k = 0; k < 4; k++)
      p.wire(dark, 1, [x + 9, y + 9 + k * 2, h + 13], [x + 17, y + 9 + k * 2, h + 13])
  }
  awning(p, x, y, w, d, 22, kind % 2 ? 1 : -1, theme)
}
function stack(p, x, y, z, h) {
  const [u, v] = xy(x, y, z)
  p.path(
    [
      [u - 10, v],
      [u - 7, v - h],
      [u + 7, v - h],
      [u + 10, v],
    ],
    '#783f4c',
    ink,
    2,
  )
  p.line('#c37560', 4, [u + 5, v], [u + 4, v - h])
  for (let i = 10; i < 36; i += 14) p.line('#e8b993', 6, [u - 7, v - h + i], [u + 7, v - h + i])
  p.disc(u, v - h, 9, ink, 4, '#dc9777', 2)
}
function landmark(p, f, count, rand) {
  const type = types[f.index],
    sign = signs[f.index]
  const club = ['club', 'casino', 'hotel'].includes(type),
    industrial = type === 'works'
  const z = height(f, count)
  const c = f.color,
    light = mix(c, '#fff5d4', 0.48)
  const wall = mix('#746277', c, 0.39),
    shade = mix(wall, dark, 0.52),
    top = mix('#75829a', c, 0.31)
  const w = 114,
    d = 100,
    x = -w / 2,
    y = -d / 2
  const trim = (a, b, r, t, h, col = light) => {
    p.box(a - 2, b - 2, r + 4, t + 4, h, 4, top, dark, shade)
    p.wire(col, 2, [a - 2, b + t + 2, h + 2], [a + r + 2, b + t + 2, h + 2], [a + r + 2, b - 2, h + 2])
  }
  p.box(x - 10, y - 10, w + 20, d + 20, 3, 5, '#838091', '#394160', '#59587a')
  for (let i = 0; i < 3; i++)
    p.box(x + 26, y + d + 10 + i * 4, 58, 5, 4, 5 - i * 1.6, '#ada1a0', '#665370', '#504f6c')
  p.box(x, y, w, d, 8, 29, top, shade, wall)
  for (const dir of [1, -1]) {
    const a = side(p, x, y, w, d, dir),
      n = dir === 1 ? 7 : 6
    for (let k = 0; k < n; k++) {
      const u = 6 + k * 15
      p.face(
        k === 3 ? dark : k % 3 ? '#ffb961' : '#d87649',
        [a(u, 10), a(u + 11, 10), a(u + 11, 29), a(u, 29)],
        ink,
        2,
      )
      p.wire(dark, 1.5, a(u, 24), a(u + 11, 24))
      p.wire(dark, 1.2, a(u + 5, 10), a(u + 5, 24))
    }
    if (type === 'villa' || type === 'jazz') awning(p, x, y, w, d, 32, dir, c)
  }
  trim(x, y, w, d, 35)
  p.glow(53, 22, 58, '#ff973e', 0.34, 0.5)
  const a = club ? -39 : -52,
    b = club ? -33 : -45,
    r = -2 * a,
    t = -2 * b
  const tint = (base, accent) => {
    const dye = p.c.createLinearGradient(0, -z, 0, 3)
    dye.addColorStop(0, mix(base, accent, 0.22))
    dye.addColorStop(0.75, base)
    dye.addColorStop(1, mix(base, dark, 0.5))
    return dye
  }
  p.box(a, b, r, t, 39, z - 39, top, tint(shade, c), tint(wall, light))
  windows(p, a, b, r, t, 39, z - 39, rand, industrial ? 12 : 16, type)
  trim(a, b, r, t, z)
  p.slab(a + 3, b + 3, r - 6, t - 6, z + 4, mix(shade, ink, 0.39))
  if (club) {
    p.box(-24, -21, 48, 42, z + 4, 17, top, shade, wall)
    trim(-24, -21, 48, 42, z + 19)
    p.box(-14, -11, 28, 22, z + 23, 8, light, shade, c)
    for (const k of [-1, 1]) {
      const a = side(p, -24, -21, 48, 42, k)
      for (let l = 4; l < 40; l += 6) p.wire(cream, 2.3, a(l, z + 8), a(l, z + 16))
    }
    p.wire(cream, 1.5, [-14, 11, z + 30], [14, 11, z + 30], [14, -11, z + 30])
    p.glow(0, -z - 20, 45, c, 0.6, 0.78)
    for (const i of [0, 1, 2]) {
      const ox = i * 5
      p.wire(light, 2.4, [a + r - ox, b + t + 1, 40], [a + r - ox, b + t + 1, z + 12 - i * 4])
      p.wire(light, 2.4, [a + r + 1, b + t - ox, 40], [a + r + 1, b + t - ox, z + 12 - i * 4])
    }
    p.line(ink, 3, [0, -z - 31], [0, -z - 52])
    p.disc(0, -z - 52, 2.3, neon)
    p.glow(0, -z - 52, 12, '#ff5b52', 0.8)
    if (type === 'casino') {
      for (let i = 0; i < 3; i++) {
        const x = 55 + i * 13,
          y = -z + 14 - i * 6
        p.path(
          [
            [x, y - 8],
            [x + 6, y - 1],
            [x, y + 8],
            [x - 6, y + 1],
          ],
          gold,
          dark,
          1.2,
        )
        p.disc(x, y, 2, cream)
      }
    }
  } else if (industrial) {
    for (const i of [-32, -3]) stack(p, i, -26, z + 4, 61)
    for (let i = 0; i < 3; i++) p.box(-38 + i * 25, 7, 18, 23, z + 4, 7, '#8491a5', '#393c5b', '#526887')
  } else if (type === 'bank') {
    for (let i = 0; i < 6; i++) p.box(a + 4 + i * 18, b + t, 6, 6, 37, z - 34, light, '#76627a', '#dcc29b')
    p.face(
      '#b9a093',
      [
        [a, b + t, z + 6],
        [a + r, b + t, z + 6],
        [a + r / 2, b + t, z + 29],
      ],
      ink,
      2,
    )
    p.face(
      '#545977',
      [
        [a + r, b + t, z + 6],
        [a + r, b, z + 6],
        [0, b, z + 29],
        [0, b + t, z + 29],
      ],
      ink,
      2,
    )
  } else if (type === 'villa') {
    p.face(
      '#844954',
      [
        [a, b + t, z + 4],
        [a + r, b + t, z + 4],
        [a + r - 20, 0, z + 31],
        [a + 20, 0, z + 31],
      ],
      ink,
      1.5,
    )
    p.face(
      '#ca7256',
      [
        [a + r, b + t, z + 4],
        [a + r, b, z + 4],
        [a + r - 20, 0, z + 31],
      ],
      ink,
      1.5,
    )
    p.face(
      '#af5a4d',
      [
        [a, b + t, z + 4],
        [a, b, z + 4],
        [a + 20, 0, z + 31],
      ],
      ink,
      1.5,
    )
    p.wire('#ffb47e', 2, [a, b + t, z + 4], [a + r, b + t, z + 4], [a + r, b, z + 4])
  } else if (type === 'cinema') {
    p.box(-42, 32, 80, 9, z + 4, 30, top, dark, shade)
    p.label(-2, 42, z + 19, 1, '★  ★  ★', 66, 16, gold)
    tank(p, 19, -19, z + 4)
  } else if (type === 'jazz') {
    p.box(-34, -30, 68, 48, z + 4, 4, '#8f8297', shade, ink)
    p.slab(-30, -26, 60, 40, z + 8, '#197987', light, 1.5)
    for (let i = 0; i < 7; i++)
      p.wire('#80e3db', 0.9, [-25 + i * 6, -12 + (i % 3) * 7, z + 8], [-20 + i * 6, -15 + (i % 3) * 7, z + 8])
    for (const i of [-31, 4, 23]) p.box(i, 24, 11, 14, z + 4, 3, '#e3a77b', shade, wall)
    p.glow(0, -z - 10, 50, '#74e8ef', 0.24, 0.45)
  } else {
    tank(p, -24, -14, z + 4)
    p.box(12, -30, 19, 18, z + 4, 14, top, shade, wall)
    p.box(10, -32, 23, 22, z + 18, 3, top, dark, shade)
  }
  const width = sign.length > 5 ? 83 : 69
  p.box(-width / 2, y + d + 1, width, 12, 27, 23, c, dark, shade)
  const fy = y + d + 13
  for (let k = 0; k <= width - 3; k += 5)
    for (const h of [29, 48]) p.disc(...xy(k - width / 2 + 2, fy, h), 0.96, cream)
  p.label(0, fy, 38, 1, sign, width - 7, 16, cream)
  p.glow(-fy, fy * slope - 39, 63, c, 0.35)
  p.glow(-fy, fy * slope, 71, '#ff9342', 0.5, 0.52)
  if (!industrial && type !== 'bank') {
    const name = ['9', 'V', 'B', 'H', 'L', 'A', '♪', 'L', '★', 'S', 'O', 'D', 'S', 'A', 'A'][f.index]
    const [u, v] = xy(a + r, b + t - 22, z - 7)
    p.disc(u, v, 15, dark, 15, c, 4)
    p.disc(u, v, 13, dark, 13, light, 1)
    p.c.font = 'bold 20px Georgia'
    p.c.fillStyle = cream
    p.c.textAlign = 'center'
    p.c.fillText(name, u, v + 6)
    p.glow(u, v, 27, c, 0.32)
  }
  if (club) {
    const [u, v] = xy(a + r, b + t, z * 0.59)
    p.glow(u, v, 38, c, 0.38, 1.65)
    p.wire('#ffecbd', 1.3, [a + r, b + t, 40], [a + r, b + t, z + 8])
  }
  doorman(p, 19, 78, c, -1)
  if (count > 1) doorman(p, -20, 78, c)
}

function dock(p) {
  p.box(-68, -151, 136, 28, -9, 10, paving, '#29394f', dark)
  p.box(-158, -99, 34, 44, -9, 10, paving, '#29394f', dark)
  p.face('#102338', [
    [-122, -123, -9],
    [116, -123, -9],
    [116, 20, -9],
    [-122, 20, -9],
  ])
  p.box(-126, -126, 252, 146, -9, 12, quay, '#3e4256', dark)
  for (const i of [-99, 0, 99]) {
    p.box(i - 12, 20, 24, 98, -8, 9, '#936657', '#372f44', '#533649')
    for (let j = 20; j < 119; j += 6) p.wire('#5d4047', 1.2, [i - 12, j, 2], [i + 12, j, 2])
    for (const j of [32, 74, 116])
      for (const a of [-12, 10]) p.box(i + a - 2, j, 4, 4, -9, 16, '#d7ab81', '#44394c', '#6a4949')
    lamp(p, i, 112, 0.7)
    const [u, v] = xy(i, 112)
    for (let j = 0; j < 14; j++)
      p.line('#ffb75b77', 1.5, [u - 2 - (j % 3), v + 18 + j * 3], [u + 6 * Math.sin(j) + 4, v + 18 + j * 3])
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3 - j; i++) {
      const x = 70 + i * 14,
        z = 4 + j * 15
      p.box(x, -22, 13, 17, z, 14, '#c79464', '#815054', '#97594b')
      p.wire('#cd9468', 1.4, [x + 1, -5, z + 2], [x + 12, -5, z + 13])
      p.wire('#cd9468', 1.4, [x + 12, -5, z + 2], [x + 1, -5, z + 13])
    }
  for (let i = 0; i < 3; i++) {
    const y = -112 + i * 19,
      c = ['#dc7655', '#6985a0', '#e4ab63'][i]
    p.box(55, y, 54, 17, 4, 16, c, mix(c, dark, 0.46), mix(c, dark, 0.33))
    for (let x = 59; x < 107; x += 5)
      p.wire('#15172859', 1.5, [x, y + 2, 20], [x, y + 15, 20], [x, y + 17, 7])
  }
}
function lighthouse(p, x, y) {
  const [u, v] = xy(x, y, 5)
  p.disc(u, v, 25, dark, 12)
  for (let i = 0; i < 5; i++) {
    const w = 18 - i * 1.6,
      t = v - i * 16
    p.path(
      [
        [u - w, t],
        [u, t + 5],
        [u + w, t],
        [u + w - 1.6, t - 16],
        [u, t - 12],
        [u - w + 1.6, t - 16],
      ],
      i % 2 ? '#d7504a' : '#e6d4b3',
      dark,
      1,
    )
    p.poly('#27234266', [u - w, t], [u, t + 5], [u, t - 12], [u - w + 1.6, t - 16])
  }
  p.disc(u, v - 79, 17, dark, 7)
  p.path(
    [
      [u - 10, v - 80],
      [u - 10, v - 97],
      [u + 10, v - 97],
      [u + 10, v - 80],
    ],
    cream,
    dark,
    2,
  )
  p.poly('#b44442', [u - 15, v - 97], [u, v - 110], [u + 15, v - 97])
  p.glow(u, v - 88, 32, '#ffb649', 0.86)
}

export function district(p, f, count) {
  const rand = random(f.index * 671 + 2047),
    boat = f.id === 'boat'
  if (boat) {
    dock(p)
    p.c.save()
    p.c.translate(26, -35)
    p.c.scale(0.82, 0.82)
    landmark(p, f, count, rand)
    p.c.restore()
    lighthouse(p, -91, -3)
    lamp(p, 117, 8)
    return
  }
  const tint = mix(f.color, '#ffffff', 0.26)
  p.face('#10183198', border(134, -4))
  p.face('#25354c', border(130, 0))
  p.face(paving, border(130, 4), quay, 1.6)
  p.face('#374760', border(112, 4))
  p.face(mix('#384458', f.color, 0.21), border(91, 4), mix(paving, tint, 0.28), 1.3)
  for (let k = -100; k <= 100; k += 20)
    for (const a of [-1, 1]) {
      p.wire('#26365388', 1, [k, 113 * a, 4], [k, 129 * a, 4])
      p.wire('#26365388', 1, [113 * a, k, 4], [129 * a, k, 4])
    }
  const extent = Math.min(121, 93 + Math.sqrt(count) * 6)
  p.face(null, border(extent, 5, 22), mix(paving, tint, 0.62), 1.8)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const k = extent
      p.wire(
        tint,
        3,
        [a * k, b * (k - 41), 5],
        [a * k, b * (k - 22), 5],
        [a * (k - 22), b * k, 5],
        [a * (k - 41), b * k, 5],
      )
    }
  const variant = f.index % 4
  for (const i of [-1, 1]) {
    const x = i === 1 ? 53 : -107,
      y = i === 1 ? -104 : 45
    if ((variant === 1 && i === 1) || (variant === 2 && i === -1) || variant === 3) {
      store(p, x, y, 51, 51, 30 + Math.floor(rand() * 2) * 16, rand, f.color, f.index + (i === 1 ? 1 : 0))
    } else {
      p.box(x, y, 53, 56, 4, 3, '#20545b', dark, ink)
      for (let a = 0; a < 4; a++)
        shrub(p, x + 8 + (a % 2) * 30, y + 9 + Math.floor(a / 2) * 27, 12 + rand() * 10)
      palm(p, x + 24, y + 20, 1.32, i)
    }
  }
  for (let i = 0; i < 3; i++) shrub(p, -75 + i * 25, -83, 17)
  palm(p, -84, -63, 1.3, -1)
  p.slab(-71, -58, 150, 132, 4, '#0e183685')
  landmark(p, f, count, rand)
  for (const a of [-1, 1]) {
    const x = a === 1 ? 82 : -32,
      y = a === 1 ? -30 : 80
    p.box(x, y, 33, 21, 4, 4, '#245353', '#182d41', '#223748')
    shrub(p, x + 9, y + 9, 10)
    shrub(p, x + 22, y + 9, 11)
    if (a === 1 || variant !== 2) palm(p, x + 9, y + 11, 0.86, a)
    lamp(p, a === 1 ? 117 : -58, a === 1 ? -59 : 117)
    lamp(p, a === 1 ? 60 : -114, a === 1 ? -114 : 60)
  }
  if (variant === 0 || variant === 2) {
    p.disc(...xy(81, 80, 4), 31, dark, 16, quay, 3)
    p.disc(...xy(81, 80, 6), 27, '#2f959d', 13)
    const [u, v] = xy(81, 80, 8)
    p.line('#9ae2d3', 3, [u, v], [u, v - 16])
    p.disc(u, v - 11, 12, '#58bbb5', 4, cream)
    for (const side of [1, -1]) {
      p.line(
        '#75ddd3',
        1.3,
        [u, v - 15],
        [u + side * 6, v - 23],
        [u + side * 10, v - 24],
        [u + side * 14, v - 22],
        [u + side * 18, v - 16],
        [u + side * 21, v + 1],
      )
      p.disc(u + side * 21, v + 1, 4, '#a9eddb', 1.5)
    }
    p.line('#bff8dd', 1.5, [u, v - 15], [u, v - 31])
    p.glow(u, v - 5, 24, '#74ffd8', 0.48)
  } else {
    for (let i = 0; i < 3; i++) shrub(p, 53 + i * 16, 96 - i * 9, 10)
    palm(p, 92, 78, 1.02, 1)
  }
  lamp(p, 109, 104, 0.9)
}

export const ordered = [...families].sort((a, b) => a.y - b.y)
export const center = [0, -block * slope]
