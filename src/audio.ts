import type { SfxName } from "./contracts";

/**
 * Tiny WebAudio synth for the cartoon street-fight effects (no audio files). Created lazily on the first user gesture (browsers block audio before one).
 * `play` is cheap, rate-limited per effect, attenuated by the distance from the camera focus, and silent when muted.
 */
export function createAudio() {
  let ctx: AudioContext | undefined;
  let master: GainNode | undefined;
  let muted = false;
  const listener = { x: 0, z: 0, height: 120 };
  const last = new Map<SfxName, number>();
  let noise: AudioBuffer | undefined;

  const ensure = () => {
    if (ctx) return ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return undefined;
    ctx = new Ctor();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  };
  const unlock = () => { const c = ensure(); if (c && c.state === "suspended") void c.resume(); };
  for (const ev of ["pointerdown", "keydown"] as const) addEventListener(ev, unlock, { passive: true });

  const burst = (c: AudioContext, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, gain: number, out: AudioNode) => {
    const src = c.createBufferSource(); src.buffer = noise!;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out); src.start(t, Math.random() * 0.5, dur + 0.05);
  };
  const tone = (c: AudioContext, t: number, dur: number, f0: number, f1: number, type: OscillatorType, gain: number, out: AudioNode) => {
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  };

  return {
    isMuted: () => muted,
    setMuted(m: boolean) { muted = m; },
    /** Where the player is looking: world x/z and the camera distance (louder when closer). */
    setListener(x: number, z: number, height: number) { listener.x = x; listener.z = z; listener.height = height; },
    play(name: SfxName, at?: { x: number; z: number }) {
      if (muted) return;
      const c = ensure();
      if (!c || !master || c.state !== "running") return;
      const now = c.currentTime;
      const min = name === "shot" ? 0.06 : name === "siren" ? 2 : 0.12;
      if (now - (last.get(name) ?? -9) < min) return;
      last.set(name, now);
      const dist = at ? Math.hypot(at.x - listener.x, at.z - listener.z) : 0;
      const vol = Math.max(0, Math.min(1, 1 - dist / 220)) * Math.max(0.15, Math.min(1, 160 / listener.height));
      if (vol < 0.03) return;
      const out = c.createGain(); out.gain.value = vol; out.connect(master);
      const pan = at && c.createStereoPanner ? c.createStereoPanner() : undefined;
      if (pan) { pan.pan.value = Math.max(-1, Math.min(1, (at!.x - listener.x) / 120)); out.disconnect(); out.connect(pan).connect(master); }
      switch (name) {
        case "shot": burst(c, now, 0.08, "highpass", 2400, 900, 0.7, out); tone(c, now, 0.05, 900, 200, "square", 0.18, out); break;
        case "bang": burst(c, now, 0.35, "lowpass", 1800, 120, 1, out); tone(c, now, 0.3, 150, 40, "sine", 0.9, out); break;
        case "crash": burst(c, now, 0.5, "bandpass", 1200, 200, 0.9, out); tone(c, now, 0.25, 220, 60, "sawtooth", 0.25, out); break;
        case "screech": burst(c, now, 0.55, "bandpass", 3200, 1400, 0.35, out); break;
        case "siren": for (let i = 0; i < 4; i++) tone(c, now + i * 0.25, 0.25, i % 2 ? 640 : 960, i % 2 ? 960 : 640, "triangle", 0.3, out); break;
        case "blip": tone(c, now, 0.14, 740, 880, "sine", 0.4, out); tone(c, now + 0.15, 0.2, 520, 520, "sine", 0.35, out); break;
        case "splash": burst(c, now, 0.4, "lowpass", 2600, 300, 0.7, out); break;
      }
    },
  };
}
export type Audio = ReturnType<typeof createAudio>;
