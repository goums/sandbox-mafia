import { families } from './families.js'
import { ink, cream, mix, Pen, paper } from './ink.js'
import {
  district,
  height,
  outskirts,
  cityRoads,
  ordered,
  center,
  construction,
  tier,
  quarters,
} from './town.js'
import { vehicle, marker } from './vehicles.js'
import { clamp } from './action.js'
import { drawFight, blastLight } from './scenes.js'
import { cityTraffic, pavement } from './locals.js'
import { sound } from './sound.js'
import { mark } from './logos.js'
import { loadArt } from './assets.js'

const get = (id) => document.getElementById(id)
const map = get('mini')
const land = get('land'),
  traffic = get('traffic'),
  tags = get('labels')
const miniX = 0.088,
  miniY = 0.112
const sidebar = () => {
  const panel = document.querySelector('aside').getBoundingClientRect()
  return panel.left > w - panel.right + 1 ? w - panel.left : 0
}
const bright = (f) => mix(f.color, '#ffffff', 0.3)
const cache = new Map()
const layers = Array.from({ length: 8 }, () => [])
let terrain
const cam = { x: 0, y: 0, z: 1 }
let w,
  h,
  dpr,
  crowdedScene = false,
  low = false,
  dirty = true,
  goal,
  tracked,
  trackedInset,
  pursuit,
  hover,
  slow = 0
const screen = (x, y) => [(x - cam.x) * cam.z + w / 2, (y - cam.y) * cam.z + h / 2]
const coord = (x, y) => [(x - w / 2) / cam.z + cam.x, (y - h / 2) / cam.z + cam.y]
const fitZoom = () => Math.min(w / 3040, h / 1790)
const zoom = (z) => clamp(z, fitZoom() * 0.93, Math.min(1.58, w / 662, h / 450))
export const home = (instant = false) => {
  const narrow = w < 700 && h > w
  const widthZoom = narrow ? Math.min(w / 970, (w - 114) / 680) : w / 1740
  move(narrow ? -340 : -254, -162, Math.min(widthZoom, h / 1025))
  if (instant) {
    Object.assign(cam, goal)
    goal = null
    dirty = true
  }
}
export const fit = () => move(...center, fitZoom())
function move(x, y, z) {
  tracked = null
  pursuit = null
  goal = { x, y, z: zoom(z) }
}
function bind(c) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, w, h)
  c.translate(w / 2 - cam.x * cam.z, h / 2 - cam.y * cam.z)
  c.scale(cam.z, cam.z)
  c.lineJoin = c.lineCap = 'round'
}
function resize() {
  w = innerWidth
  h = innerHeight
  dpr = Math.min(devicePixelRatio, low ? 1 : 2, crowdedScene ? Math.sqrt(920000 / (w * h)) : Infinity)
  for (const c of [land, traffic]) {
    c.width = w * dpr
    c.height = h * dpr
  }
  cam.z = zoom(cam.z)
  if (tracked) trackedInset = sidebar()
  if (goal) goal.z = zoom(goal.z)
  dirty = true
}
function focus(x, y, z, panel = true) {
  const inset = panel ? sidebar() : 0
  z = zoom(z)
  move(x + inset / (2 * z), y + (panel && !inset ? (h * 0.21) / z : 0), z)
}
export function locate(f, panel = true) {
  const dock = f.id === 'boat'
  focus(
    f.x + (dock ? 120 : 0),
    f.y + (dock ? 63 : -30),
    Math.min((w - (panel ? sidebar() : 0)) / (dock ? 960 : 660), h / (dock ? 560 : 465)),
    panel,
  )
}
export function follow(key, streets) {
  const car = streets.cars.get(key)
  if (!car) return
  focus(car.x, car.y, Math.max(1.48, cam.z))
  tracked = key
  trackedInset = sidebar()
}
export function showFight(e) {
  if (e.age >= 5.6 || (e.key && e.age >= 4.1)) {
    focus(e.x, e.y - 12, Math.min(2.15, w / 320), false)
    return
  }
  focus((e.x + e.foe.x) / 2, (e.y + e.foe.y) / 2, Math.min(1.96, w / 440), false)
  pursuit = e
}
export function pinpoint(pos) {
  focus(pos.x, pos.y - 30, 1.52, false)
}
export function release() {
  tracked = null
  pursuit = null
}
export function visible(point, margin) {
  const [x, y] = screen(point.x, point.y)
  if (margin !== undefined) return x > -margin && x < w + margin && y > -margin && y < h + margin
  return x > 100 && x < w - 100 && y > 135 && y < h - 100
}
export function spatial(pos) {
  if (!w || !h) return [0, 1]
  const [x, y] = screen(pos.x, pos.y)
  const dx = (x / w) * 2 - 1,
    dy = (y / h) * 2 - 1
  return [clamp(dx, -0.94, 0.94), 1 / (1 + 0.39 * (dx * dx + dy * dy))]
}
function zoomAt(z, x = w / 2, y = h / 2) {
  const [u, v] = coord(x, y)
  z = zoom(z)
  move(u - (x - w / 2) / z, v - (y - h / 2) / z, z)
}
function mini() {
  const c = map.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 252, 156)
  const left = Math.max(1, 126 + (cam.x - w / 2 / cam.z) * miniX)
  const top = Math.max(1, 78 + (cam.y - center[1] - h / 2 / cam.z) * miniY)
  const right = Math.min(251, 126 + (cam.x + w / 2 / cam.z) * miniX)
  const bottom = Math.min(155, 78 + (cam.y - center[1] + h / 2 / cam.z) * miniY)
  if (right <= left || bottom <= top) return
  c.strokeStyle = '#fff1c6'
  c.lineWidth = 1.4
  c.fillStyle = '#fff1c614'
  c.beginPath()
  c.rect(left, top, right - left, bottom - top)
  c.fill()
  c.stroke()
}
export function sync(world, reset = false) {
  if (reset) cache.clear()
  let total = 0,
    cpu = 0
  for (const f of families) {
    const s = world.stats.get(f),
      tag = get(f.id)
    total += s.running
    cpu += s.cpu
    tag.lastChild.textContent = s.running
    tag.title = `${f.place} · ${quarters[tier(s.running)]} · ${s.running} running · ${s.temporarilyOffline ? 'Temporarily offline' : s.status}`
    tag.classList.toggle('idle', !s.running)
    tag.toggleAttribute('data-offline', !!s.temporarilyOffline)
    const pin = get(`mini-${f.id}`)
    pin.classList.toggle('idle', !s.running)
    pin.toggleAttribute('data-offline', !!s.temporarilyOffline)
    pin.title = `${f.name} · ${tag.title}`
  }
  get('totals').innerHTML = `<b>${total}</b> running &nbsp;·&nbsp; <b>${cpu}</b> vCPU`
  dirty = true
}
function paint(world, t) {
  const c = (goal ? traffic : land).getContext('2d')
  bind(c)
  if (Math.abs(cam.x) + w / (2 * cam.z) > 2900 || Math.abs(cam.y + 220) + h / (2 * cam.z) > 1710) {
    c.fillStyle = '#172640'
    c.fillRect(-9000, -6000, 18000, 12000)
  }
  c.drawImage(terrain, -2900, -1930, 5800, 3420)
  tags.className = cam.z < 0.36 ? 'wide tiny' : cam.z < 0.76 ? 'wide' : ''
  for (const layer of layers) layer.length = 0
  for (const f of ordered) {
    const [x, y] = screen(f.x, f.y),
      tag = get(f.id)
    const visible = x > -340 * cam.z && y > -220 * cam.z && x < w + 340 * cam.z && y < h + 270 * cam.z
    if (!visible) {
      tag.hidden = true
      cache.delete(f)
      continue
    }
    const count = world.stats.get(f).running,
      level = tier(count),
      scale = cam.z * dpr > 1.65 ? 2.45 : 1.5
    const tile = cache.get(f)
    if (!tile || tile.level !== level || tile.scale < scale) {
      const changed = tile && tile.level !== level
      cache.set(f, {
        level,
        scale,
        canvas: paper(580, 520, scale, (p) => district(p, f, level)),
        previous: changed ? { canvas: tile.canvas, level: tile.level } : tile?.previous,
        start: changed ? t : tile?.start,
      })
    }
    const item = cache.get(f),
      res = cam.z * dpr
    const left = Math.round(x * dpr - 290 * res),
      top = Math.round(y * dpr - 260 * res)
    const prescale = (!goal || goal.z === cam.z) && !item.previous && res <= 2.6
    if (prescale && item.res !== res) {
      const layer = document.createElement('canvas')
      layer.width = Math.round(580 * res)
      layer.height = Math.round(520 * res)
      const ctx = layer.getContext('2d')
      ctx.imageSmoothingQuality = goal ? 'low' : 'high'
      ctx.drawImage(item.canvas, 0, 0, layer.width, layer.height)
      item.layer = layer
      item.res = res
    }
    if (prescale) {
      const split = Math.round(300 * res)
      const bottom = item.layer.height - split
      c.save()
      c.resetTransform()
      c.drawImage(item.layer, 0, split, item.layer.width, bottom, left, top + split, item.layer.width, bottom)
      c.restore()
      layers[f.i + f.j].push({ layer: item.layer, left, top, split })
    } else layers[f.i + f.j].push({ f, item })
    const hq = height(f, count) + 13
    const topEdge = y - hq * cam.z
    tag.hidden =
      x < 22 ||
      x > w - 22 ||
      topEdge < 38 ||
      (topEdge < 104 && (Math.abs(x - w / 2) < 164 || x > w - 348)) ||
      (topEdge < 140 && x < 310 && w > 850)
    tag.style.transform = `translate(${Math.round(x)}px,${Math.round(topEdge)}px)`
  }
  mini()
}

export function render(world, streets, t, dt, selected) {
  const events = [...streets.fights, ...streets.aftermath]
  const busy =
    streets.cars.size >= 180 &&
    events.some((e) => e.age < 8.2 && (crowdedScene || pursuit === e || visible(e, 200)))
  if (busy !== crowdedScene) {
    crowdedScene = busy
    resize()
  }
  if (pursuit) {
    const e = pursuit
    if (e.age > 5.53 || !streets.fights.includes(e)) {
      pursuit = null
    } else {
      const k = e.key ? 0.46 * clamp((4.14 - e.age) / 0.7) : 0.5
      const shake = e.key ? Math.max(0, 1 - Math.abs(e.age - 4.06) * 4, 1 - Math.abs(e.age - 5.16) * 3.7) : 0
      goal = {
        x: e.x + (e.foe.x - e.x) * k + Math.sin(t * 67) * shake * 12,
        y: e.y + (e.foe.y - e.y) * k - 13 + Math.sin(t * 86) * shake * 8,
        z: zoom(1.58),
      }
    }
  }
  if (tracked) {
    const car = streets.cars.get(tracked)
    if (!car) tracked = null
    else if (goal) {
      goal.x = car.x + trackedInset / (2 * goal.z)
      goal.y = car.y + (trackedInset ? 0 : (h * 0.21) / goal.z)
    }
  }
  if (goal) {
    for (const k of ['x', 'y', 'z']) cam[k] += (goal[k] - cam[k]) * (1 - Math.exp(-dt * 9))
    if (Math.abs(cam.z - goal.z) < 0.002) cam.z = goal.z
    dirty = true
    if (Math.hypot(cam.x - goal.x, cam.y - goal.y) < 0.25 && Math.abs(cam.z - goal.z) < 0.001) {
      Object.assign(cam, goal)
      goal = null
      tracked = null
    }
  }
  if (dirty) {
    paint(world, t)
    dirty = false
  }
  const c = traffic.getContext('2d'),
    p = new Pen(c)
  p.density = cam.z * dpr
  if (!goal) bind(c)
  const cheap = low || cam.z < 0.65
  const flashing = new Set(streets.fights.map((e) => e.key))
  cityTraffic(p, t, visible, sound, events)
  const lanes = Array.from({ length: 8 }, () => [])
  for (const car of streets.cars.values()) {
    const { family: f, x, y, dir } = car
    if (Math.abs(x - cam.x) > w / 2 / cam.z + 80 || Math.abs(y - cam.y) > h / 2 / cam.z + 80) continue
    let level = f.i + f.j + (dir === 1 || dir === 2 || f.id === 'boat' ? 1 : 0)
    if (flashing.has(car.key)) continue
    if (car.key === selected) level = 7
    lanes[level].push(car)
  }
  for (let n = 0; n < lanes.length; n++) {
    for (const car of lanes[n]) {
      const { key, x, y, dir, size } = car
      const active = selected === key,
        over = hover === key
      const closeBy = events.find(
        (e) =>
          e.key !== key &&
          e.launchKey !== key &&
          (Math.hypot(x - e.x, y - e.y) < 88 ||
            (e.age < 5 && Math.hypot(x - e.foe.x, y - e.foe.y) < 65) ||
            (e.shore && e.age > 4 && Math.hypot(x - e.policeBoat.x, y - e.policeBoat.y) < 48) ||
            (e.shore && e.key && e.age > 5.6 && Math.hypot(x - e.medicBoat.x, y - e.medicBoat.y) < 48) ||
            (e.age > 4 && Math.hypot(x - e.police.x, y - e.police.y) < 52) ||
            (e.key && e.age > 5.6 && Math.hypot(x - e.ambulance.x, y - e.ambulance.y) < 48)),
      )
      const obscured = !active && closeBy
      if (obscured) c.globalAlpha = closeBy.age > 3.65 ? 0.07 : 0.19
      const state = car.state
      if (active || over) {
        p.disc(x, y, 32 * size, '#ffdd643d', 16 * size, cream, 2.4 / cam.z)
        p.glow(x, y, 46 * size, '#fabb33', 0.38, 0.6)
      }
      vehicle(p, car, x, y, dir, size, state, cheap)
      if (cam.z > 0.54 || active || state !== 'running')
        marker(
          p,
          x,
          y - (car.family.index === 2 || car.family.index === 14 || car.family.index === 0 ? 41 : 33) * size,
          state,
          car.family.color,
          t,
          clamp(1 / cam.z, 0.84, 1.15) * Math.min(size, 1),
        )
      if (obscured) c.globalAlpha = 1
    }
    for (const e of events) if ((e.level ?? 7) === n) drawFight(p, e)
    for (const { layer, left, top, split, f, item } of layers[n]) {
      if (item?.previous) {
        c.save()
        c.translate(f.x, f.y)
        construction(p, item, t - item.start)
        c.restore()
        if (t - item.start >= 1.12) {
          item.previous = null
          dirty = true
        }
      } else if (item) c.drawImage(item.canvas, f.x - 290, f.y - 260, 580, 520)
      else {
        c.save()
        c.resetTransform()
        c.drawImage(layer, 0, 0, layer.width, split, left, top, layer.width, split)
        c.restore()
      }
    }
    if (!cheap || (cam.z > 0.45 && streets.cars.size < 50)) pavement(p, t, visible, n)
  }
  for (const e of events) if (e.key) blastLight(p, e)
  if (!cheap) {
    const boat = families[0]
    const x = boat.x - 84,
      y = boat.y - 181
    c.save()
    c.translate(x, y)
    c.rotate(0.87 + 0.52 * Math.sin(t * 0.37))
    c.scale(1, 0.29)
    const g = c.createLinearGradient(0, 0, 400, 0)
    g.addColorStop(0, '#fff4ba80')
    g.addColorStop(1, '#ffef9800')
    p.poly(g, [0, 0], [400, -140], [400, 140])
    c.restore()
  }
  if (!low && t > 3 && !goal) {
    slow = Math.max(0, slow + (dt > 0.031 ? 1 : -1))
    if (slow > 24) {
      low = true
      resize()
    }
  }
}

export async function setup(streets, openUnit, openFamily, close) {
  await loadArt()
  terrain = paper(5800, 3420, 0.76, (p) => {
    p.c.translate(0, 220)
    outskirts(p)
    cityRoads(p)
  })
  resize()
  for (const f of families) {
    const el = document.createElement('button')
    el.id = f.id
    el.className = 'tag'
    el.style.setProperty('--color', bright(f))
    const tone = parseInt(f.color.slice(1), 16)
    el.innerHTML = `${mark(f)}<span>${f.name}</span><b style="color:${(tone >> 16) * 0.3 + ((tone >> 8) & 255) * 0.6 + (tone & 255) * 0.1 > 105 ? ink : '#fff'}"></b>`
    el.onclick = () => openFamily(f)
    tags.append(el)
    const pin = document.createElement('button')
    pin.id = `mini-${f.id}`
    pin.setAttribute('aria-label', `Zoom to ${f.name}`)
    pin.style.left = `${50 + (100 * f.x * miniX) / 252}%`
    pin.style.top = `${50 + (100 * (f.y - center[1]) * miniY) / 156}%`
    pin.style.setProperty('--color', bright(f))
    pin.innerHTML = mark(f)
    pin.onclick = () => locate(f, false)
    get('quarters').append(pin)
  }
  function hit(x, y) {
    const [u, v] = coord(x, y)
    let closest,
      dist = Infinity
    for (const car of streets.cars.values()) {
      const d = Math.hypot(car.x - u, (car.y - car.size * 9 - v) * 1.24)
      if (d < dist && d < Math.max(15 / cam.z, 24 * car.size)) {
        dist = d
        closest = car
      }
    }
    return closest
  }
  const pointers = new Map()
  let drag, span
  function distance() {
    const [a, b] = pointers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  traffic.onpointerdown = (e) => {
    traffic.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    drag = { x: e.x, y: e.y, moved: pointers.size > 1 }
    if (pointers.size === 2) span = distance()
    traffic.style.cursor = 'grabbing'
  }
  traffic.onpointermove = (e) => {
    const old = pointers.get(e.pointerId)
    if (old) {
      pointers.set(e.pointerId, e)
      if (pointers.size === 2) {
        const d = distance()
        const [a, b] = pointers.values()
        const x = (a.x + b.x) / 2,
          y = (a.y + b.y) / 2
        const [u, v] = coord(x + (old.x - e.x) / 2, y + (old.y - e.y) / 2)
        cam.z = zoom(cam.z * (d / Math.max(span, 1)) ** 0.72)
        cam.x = u - (x - w / 2) / cam.z
        cam.y = v - (y - h / 2) / cam.z
        span = d
        drag.moved = true
        goal = tracked = pursuit = null
        dirty = true
        return
      } else if (Math.hypot(e.x - drag.x, e.y - drag.y) > 4) drag.moved = true
      if (drag.moved) {
        goal = tracked = pursuit = null
        cam.x = clamp(cam.x + (old.x - e.x) / cam.z, -1900, 1900)
        cam.y = clamp(cam.y + (old.y - e.y) / cam.z, -1300, 700)
        dirty = true
      }
    } else {
      hover = hit(e.x, e.y)?.key
      traffic.style.cursor = hover ? 'pointer' : 'grab'
    }
  }
  traffic.onpointerleave = () => {
    hover = null
  }
  traffic.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    traffic.style.cursor = 'grab'
    if (drag && !drag.moved) {
      if (w < 900 && get('rank').ariaExpanded === 'true') return close()
      const unit = hit(e.x, e.y)
      if (unit) openUnit(unit)
      else {
        const [u, v] = coord(e.x, e.y)
        const f = families.find((f) => Math.abs(f.x - u) + Math.abs(f.y - 45 - v) * 1.6 < 133)
        if (f) openFamily(f)
        else close()
      }
    }
  }
  traffic.onpointercancel = (e) => pointers.delete(e.pointerId)
  const wheel = (e) => {
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode ? 20 : 1)
    zoomAt((goal?.z || cam.z) * Math.exp(-clamp(delta, -140, 140) * 0.0011), e.clientX, e.clientY)
  }
  get('world').addEventListener('wheel', wheel, { passive: false })
  get('radar').onclick = close
  get('plus').onclick = () => zoomAt((goal?.z || cam.z) * 1.18)
  get('minus').onclick = () => zoomAt((goal?.z || cam.z) / 1.18)
  get('fit').onclick = get('brand').onclick = () => {
    close()
    home()
  }
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close()
    if (e.key === ' ' && e.target === document.body) get('fit').click()
    if (['=', '+'].includes(e.key)) get('plus').click()
    if (e.key === '-') get('minus').click()
    const d = 140 / cam.z
    if (e.key.startsWith('Arrow') && !e.target.closest('aside'))
      move(
        clamp(cam.x + (e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0), -1900, 1900),
        clamp(cam.y + (e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0), -1300, 700),
        cam.z,
      )
  })
}
