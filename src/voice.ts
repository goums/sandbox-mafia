import { GANGS } from "./gangs";
import type { Unit } from "./types";
import { moodOf } from "./ui/flavor";
import type { VoiceMood } from "./gangs/voices";

const clickCounts = new Map<string, number>();
let muted = localStorage.getItem("mafia-muted") === "1";
let voices: SpeechSynthesisVoice[] = [];

const synth: SpeechSynthesis | undefined = typeof speechSynthesis !== "undefined" ? speechSynthesis : undefined;
if (synth) { const load = () => { voices = synth.getVoices(); }; load(); synth.addEventListener?.("voiceschanged", load); }

export const isMuted = () => muted;
export function setMuted(m: boolean) { muted = m; localStorage.setItem("mafia-muted", m ? "1" : "0"); if (m) synth?.cancel(); }

/** Deterministic hash so a given unit keeps its own timbre. */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Pick a line for a unit: after 5 clicks it gets annoyed; otherwise its state decides the mood. */
export function lineFor(u: Unit, rnd = Math.random): { text: string; mood: VoiceMood } {
  const gang = GANGS[u.provider];
  const n = (clickCounts.get(u.id) ?? 0) + 1;
  clickCounts.set(u.id, n);
  const mood: VoiceMood = n > 0 && n % 5 === 0 ? "annoyed" : moodOf(u.state);
  const pool = gang.voice.lines[mood]?.length ? gang.voice.lines[mood] : gang.voice.lines.ready;
  return { text: pool[Math.floor(rnd() * pool.length)], mood };
}

/** Speak a line in the gang's flavour (Web Speech). Resolves with the text for the on-screen subtitle even when speech is unavailable or muted. */
export function speak(u: Unit): { text: string; mood: VoiceMood } {
  const line = lineFor(u);
  if (!synth || muted) return line;
  const gang = GANGS[u.provider];
  synth.cancel();
  const utter = new SpeechSynthesisUtterance(line.text);
  const h = hash(u.id);
  utter.pitch = Math.max(0, Math.min(2, gang.voice.pitch + ((h % 21) - 10) / 100));
  utter.rate = Math.max(0.5, Math.min(2, gang.voice.rate + (((h >> 5) % 11) - 5) / 100));
  const english = voices.filter((v) => /^en/i.test(v.lang));
  const wanted = gang.voice.prefer?.map((p) => english.find((v) => v.name.toLowerCase().includes(p.toLowerCase()))).find(Boolean);
  const v = wanted ?? english[h % Math.max(1, english.length)];
  if (v) utter.voice = v;
  synth.speak(utter);
  return line;
}
