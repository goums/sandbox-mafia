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
  if (next < t - 0.1) next = t + 0.02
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
    next += 0.58
    beat++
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
    setInterval(music, 85)
    document.addEventListener('visibilitychange', mix)
  }
  if (audio.state === 'suspended') audio.resume()
}
function mix() {
  if (audio) master.gain.setTargetAtTime(muted || document.hidden ? 0 : 0.78, audio.currentTime, 0.013)
}
export function setMuted(value) {
  muted = value
  mix()
}

export function sound(name, pos) {
  if (!audio || muted || document.hidden || audio.state !== 'running') return
  const out = bus(pos, 1)
  const t = audio.currentTime + 0.005
  switch (name) {
    case 'burst':
      for (let i = 0; i < 3; i++) {
        const start = t + i * 0.076
        voice(out, start, 0.17, 2400 + Math.random() * 700, 490, 0.45, 'noise', 0.002)
        voice(out, start, 0.21, 178, 53, 0.23, 'triangle', 0.002)
        voice(out, start + 0.072, 0.26, 1200, 433, 0.09, 'noise', 0.005)
      }
      break
    case 'tyre':
      voice(out, t, 0.39, 1970, 270, 0.38, 'noise', 0.003)
      voice(out, t, 0.45, 567, 94, 0.18, 'triangle', 0.006)
      for (let i = 0; i < 10; i++) voice(out, t + i * 0.028, 0.16, 2800 + i * 264, 1900, 0.045)
      break
    case 'rev':
      for (const ratio of [1, 1.012, 2]) voice(out, t, 1.58, 49 * ratio, 177 * ratio, 0.086, 'sawtooth', 0.32)
      voice(out, t, 1.28, 135, 510, 0.32, 'noise', 0.36)
      break
    case 'skid':
      voice(out, t, 0.83, 1040, 531, 0.13, 'triangle', 0.084)
      voice(out, t + 0.01, 0.72, 1090, 661, 0.069, 'sawtooth', 0.09)
      voice(out, t, 0.95, 1800, 1130, 0.26, 'noise', 0.11)
      break
    case 'horn':
      for (const n of [343, 428])
        for (const dt of [0, 0.184]) voice(out, t + dt, 0.29, n, n * 0.982, 0.062, 'triangle', 0.026)
      break
    case 'crash':
      voice(out, t, 1.2, 109, 28, 0.46, 'sine', 0.008)
      voice(out, t, 0.86, 830, 70, 0.61, 'noise', 0.004)
      for (const k of [0, 1, 2, 3]) voice(out, t + k * 0.062, 0.47, 251 + k * 168, 99, 0.12, 'triangle')
      voice(out, t + 0.22, 1.55, 2650, 1480, 0.1, 'noise', 0.17)
      break
    case 'hit':
      voice(out, t, 1.42, 135, 24, 0.49, 'sine', 0.015)
      voice(out, t, 1.56, 1190, 48, 0.64, 'noise', 0.012)
      for (const n of [38, 50, 53, 57, 60, 64]) {
        voice(out, t + 0.12, 1.32, hz(n), hz(n) * 0.92, 0.084, 'triangle', 0.059)
        voice(out, t + 0.62, 1.74, hz(n - 1), hz(n - 1) * 0.85, 0.047, 'sawtooth', 0.073)
      }
      break
    case 'police':
    case 'ambulance': {
      const police = name === 'police'
      const duration = police ? 2.23 : 2.6
      const node = audio.createOscillator(),
        amp = audio.createGain()
      node.type = 'triangle'
      const values = Float32Array.from({ length: 96 }, (_, i) => {
        const phase = i / 95
        const doppler = 1 - 0.095 * Math.tanh((phase - 0.57) * 7)
        return (
          doppler *
          ((police ? 682 : 556) + (police ? 194 : 132) * Math.sin(phase * Math.PI * (police ? 10 : 3.5)))
        )
      })
      node.frequency.setValueCurveAtTime(values, t, duration)
      amp.gain.setValueCurveAtTime(new Float32Array([0, 0.032, 0.074, 0.081, 0.06, 0.025, 0]), t, duration)
      node.connect(amp).connect(out)
      node.start(t)
      node.stop(t + duration)
      break
    }
  }
}
