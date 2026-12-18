const hz = (n) => 440 * 2 ** ((n - 69) / 12)
let audio,
  master,
  noise,
  beat = 0,
  next = 0,
  muted = false,
  project
const notes = [
  [38, 53, 57, 60, 64],
  [43, 53, 59, 62, 64],
  [36, 52, 55, 59, 62],
  [45, 55, 58, 61, 65],
  [38, 53, 57, 60, 64],
  [37, 53, 56, 59, 63],
  [36, 52, 55, 59, 62],
  [33, 52, 55, 61, 65],
]
const horn = [69, 72, 76, 74, 69, 67, 64, 62, 65, 69, 72, 71, 67, 64, 61, 60]
function bus(pos, level) {
  const [pan, volume] = pos ? project(pos) : [0, 1]
  const panNode = audio.createStereoPanner()
  panNode.pan.value = pan
  const gain = audio.createGain()
  gain.gain.value = level * volume
  gain.connect(panNode).connect(master)
  return gain
}
function voice(out, time, length, freq, end, volume, type = 'sine', attack = 0.01) {
  const node = type === 'noise' ? audio.createBufferSource() : audio.createOscillator()
  const envelope = audio.createGain()
  let pitch
  if (type === 'noise') {
    node.buffer = noise
    node.loop = true
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    pitch = filter.frequency
    node.connect(filter).connect(envelope)
  } else {
    node.type = type
    pitch = node.frequency
    node.connect(envelope)
  }
  pitch.setValueAtTime(freq, time)
  pitch.exponentialRampToValueAtTime(end, time + length)
  envelope.gain.setValueAtTime(0.00001, time)
  envelope.gain.linearRampToValueAtTime(volume, time + attack)
  envelope.gain.exponentialRampToValueAtTime(0.00001, time + length)
  envelope.connect(out)
  node.start(time)
  node.stop(time + length + 0.02)
}
function music() {
  if (!audio || muted || audio.state !== 'running' || document.hidden) return
  const t = audio.currentTime
  if (next < t) next = t + 0.02
  while (next < t + 0.19) {
    const i = beat % 4
    const chord = notes[(beat >> 2) % 8]
    const out = bus(null, 0.26)
    const bass = hz(chord[0] + [0, 7, 12, 7][i])
    voice(out, next, 0.69, bass * 1.015, bass, 0.18, 'triangle')
    voice(out, next, 0.36, 2900, 1600, 0.037, 'noise', 0.033)
    if (i === 1 || i === 3) {
      const club = bus({ x: 340, y: -175 }, 0.12)
      for (const note of chord.slice(1)) {
        voice(club, next + 0.02, 1.6, hz(note), hz(note) - 1, 0.079, 'triangle', 0.036)
      }
      voice(out, next + 0.38, 0.18, 5100, 3000, 0.037, 'noise')
    }
    const n = horn[Math.floor(beat / 2) % horn.length]
    if (beat % 16 < 11 && i % 2 === 0) {
      for (const [k, amp] of [
        [1, 0.093],
        [2, 0.032],
        [3, 0.013],
      ]) {
        voice(out, next + 0.06, 1.55, hz(n) * k * 0.97, hz(n) * k * 1.031, amp, 'sine', 0.14)
      }
    }
    next += 0.435
    beat = (beat + 1) % (notes.length * 4)
  }
}
export function unlock(spatial) {
  project = spatial
  if (muted || !window.AudioContext) return
  if (!audio) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0.78
    const limiter = audio.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.ratio.value = 5
    limiter.attack.value = 0.005
    master.connect(limiter).connect(audio.destination)
    noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
    const a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    for (const [freq, level] of [
      [145, 0.097],
      [600, 0.026],
    ]) {
      const traffic = audio.createBufferSource(),
        filter = audio.createBiquadFilter()
      traffic.buffer = noise
      traffic.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = freq
      traffic.connect(filter).connect(bus(null, level))
      traffic.start()
    }
    music()
    setInterval(music, 85)
    document.addEventListener('visibilitychange', mix)
  }
  if (audio.state !== 'running') audio.resume()
}
function mix() {
  if (audio) master.gain.setTargetAtTime(muted || document.hidden ? 0 : 0.78, audio.currentTime, 0.013)
}
export function setMuted(value) {
  muted = value
  mix()
}

const previous = new Map()
export function variation(name) {
  const last = previous.get(name)
  const index = last == null ? Math.floor(Math.random() * 4) : (last + 1 + Math.floor(Math.random() * 3)) % 4
  previous.set(name, index)
  return index
}

export function sound(name, pos, family) {
  if (!audio || muted || document.hidden || audio.state !== 'running') return
  const v = variation(name)
  const out = bus(pos, 0.86 + Math.random() * 0.23)
  const pitch = 0.92 + Math.random() * 0.16
  const play = (offset, duration, start, end, volume, type, attack) =>
    voice(out, t + offset, duration, start * pitch, end * pitch, volume, type, attack)
  const t = audio.currentTime + 0.005
  switch (name) {
    case 'burst': {
      const calibre = [0.79, 1.1, 0.91, 1.23, 0.99][(family?.index ?? 0) % 5]
      const [gap, snap, bass] = [
        [0.071, 3150, 174],
        [0.089, 1750, 138],
        [0.08, 2600, 225],
        [0.065, 4000, 196],
      ][v]
      for (let i = 0; i < 3; i++) {
        const start = i * gap
        play(start, 0.17, (snap + Math.random() * 260) * calibre, 490, 0.45, 'noise', 0.002)
        play(start, 0.21, bass * calibre, 53 * calibre, 0.23, 'triangle', 0.002)
        play(start + gap, 0.26, 1200, 433, 0.09, 'noise', 0.005)
      }
      if (v !== 1) {
        play(0.19, 0.07, 1360, 3300 + v * 275, 0.057, 'sine', 0.004)
        play(0.25, 0.29, 3300 + v * 275, 730 + v * 190, 0.045, 'sine', 0.005)
      }
      break
    }
    case 'tyre':
      play(0, 0.27 + v * 0.057, 1660 + v * 280, 270, 0.38, 'noise', 0.003)
      play(0, 0.45, 497 + v * 68, 94, 0.18, 'triangle', 0.006)
      for (let i = 0; i < 7 + v; i++) play(i * 0.028, 0.16, 2800 + i * 264, 1900, 0.045)
      break
    case 'rev': {
      const [lo, hi, length] = [
        [47, 149, 1.64],
        [65, 191, 1.14],
        [33, 117, 1.85],
        [62, 219, 1.33],
      ][v]
      for (const ratio of [1, 1.012, 2]) play(0, length, lo * ratio, hi * ratio, 0.086, 'sawtooth', 0.29)
      play(0, length, 135, hi * 3, 0.32, 'noise', 0.36)
      if (v % 2) play(0.55, 0.86, hi * 0.53, hi, 0.084, 'sawtooth', 0.1)
      break
    }
    case 'skid': {
      const [lo, hi, length] = [
        [1010, 472, 0.76],
        [710, 1350, 0.49],
        [1240, 656, 0.96],
        [895, 398, 0.72],
      ][v]
      play(0, length, lo, hi, 0.13, 'triangle', 0.084)
      play(0.01, length * 0.9, lo * 1.03, hi * 1.19, 0.069, 'sawtooth', 0.09)
      play(0, length, 1800, hi * 2, 0.26, 'noise', 0.11)
      if (v === 3) play(0.28, 0.31, 940, 615, 0.08, 'triangle')
      break
    }
    case 'horn':
      for (const n of [
        [343, 428],
        [254, 322],
        [468, 552],
        [297, 386],
      ][v])
        for (const dt of [[0, 0.184], [0], [0, 0.13, 0.33], [0, 0.27]][v])
          play(dt, v === 1 ? 0.59 : 0.26, n, n * 0.982, 0.062, 'triangle', 0.026)
      break
    case 'crash':
      play(0, 1.2, 88 + v * 22, 28, 0.46, 'sine', 0.008)
      play(0, 0.86, 640 + v * 145, 70, 0.61, 'noise', 0.004)
      for (const k of [0, 1, 2, 3]) play(k * (0.04 + v * 0.013), 0.47, 251 + k * 168, 99, 0.12, 'triangle')
      play(0.22, 1.55, 2650, 1480, 0.1, 'noise', 0.17)
      break
    case 'hit':
      play(0, 1.42, [139, 98, 169, 112][v], 24, 0.49, 'sine', 0.015)
      play(0, 1.22 + v * 0.19, 890 + v * 260, 48, 0.64, 'noise', 0.012)
      play(0.093 + v * 0.045, 1.1, 185, 38, 0.31, 'noise', 0.024)
      for (let i = 0; i < 5 + v; i++)
        play(0.3 + i * 0.098, 0.18, 1200 + Math.random() * 2430, 365, 0.091, 'noise', 0.003)
      for (const n of [38, 50, 53, 57, 60, 64]) {
        voice(out, t + 0.12, 1.32, hz(n), hz(n) * 0.92, 0.084, 'triangle', 0.059)
        voice(out, t + 0.62, 1.74, hz(n - 1), hz(n - 1) * 0.85, 0.047, 'sawtooth', 0.073)
      }
      break
    case 'police':
    case 'ambulance': {
      const police = name === 'police'
      const duration = (police ? 2.03 : 2.37) + v * 0.12
      const speed = (police ? [10, 16, 6, 12] : [3.5, 5.5, 4.5, 7])[v]
      const node = audio.createOscillator(),
        amp = audio.createGain()
      node.type = 'triangle'
      const values = Float32Array.from({ length: 96 }, (_, i) => {
        const phase = i / 95
        const doppler = 1 - 0.095 * Math.tanh((phase - 0.57) * 7)
        const wave = Math.sin(phase * Math.PI * speed)
        return (
          pitch *
          doppler *
          ((police ? 682 : 556) + (police ? 194 : 132) * (v === 2 ? Math.tanh(5 * wave) : wave))
        )
      })
      node.frequency.setValueCurveAtTime(values, t, duration)
      amp.gain.setValueCurveAtTime(new Float32Array([0, 0.032, 0.074, 0.081, 0.06, 0.025, 0]), t, duration)
      node.connect(amp).connect(out)
      node.start(t)
      node.stop(t + duration)
      if (police) {
        play(1.51, 0.2, 2100, 1540, 0.13, 'noise', 0.01)
        play(1.56, 0.14, 1190, 1190, 0.073, 'sine')
        for (let i = 0; i < 7; i++) {
          const f = 560 + Math.random() * 710
          play(1.74 + i * 0.067, 0.12, f, f * 0.78, 0.036, 'triangle', 0.012)
          play(1.74 + i * 0.067, 0.12, f * 2, 640, 0.078, 'noise', 0.012)
        }
        play(2.3, 0.14, 2400, 1540, 0.11, 'noise')
      }
      break
    }
  }
}
