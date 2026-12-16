import { families } from './families.js'
import { Pen } from './ink.js'
import { unlock, sound, setMuted } from './sound.js'
import { combine, decode, demo, subscribe, states } from './feed.js'
import { feeds } from './config.js'
import { mark } from './logos.js'
import { Streets } from './action.js'
import { signals, stateNames, vehicle } from './vehicles.js'
import * as view from './view.js'

const icons = {
  cup: '<path d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H2v1q0 6 6 6m10-7h4v1q0 6-6 6m-4 2v6m-5 1h10"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3.2" d="M8 8h.1m4 4h.1m4 4h.1"/>',
  frame: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M8 12l4-4 4 4-4 4z"/>',
  fight: '<path d="M2 3l4 1 14 14-2 2L4 6zM15 20l5-5M2 21l7-7m6-6 5-5-1 4-3 3M4 15l5 5"/>',
}
const icon = (id) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`
const $ = (s) => document.querySelector(s)
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))
const params = new URLSearchParams(location.search),
  isLocal = ['127.0.0.1', 'localhost'].includes(location.hostname)
const sources = isLocal && params.has('local') ? ['http://127.0.0.1:8787/feed.json'] : feeds
const aside = $('aside'),
  panel = $('section'),
  event = $('#event')
let muted = false
addEventListener('pointerdown', () => unlock(view.spatial))
addEventListener('keydown', () => unlock(view.spatial))
function speak(f) {
  if (muted || !window.speechSynthesis) return
  speechSynthesis.cancel()
  const voice = new SpeechSynthesisUtterance(f.line)
  voice.lang = 'en-US'
  voice.rate = 0.87 + (f.index % 5) * 0.035
  voice.pitch = 0.65 + (f.index % 7) * 0.06
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'))
  if (voices.length) voice.voice = voices[f.index % voices.length]
  speechSynthesis.speak(voice)
}
$('#sound').onclick = () => {
  muted = !muted
  setMuted(muted)
  if (!muted) unlock(view.spatial)
  $('#sound').innerHTML = icon(muted ? 'mute' : 'sound')
  $('#sound').ariaLabel = $('#sound').title = muted ? 'Enable sound' : 'Mute'
  if (muted) window.speechSynthesis?.cancel()
}

let t = 0,
  world = combine([]),
  sample,
  unsubscribe,
  noticeUntil = 0,
  mode,
  selected,
  sort = 'running',
  family,
  lastEvent
function announce(e) {
  lastEvent = e
  event.innerHTML = `${icon('fight')}<strong>${e.shore ? 'Quay shootout' : e.key ? 'Hit ordered' : 'Street chase'}</strong>${e.g.name} ${e.key ? 'hits' : 'vs.'} ${e.f.name}`
  event.hidden = false
  noticeUntil = t + (e.key ? 9.8 : 6)
  event.onclick = () => {
    close()
    view.showFight(e)
  }
}
function dispatch() {
  if (t > noticeUntil || !lastEvent) {
    event.hidden = true
    return
  }
  if (event.hidden) return
  const { age, key, shore } = lastEvent
  const status =
    age >= 6
      ? 'Emergency response'
      : age >= 5.16 && key
        ? 'Wreck'
        : age >= 4.06 && key
          ? 'Crash'
          : age >= 4.18
            ? 'Police pursuit'
            : shore
              ? 'Quay shootout'
              : age >= 0.52
                ? 'Shots fired'
                : key
                  ? 'Hit ordered'
                  : 'Street chase'
  if (event.querySelector('strong').textContent !== status) event.querySelector('strong').textContent = status
}
const streets = new Streets(announce, sound, view.visible)
function close() {
  mode = selected = family = null
  aside.hidden = true
  view.release()
  document.querySelectorAll('.tag.active').forEach((el) => el.classList.remove('active'))
}
function open(type, title, html) {
  const scroll = mode === type ? aside.scrollTop : 0
  aside.hidden = false
  mode = type
  panel.innerHTML = `<div class="kicker">${title}</div>${html}`
  aside.scrollTop = scroll
}
const button = (id, text, style = '') => `<button id="${id}" class="action ${style}">${text}</button>`
function ranking() {
  const order = [...families].sort((a, b) => world.stats.get(b)[sort] - world.stats.get(a)[sort])
  open(
    'rank',
    'The commission',
    `<h2>Biggest family</h2>
    <div class="switch">${['running', 'cpu'].map((k) => `<button data-sort="${k}" aria-pressed="${sort === k}">${k === 'cpu' ? 'Running vCPU' : 'Running units'}</button>`).join('')}</div>
    ${order
      .map((f, i) => {
        const s = world.stats.get(f)
        return `<button class="row" data-f="${f.id}"><small>${i + 1}</small>${mark(f)}<span>${f.name}</span>${s.status !== 'ok' ? `<em>${s.status}</em>` : ''}<b>${s[sort]}</b></button>`
      })
      .join('')}`,
  )
  panel.querySelectorAll('[data-sort]').forEach(
    (b) =>
      (b.onclick = () => {
        sort = b.dataset.sort
        ranking()
      }),
  )
  panel.querySelectorAll('[data-f]').forEach((b, i) => (b.onclick = () => openFamily(order[i])))
}
function familySheet() {
  const f = family,
    s = world.stats.get(f)
  const members = [...streets.cars.values()]
    .filter((c) => c.family === f)
    .sort((a, b) => states.indexOf(a.state) - states.indexOf(b.state))
  open(
    'family',
    f.place,
    `<div class="mug">${mark(f)}<h2>${f.name}</h2></div>
    <p>${s.running} on the job · ${s.cpu} vCPU · ${s.recent} killed</p>
    <div class="crew">${members.map((c) => `<button class="row">${c.id}<span></span><b style="color:${signals[c.state]}">${stateNames[c.state]}</b></button>`).join('') || '<p>No crew in this district.</p>'}</div>
    <p>Provider: ${s.status} · ${s.live} live</p>${sample ? button('clash', 'Start a turf war') : ''}${button('back', 'All families')}`,
  )
  panel.querySelectorAll('.row').forEach((b, i) => (b.onclick = () => openUnit(members[i])))
  $('#back').onclick = () => {
    close()
    ranking()
  }
  if (sample)
    $('#clash').onclick = () => {
      const e = streets.clash(t, f)
      close()
      if (e) view.showFight(e)
      else if (lastEvent) view.showFight(lastEvent)
    }
}
function openFamily(f) {
  close()
  family = f
  $('#' + f.id).classList.add('active')
  familySheet()
  view.locate(f)
}
function time(m) {
  return m ? new Date(m * 60000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '—'
}
function rapSheet() {
  const car = streets.cars.get(selected)
  if (!car) return close()
  const { family: f, state } = car
  open(
    'unit',
    'Rap sheet',
    `<div class="mug">${mark(f)}<div><h2>${f.name}</h2><small>${car.id}</small></div><canvas width="140" height="110"></canvas></div>
    <blockquote>“${f.line}”</blockquote>
    <dl><dt>Status</dt><dd style="color:${signals[state]}">${stateNames[state]} · ${state}</dd>
    <dt>vCPU</dt><dd>${car.cpu || 'Unknown'}</dd><dt>RAM</dt><dd>${car.ram ? car.ram + ' GB' : 'Unknown'}</dd>
    <dt>Zone</dt><dd id="zone"></dd><dt>Zone source</dt><dd>${car.kind}</dd>
    <dt>Started</dt><dd>${time(car.start)}</dd><dt>Stopped</dt><dd>${time(car.end)}</dd></dl>
    ${button('district', f.place)}${sample && car.state !== 'stopped' ? button('hit', 'Force stop · Demo', 'danger') : ''}`,
  )
  $('#zone').textContent = car.zone
  const p = new Pen($('.mug canvas').getContext('2d'))
  vehicle(p, car, 69, 73, 0, 2.5, state, true)
  $('#district').onclick = () => openFamily(f)
  if ($('#hit'))
    $('#hit').onclick = () => {
      if (streets.fights.length >= 2) {
        $('#hit').textContent = 'Streets busy · Try again'
        return
      }
      close()
      load(combine([decode(sample.stop(car.id))]))
      view.showFight(lastEvent)
    }
}
function openUnit(car) {
  close()
  selected = car.key
  rapSheet()
  speak(car.family)
  view.follow(selected, streets)
}
$('#close').onclick = close
$('#rank').onclick = () => {
  if (mode === 'rank') return close()
  close()
  ranking()
}
$('#help').onclick = () => {
  if (mode === 'help') return close()
  close()
  open(
    'help',
    'Field guide',
    `<h2>Vibe City</h2><p>A ride with a marker is an anonymous cloud sandbox. Bigger rides carry more CPU and RAM. Family HQs grow with running units. Patrols, ambulances, cabs, couriers and pedestrians are city life, not sandboxes.</p>
    <p>Drag to pan, scroll or pinch to zoom. Select a family sign to tour its turf, a vehicle for its rap sheet, or a street alert to follow a fight.</p>
    <div class="legend">${states.map((s, i) => `<i style="color:${signals[s]}">${['▼', '↓', 'Z', '↑', '×', '!'][i]}</i><b>${stateNames[s]}</b><span>${s}</span>`).join('')}</div>
    <p>Turf wars are for show. A stop turns a ride into a wreck until it leaves the feed. Nothing here controls a sandbox.</p>
    <p>In Demo, force a stop from a rap sheet or start a turf war from an HQ. Pick Boat for a waterfront fight. Click a street alert to follow the action. The speaker controls the city mix and browser voices.</p>${button('tour', 'City overview')}`,
  )
  $('#tour').onclick = () => {
    close()
    view.fit()
  }
}
function load(next, status = 'online') {
  world = next
  streets.update(world, t)
  view.sync(world)
  $('#live').dataset.status = status
  const note = $('#note')
  note.hidden = status === 'online'
  note.textContent =
    {
      connecting: 'Calling the families…',
      offline: 'Feed offline · Last report shown · Try Demo',
      partial: 'Partial feed · Some reports are stale',
    }[status] || ''
  if (mode === 'unit') rapSheet()
  if (mode === 'family') familySheet()
  if (mode === 'rank') ranking()
}
function switchMode(fake, initial = false) {
  unsubscribe?.()
  close()
  streets.cars.clear()
  streets.fights = []
  streets.aftermath = []
  streets.pending = []
  streets.next = t + 9
  event.hidden = true
  $('#demo').ariaPressed = String(fake)
  $('#live').ariaPressed = String(!fake)
  if (fake) {
    sample = demo(Math.min(600, Math.max(15, Number(params.get('size')) || 106)))
    const start = sample.snapshot()
    load(combine([decode(start)]))
    const timer = setInterval(() => load(combine([decode(sample.tick())])), start.intervalSeconds * 1000)
    unsubscribe = () => clearInterval(timer)
  } else {
    sample = null
    load(combine([]), 'connecting')
    unsubscribe = subscribe(sources, load)
  }
  if (!initial) view.home()
  if (fake) params.set('demo', '1')
  else params.delete('demo')
  history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''))
}
$('#live').onclick = () => {
  if (sample) switchMode(false)
}
$('#demo').onclick = () => {
  if (!sample) switchMode(true)
}
try {
  await view.setup(streets, openUnit, openFamily, close)
  $('#curtain').remove()
} catch (error) {
  $('#curtain span').textContent = 'The city could not load. Reload to retry.'
  throw error
}
switchMode(params.get('demo') === '1', true)
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.08, (now - last) / 1000)
  last = now
  t += dt
  streets.step(t)
  dispatch()
  view.render(world, streets, t, dt, selected)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
