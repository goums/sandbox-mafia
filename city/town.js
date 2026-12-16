import { mix, random, xy } from './ink.js'
import { assets } from './assets.js'
import { block, slope, families } from './families.js'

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
const heights = [112, 185, 180, 167, 153, 160, 130, 137, 136, 142, 182, 166, 144, 151, 138]
const growth = (count) => Math.min(1, Math.sqrt(count / 20))
export function height(f, count) {
  return heights[f.index] * (0.84 + 0.24 * growth(count)) + (f.index === 0 ? 36 : 0)
}
export function outskirts(p) {
  const rand = random(663)
  const c = p.c
  c.drawImage(assets.waterfront, -2900, -1930, 5800, 3420)
  c.save()
  p.face(null, [
    [-4500, -4500, -18],
    [4500, -4500, -18],
    [4500, 190, -18],
    [-150, 190, -18],
    [-150, 530, -18],
    [-4500, 530, -18],
  ])
  c.rect(-3000, -1800, 6000, 3600)
  c.clip('evenodd')
  const g = c.createLinearGradient(300, -800, -300, 930)
  g.addColorStop(0, '#152442cc')
  g.addColorStop(0.68, '#0e556d55')
  g.addColorStop(1, '#12365088')
  c.fillStyle = g
  c.fillRect(-3200, -2000, 6400, 4000)
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 4060 - 2030,
      y = rand() * 2320 - 1100,
      w = 3 + rand() * 20
    p.line(i % 3 ? '#6accd323' : '#091c3444', 1 + rand() * 2, [x, y], [x + w, y])
    if (i % 6 === 0) p.line('#96ece93b', 1, [x + w - 1, y + 4], [x + w * 1.5, y + 4])
  }
  c.restore()
  const blocks = []
  const neighbors = new Map()
  for (let i = -11; i <= 12; i++)
    for (let j = -11; j <= (i < 2 ? 3 : 2); j++) {
      if (i >= 0 && i < 4 && j >= 0) continue
      const x = (i - j) * block,
        y = (i + j - 4) * block * slope
      if (Math.abs(x) > 3200 || y < -2200 || y > 1750) continue
      const distance = Math.max(0, -i, i - 3, -j)
      const avoid = [neighbors.get(`${i - 1}:${j}`), neighbors.get(`${i}:${j - 1}`)]
      const choices = [0, 1, 2, 3, 4, 5].filter((k) => !avoid.includes(k) && !(k === 1 && avoid.includes(0)))
      const index =
        j >= 2 && !avoid.includes(2) && rand() < 0.63 ? 2 : choices[Math.floor(rand() * choices.length)]
      neighbors.set(`${i}:${j}`, index)
      blocks.push({ x, y, distance, index, flip: rand() < 0.5 ? -1 : 1 })
    }
  c.save()
  for (const { x, y, distance, index, flip } of blocks.sort((a, b) => a.y - b.y)) {
    c.save()
    c.translate(x, y)
    c.scale(flip, 1)
    c.globalAlpha = 0.65 * Math.exp(-0.4 * (distance - 1))
    for (let i = -120; i < 138; i += 28) {
      p.slab(i, -171, 14, 1.9, 0, '#8d9ca888')
      p.slab(-171, i, 1.9, 14, 0, '#8d9ca888')
    }
    p.glow(0, -4, 240, '#384464', 0.54, 0.52)
    c.drawImage(assets[`outer-${index}`], -272, -276, 544, 422)
    c.restore()
  }
  for (const [w, h] of [
    [2900, 0],
    [0, 1710],
  ]) {
    const fog = c.createLinearGradient(-w, -220 - h, w, h - 220)
    for (const [stop, alpha] of [
      [0, 'ff'],
      [0.11, 'a6'],
      [0.23, '18'],
      [0.32, '00'],
      [0.68, '00'],
      [0.77, '18'],
      [0.89, 'a6'],
      [1, 'ff'],
    ])
      fog.addColorStop(stop, '#172640' + alpha)
    c.fillStyle = fog
    c.fillRect(-2900, -1930, 5800, 3420)
  }
  c.restore()
}
export function cityRoads(p) {
  const rand = random(143)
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
        p.glow(u, v, 119, f.color, 0.17, 0.53)
        p.glow(u * 1.2, v * 1.2, 79, '#f99c56', 0.13, 0.55)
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
          if (a < 0 || i < 1 || j < 2) p.slab(x + k, y + a, 4, 11, 0, '#8d9ca872')
          if (a < 0 || i < 2 || j < 2) p.slab(x + a, y + k, 11, 4, 0, '#8d9ca872')
        }
      }
    }
  }
  for (let k = -1354; k < 1182; k += 56) {
    for (const side of k > 180 && k < 510 ? [0, 1] : [1]) {
      const e = side ? (k > -150 ? 184 : 524) : k > 180 ? -156 : 524
      const x = side ? k : e,
        y = side ? e : k
      const [u, v] = xy(x, y)
      p.glow(u, v - 10, 13, '#ffac40', 0.6)
      if (k % 3)
        for (let i = 0; i < 13; i++) {
          const dx = (rand() - 0.5) * 12
          p.line('#ffc4773a', 1.2, [u + dx - 2, v + 23 + i * 3], [u + dx + rand() * 8, v + 23 + i * 3])
        }
    }
  }
  for (const [x, y] of [
    [530, 623],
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
  p.c.drawImage(assets.buoy, x - 26, y - 37, 52, 52)
  p.glow(x, y - 24, 19, '#ff4736', 0.66)
}
export function district(p, f, count) {
  const k = growth(count),
    dock = f.index === 0
  const c = p.c
  c.imageSmoothingQuality = 'high'
  if (!dock) {
    p.face('#0b14267a', border(132, -5))
  } else {
    for (const x of [-99, 0, 99]) {
      const [u, v] = xy(x + 10, 115)
      p.glow(u, v + 16, 52, '#f89639', 0.5, 0.56)
      for (let i = 0; i < 16; i++) {
        const w = 3 + 4 * Math.sin(i * 19.23)
        p.line('#ffd57c55', 1.2, [u - w, v + 16 + i * 3], [u + Math.sin(i * 2) * 6 + 3, v + 16 + i * 3])
      }
    }
  }
  c.drawImage(assets['yard-' + f.index], -272, -228, 544, 384)
  if (!dock) {
    const r = 111 + 12 * k,
      colour = mix(f.color, '#ffffff', 0.23)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        p.wire(
          colour,
          2 + 1.8 * k,
          [a * r, b * (r - 36), 4],
          [a * r, b * (r - 14), 4],
          [a * (r - 14), b * r, 4],
          [a * (r - 36), b * r, 4],
        )
      }
    for (const a of [-1, 1]) {
      for (const [x, y] of [
        [114 * a, -41 * a],
        [-60 * a, 114 * a],
      ])
        p.glow(...xy(x, y, 39), 19, '#ffb141', 0.45)
    }
    p.glow(...xy(104, 100, 39), 17, '#ffb141', 0.45)
  } else {
    p.glow(-84, -179, 42, '#ffd66b', 0.69)
    for (const x of [-99, 0, 99]) p.glow(...xy(x + 10, 115, 31), 19, '#ffb141', 0.56)
  }
  const x = dock ? 45 : 0,
    y = dock ? -36 : -4
  c.save()
  c.translate(x, y)
  const w = 0.94 + 0.09 * k,
    h = 0.84 + 0.24 * k
  c.scale(w, h)
  p.glow(0, 5, 133, '#090f20', 0.62, 0.54)
  p.glow(-58, 34, 64, '#ff9f4f', 0.38, 0.47)
  c.drawImage(assets['hq-' + f.index], -156, -229, 312, 312)
  c.restore()
}

export const ordered = [...families].sort((a, b) => a.y - b.y)
export const center = [0, -block * slope]
