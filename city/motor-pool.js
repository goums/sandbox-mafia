import { families } from './families.js'
import { loadArt } from './assets.js'
import { mark } from './logos.js'
import { Pen } from './ink.js'
import { vehicle } from './vehicles.js'

const names = [
  'Regatta',
  'Velvet Twelve',
  'Brick Carrier',
  'Evergreen',
  'Gilded Arrow',
  'Inspector',
  'Skyline Six',
  'Green Flash',
  'Starliner',
  'Mint Julep',
  'Moonbeam',
  'Night Freight',
  'Town Taxi',
  'Aurelia',
  'Reserve',
  'Copper Courier',
]
const buttons = [...document.querySelectorAll('button')]
let variant = 1
await loadArt(['fleet'])
const cards = families.map((family) => {
  const el = document.createElement('article')
  el.tabIndex = 0
  el.setAttribute('role', 'button')
  el.title = 'Turn the car around'
  el.style.setProperty('--color', family.color)
  el.innerHTML = `<canvas width="340" height="264"></canvas><h2>${mark(family)}${family.name}</h2><em>${names[family.index]}</em>`
  document.querySelector('main').append(el)
  const c = el.querySelector('canvas').getContext('2d')
  const pen = new Pen(c)
  let rear = false
  function draw() {
    c.clearRect(0, 0, 340, 264)
    vehicle(
      pen,
      { family, cpu: [1, 4, 8][variant], ram: [4, 8, 16][variant] },
      170,
      188,
      rear ? 2 : 0,
      4.65,
      'running',
      true,
      false,
    )
  }
  el.onclick = () => {
    rear = !rear
    draw()
  }
  el.onkeydown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      el.click()
    }
  }
  draw()
  return draw
})
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      variant = i
      buttons.forEach((b) => (b.ariaPressed = String(b === button)))
      cards.forEach((draw) => draw())
    }),
)
