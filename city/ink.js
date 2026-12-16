import { slope } from './families.js'

export const ink = '#101a30'
export const gold = '#ffce72'
export const cream = '#fff0b6'
export const xy = (x, y, h = 0) => [x - y, (x + y) * slope - h]
export function mix(a, b, t) {
  const n = parseInt(a.slice(1), 16),
    m = parseInt(b.slice(1), 16)
  return (
    '#' +
    [16, 8, 0]
      .map((i) =>
        Math.round(((n >> i) & 255) * (1 - t) + ((m >> i) & 255) * t)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function paper(w, h, scale, paint) {
  const sheet = document.createElement('canvas')
  sheet.width = Math.ceil(w * scale)
  sheet.height = Math.ceil(h * scale)
  const c = sheet.getContext('2d')
  c.scale(scale, scale)
  c.translate(w / 2, h / 2)
  c.lineCap = c.lineJoin = 'round'
  paint(new Pen(c))
  return sheet
}
export class Pen {
  constructor(c) {
    this.c = c
  }
  path(points, fill, edge, width = 1, close = true) {
    const c = this.c
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    if (close) c.closePath()
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = width
      c.stroke()
    }
  }
  line(color, width, ...points) {
    this.path(points, null, color, width, false)
  }
  wire(color, width, ...points) {
    this.line(color, width, ...points.map((p) => xy(...p)))
  }
  poly(color, ...points) {
    this.path(points, color)
  }
  face(color, points, edge, width) {
    this.path(
      points.map((p) => xy(...p)),
      color,
      edge,
      width,
    )
  }
  slab(x, y, w, d, h, color, edge, width) {
    this.face(
      color,
      [
        [x, y, h],
        [x + w, y, h],
        [x + w, y + d, h],
        [x, y + d, h],
      ],
      edge,
      width,
    )
  }
  box(x, y, w, d, z, h, top, left, right, edge = ink, lw = 1.25) {
    const t = z + h
    this.face(
      left,
      [
        [x, y + d, z],
        [x + w, y + d, z],
        [x + w, y + d, t],
        [x, y + d, t],
      ],
      edge,
      lw,
    )
    this.face(
      right,
      [
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, y + d, t],
        [x + w, y, t],
      ],
      edge,
      lw,
    )
    this.slab(x, y, w, d, t, top, edge, lw)
  }
  disc(x, y, r, color, ry = r, edge, lw = 1) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = lw
      c.stroke()
    }
  }
  glow(x, y, r, color, opacity = 1, ratio = 1) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.scale(1, ratio)
    c.globalAlpha *= opacity
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, color)
    g.addColorStop(0.38, color + '66')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(-r, -r, r * 2, r * 2)
    c.restore()
  }
  label(x, y, h, side, text, width, size, color) {
    const c = this.c
    c.save()
    c.translate(...xy(x, y, h))
    c.transform(1, side * slope, 0, 1, 0, 0)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.font = `1000 ${size}px Arial,sans-serif`
    c.fillText(text, 0, 0, width)
    c.restore()
  }
}
